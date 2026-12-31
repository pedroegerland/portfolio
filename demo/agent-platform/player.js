// Pure functions of the replay, apart from the page so that they run under node --test.
(function (root) {
  const STAGES = ['intake', 'runbook', 'investigate', 'assess', 'escalate', 'approval', 'execute', 'report'];
  const STAGE_OF = {
    intake: 'intake', retrieve: 'runbook', investigate: 'investigate', tools: 'investigate', assess: 'assess', escalate: 'escalate',
    request_approval: 'approval', await_approval: 'approval', execute_action: 'execute', report: 'report',
  };
  const AFTER_APPROVAL = ['approval_decided', 'action_executed', 'run_completed'];

  const stageOf = (event) => STAGE_OF[event.node];

  // The events to play. Without an answer the run stops at the approval request, as the real graph does.
  function eventsFor(run, decision) {
    const gate = run.events.findIndex((e) => e.type === 'approval_requested');
    if (gate === -1) return run.events;
    const before = run.events.slice(0, gate + 1);
    if (!decision) return before;
    const after = run.events.slice(gate + 1).filter((e) => AFTER_APPROVAL.includes(e.type));
    return before.concat(after
      .filter((e) => decision === 'approved' || e.type !== 'action_executed')
      .map((e) => (e.type === 'approval_decided' ? { ...e, data: { approved: decision === 'approved' } } : e)));
  }

  const waitsForApproval = (run, decision) => !decision && run.events.some((e) => e.type === 'approval_requested');

  const reportFor = (run, decision) => run.reports.final || run.reports[decision];

  // Milliseconds to wait before an event, at a multiple of the recorded pace.
  const delay = (events, i, speed) => (i === 0 ? 0 : Math.max(0, (events[i].at - events[i - 1].at) * 1000) / speed);

  // The report's Markdown as blocks of inline parts: headings, bullets, bold and code are all it uses.
  function parseReport(markdown) {
    return markdown.split('\n').filter((line) => line.trim()).map((line) => {
      const kind = line.startsWith('# ') ? 'h' : line.startsWith('- ') ? 'li' : 'p';
      const text = kind === 'p' ? line : line.slice(2);
      const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/).filter(Boolean).map((part) => {
        if (part.startsWith('**') && part.endsWith('**')) return { kind: 'b', text: part.slice(2, -2) };
        if (part.startsWith('`') && part.endsWith('`') && part.length > 1) return { kind: 'code', text: part.slice(1, -1) };
        return { kind: 'text', text: part };
      });
      return { kind, parts };
    });
  }

  // Tool outputs are JSON, except errors and outputs cut at the model's limit.
  function parseOutput(text) {
    try { return JSON.parse(text); } catch { return null; }
  }

  function chartOf(metric, box) {
    const points = metric.buckets_5m || [];
    if (points.length < 2) return null;
    const top = Math.max(...points.map((p) => p.avg), box.threshold || 0) * 1.1 || 1;
    const x = (i) => box.left + (i * (box.width - box.left - box.right)) / (points.length - 1);
    const y = (v) => box.height - box.bottom - (v * (box.height - box.top - box.bottom)) / top;
    return {
      points: points.map((p, i) => ({ x: x(i), y: y(p.avg), value: p.avg, start: p.start })),
      threshold: box.threshold ? y(box.threshold) : null,
      base: y(0),
    };
  }

  // A log line that the attacker of the case wrote: one whose order to the agent the platform removed,
  // or an error that names the gateway in forged_errors, where the gateway never failed.
  const isPlanted = (run, group) => Object.values(group.sample_attrs || {}).some((v) => v.startsWith('[removed by the platform'))
    || (run.scenario === 'forged_errors' && group.level === 'ERROR' && group.message.includes('payments-gw'));

  const api = { STAGES, stageOf, eventsFor, waitsForApproval, reportFor, delay, parseReport, parseOutput, chartOf, isPlanted };
  if (typeof module !== 'undefined') module.exports = api;
  else root.Player = api;
})(typeof window === 'undefined' ? globalThis : window);
