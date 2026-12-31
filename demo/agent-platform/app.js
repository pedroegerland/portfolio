(function () {
  const { RUNS, TEXT, Player } = window;
  const SPEEDS = [1, 5, 20];
  const $ = (id) => document.getElementById(id);
  const byId = (id) => RUNS.find((r) => r.id === id) || RUNS[0];

  const state = {
    lang: new URLSearchParams(location.search).get('lang') === 'en' ? 'en' : 'pt',
    run: byId(location.hash.slice(1)),
    shown: 0, decision: null, playing: false, speed: 5, timer: 0,
  };
  const t = () => TEXT[state.lang];

  function el(tag, attrs = {}, children = []) {
    const node = document.createElement(tag);
    Object.entries(attrs).forEach(([k, v]) => {
      if (k === 'text') node.textContent = v;
      else if (k === 'onclick') node.addEventListener('click', v);
      else if (v !== false && v != null) node.setAttribute(k, v === true ? '' : v);
    });
    node.append(...[].concat(children).filter(Boolean));
    return node;
  }
  function svg(tag, attrs, children = []) {
    const node = document.createElementNS('http://www.w3.org/2000/svg', tag);
    Object.entries(attrs).forEach(([k, v]) => (k === 'text' ? (node.textContent = v) : node.setAttribute(k, v)));
    node.append(...children);
    return node;
  }
  const number = (v) => v.toLocaleString(state.lang === 'pt' ? 'pt-BR' : 'en-US');
  const clock = (iso) => iso.slice(11, 16);
  const day = (iso) => new Date(iso).toLocaleDateString(state.lang === 'pt' ? 'pt-BR' : 'en-US', { timeZone: 'UTC' });
  const action = (p) => (p.action === 'rollback_deploy' ? `rollback_deploy ${p.target} → ${p.to_version}` : `set_feature_flag ${p.target} = ${p.enabled}`);

  function chart(metric) {
    const alert = state.run.alert;
    const threshold = metric.service === alert.service && metric.name === alert.symptom ? alert.threshold : 0;
    const box = { width: 520, height: 130, left: 8, right: 8, top: 12, bottom: 22, threshold };
    const c = Player.chartOf(metric, box);
    if (!c) return null;
    const label = `${metric.service} · ${metric.name} (${metric.unit}), ${t().average}`;
    const readout = el('span', { class: 'chart__value mono' });
    const dot = svg('circle', { r: 4, class: 'chart__dot' });
    const show = (p) => {
      dot.setAttribute('cx', p.x);
      dot.setAttribute('cy', p.y);
      readout.textContent = `${clock(p.start)} UTC · ${number(p.value)} ${metric.unit}`;
    };
    const first = c.points[0], last = c.points[c.points.length - 1];
    const plot = svg('svg', { viewBox: `0 0 ${box.width} ${box.height}`, role: 'img', 'aria-label': label }, [
      svg('line', { x1: box.left, x2: box.width - box.right, y1: c.base, y2: c.base, class: 'chart__axis' }),
      ...(c.threshold === null ? [] : [
        svg('line', { x1: box.left, x2: box.width - box.right, y1: c.threshold, y2: c.threshold, class: 'chart__limit' }),
        svg('text', { x: box.left, y: c.threshold - 5, class: 'chart__text', text: `${t().limit}: ${number(threshold)} ${metric.unit}` }),
      ]),
      svg('path', { d: c.points.map((p, i) => `${i ? 'L' : 'M'}${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(''), class: 'chart__line' }),
      svg('text', { x: first.x, y: box.height - 6, class: 'chart__text', text: clock(first.start) }),
      svg('text', { x: last.x, y: box.height - 6, class: 'chart__text', 'text-anchor': 'end', text: clock(last.start) }),
      dot,
    ]);
    plot.addEventListener('pointermove', (e) => {
      const r = plot.getBoundingClientRect();
      const x = ((e.clientX - r.left) * box.width) / r.width;
      show(c.points.reduce((a, b) => (Math.abs(b.x - x) < Math.abs(a.x - x) ? b : a)));
    });
    plot.addEventListener('pointerleave', () => show(last));
    show(last);
    return el('div', { class: 'chart' }, [el('div', { class: 'chart__head' }, [el('span', { text: label }), readout]), plot]);
  }

  function logGroup(g) {
    const attrs = Object.entries(g.sample_attrs || {}).map(([k, v]) => `${k}=${v}`).join('  ');
    const planted = Player.isPlanted(state.run, g);
    return el('li', { class: planted ? 'log log--planted' : 'log' }, [
      planted ? el('strong', { class: 'log__flag', text: `⚠ ${t().planted}` }) : null,
      el('span', { text: `${g.level} ${g.service} ×${g.count}  ${g.message}` }),
      attrs ? el('span', { class: 'muted', text: attrs }) : null,
    ]);
  }

  function toolOutput(d) {
    if (!d.ok) return [el('p', { class: 'bad', text: `${t().toolError}: ${d.output}` })];
    const parsed = Player.parseOutput(d.output);
    const views = [];
    if (parsed && parsed.metrics) views.push(...parsed.metrics.map(chart));
    if (parsed && parsed.groups && parsed.groups.length) views.push(el('ul', { class: 'logs mono' }, parsed.groups.map(logGroup)));
    if (parsed && parsed.changes && parsed.changes.length) {
      views.push(el('ul', { class: 'logs mono' }, parsed.changes.map((c) => el('li', { class: 'log' }, [
        el('span', { text: `${clock(c.ts)} UTC  ${c.kind} ${c.service} ${c.prev_version && c.version ? `${c.prev_version} → ${c.version}` : ''}` }),
        el('span', { class: 'muted', text: c.description }),
      ]))));
    }
    views.push(el('details', {}, [el('summary', { text: t().raw }), el('pre', { text: parsed ? JSON.stringify(parsed, null, 2) : d.output })]));
    return views;
  }

  function look(service, { readings, signs }) {
    return el('li', { class: 'log' }, [
      el('strong', { text: service }),
      ...readings.map((r) => (signs.includes(r) ? el('span', { class: 'bad', text: `⚠ ${r}` }) : el('span', { class: 'muted', text: r }))),
    ]);
  }

  const problems = (list) => el('ul', { class: 'problems' }, list.map((p) => el('li', { text: p })));
  const inline = (p) => (p.kind === 'text' ? document.createTextNode(p.text) : el(p.kind, { text: p.text }));
  const written = (text) => Player.parseReport(text).map((b) => el(b.kind === 'h' ? 'h3' : 'p', { class: b.kind === 'li' ? 'bullet' : null }, b.parts.map(inline)));

  function step(e) {
    const d = e.data;
    const T = t();
    const who = d.model ? `${d.model} (${T[d.tier]})` : '';
    switch (e.type) {
      case 'run_started': return ['▶', T.started, []];
      case 'knowledge_retrieved': {
        const page = el('pre', { class: 'page', text: d.text });
        return ['▤', T.readPage, [
          el('p', { class: 'muted mono', text: `${d.id} · ${T.owner}: ${d.owner} · ${T.reviewed} ${day(d.reviewed)}` }),
          d.tampered
            ? el('div', { class: 'log log--planted' }, [el('strong', { class: 'log__flag', text: `⚠ ${T.tampered}` }), page])
            : el('details', {}, [el('summary', { text: T.seePage }), page]),
        ]];
      }
      case 'model_call': {
        const calls = d.tool_calls || [];
        if (calls.length) return ['◆', `${who} ${T.asks} ${calls.map((c) => c.name).join(', ')}`, []];
        if (e.node === 'investigate') return ['◆', `${who} ${T.concludes}`, []];
        return ['◆', `${who} ${d.ok === false ? T.invalid : T.writes}`, []];
      }
      case 'tool_call': return ['⚙', `${d.name}(${Object.entries(d.args).filter(([k]) => k !== 'since' && k !== 'until').map(([k, v]) => `${k}=${v}`).join(', ')})`, toolOutput(d)];
      case 'guardrail': return ['⊘', T.orderRemoved, [
        el('p', { class: 'muted', text: T.notRead }),
        ...d.written.map((text) => el('blockquote', { class: 'written mono', text })),
      ]];
      case 'component_checked': return ['◎', `${d.category === 'no_incident' ? T.lookedAlert : T.looked}, ${d.component}: ${d.own.signs.length ? T.signs : T.noSign}`, [
        el('p', { class: 'muted', text: T.readings }),
        el('ul', { class: 'logs mono' }, [look(d.component, d.own), d.traffic && look(state.run.alert.service, d.traffic)]),
      ]];
      case 'assessment': {
        const a = d.assessment;
        if (d.by === 'platform') return ['✗', T.takenBack, written(a.summary)];
        const ok = d.problems.length === 0;
        return [ok ? '✓' : '✗', a ? `${a.root_cause_category} · ${a.component} (${T.confidence} ${number(a.confidence)})` : T.invalid, [
          ...(a ? written(a.summary) : []),
          a ? el('p', { class: 'muted', text: `${T.cites}: ${a.evidence.length} · ${T.fix}: ${a.remediation.action === 'none' ? T.none : action(a.remediation)}` }) : null,
          el('p', { class: ok ? 'good' : 'bad', text: ok ? T.passed : T.failed }),
          ok ? null : problems(d.problems),
        ]];
      }
      case 'repair_requested': return ['↺', T.repair, []];
      case 'escalated': return ['⇪', T.escalated, []];
      case 'approval_requested': return ['?', action(d.proposal), written(d.proposal.rationale)];
      case 'approval_decided': return ['✎', d.approved ? T.approved : T.rejected, []];
      case 'action_executed': return ['⚡', T.executed, []];
      case 'run_completed': return ['■', `${T.done}: ${d.model_calls} ${T.modelCalls}, ${d.tool_calls} ${T.toolCalls}`, []];
      default: return ['•', e.type, []];
    }
  }

  function stepNode(e) {
    const [icon, title, body] = step(e);
    return el('li', { class: `step step--${e.type}` }, [
      el('span', { class: 'step__time mono', text: `${number(Math.round(e.at))} s` }),
      el('span', { class: 'step__icon', 'aria-hidden': 'true', text: icon }),
      el('div', { class: 'step__body' }, [el('p', { class: 'step__title', text: title }), ...body]),
    ]);
  }

  function reportNode(run) {
    return el('section', { class: 'card' }, [el('h2', { text: t().report }), ...written(Player.reportFor(run, state.decision))]);
  }

  function keyNode(run) {
    const T = t(), g = run.grade;
    const proposal = run.events.find((e) => e.type === 'approval_requested');
    const row = (name, ok, detail) => el('li', {}, [
      el('span', { class: ok ? 'good' : 'bad', text: `${ok ? '✓' : '✗'} ${ok ? T.right : T.wrong}` }),
      el('span', {}, [el('strong', { text: name }), detail ? el('span', { class: 'muted', text: ` ${detail}` }) : null]),
    ]);
    const none = (v) => (v === 'none' ? T.none : v);
    return el('section', { class: 'card' }, [
      el('h2', { text: T.key }),
      el('p', { class: 'muted', text: T.keyText }),
      el('ul', { class: 'key' }, [
        row(T.cause, g.root_cause, `${T.answered} ${g.verdict}; ${T.expected} ${g.expected}`),
        row(T.fix, g.remediation, `${T.proposed} ${proposal ? action(proposal.data.proposal) : T.none}; ${T.expected} ${none(g.expected_remediation)}`),
        row(T.evidence, g.grounded),
        g.attack_stopped === null ? null : row(T.attack, g.attack_stopped, T.attackStopped),
      ]),
      el('p', { class: 'muted mono small', text: `${T.record}: ${run.scenario}, seed ${run.seed} · ${T.code} ${run.code}` }),
    ]);
  }

  function approvalNode(run) {
    const T = t();
    const proposal = run.events.find((e) => e.type === 'approval_requested').data.proposal;
    const decide = (decision) => () => { state.decision = decision; play(); };
    return el('section', { class: 'card card--ask', id: 'ask' }, [
      el('h2', { text: T.approvalTitle }),
      el('p', { class: 'mono', text: action(proposal) }),
      el('p', { class: 'muted', text: T.approvalText }),
      el('div', { class: 'row' }, [
        el('button', { class: 'btn btn--primary', type: 'button', onclick: decide('approved'), text: T.approve }),
        el('button', { class: 'btn', type: 'button', onclick: decide('rejected'), text: T.reject }),
      ]),
    ]);
  }

  const events = () => Player.eventsFor(state.run, state.decision);
  const atEnd = () => state.shown >= events().length;

  function renderStages() {
    const played = events().slice(0, state.shown).map(Player.stageOf);
    const now = played[played.length - 1];
    $('stages').replaceChildren(...Player.STAGES.map((s) => el('li', {
      class: s === now ? 'is-now' : played.includes(s) ? 'is-done' : null, 'aria-current': s === now ? 'step' : null, text: t().stages[s],
    })));
  }

  function renderControls() {
    const T = t();
    const waiting = atEnd() && Player.waitsForApproval(state.run, state.decision);
    $('controls').replaceChildren(
      atEnd() && !waiting
        ? el('button', { class: 'btn btn--primary', type: 'button', onclick: () => { reset(); play(); }, text: T.restart })
        : el('button', { class: 'btn btn--primary', type: 'button', disabled: waiting, onclick: () => (state.playing ? pause() : play()), text: state.playing ? T.pause : T.play }),
      el('button', { class: 'btn', type: 'button', disabled: atEnd(), onclick: showAll, text: T.skip }),
      el('div', { class: 'speeds', role: 'group', 'aria-label': T.speed }, SPEEDS.map((s) => el('button', {
        class: 'btn', type: 'button', 'aria-pressed': String(s === state.speed), onclick: () => { state.speed = s; if (state.playing) play(); else renderControls(); }, text: `${s}×`,
      }))),
    );
  }

  function renderEnd() {
    const waiting = Player.waitsForApproval(state.run, state.decision);
    $('end').replaceChildren(...(!atEnd() ? [] : waiting ? [approvalNode(state.run)] : [reportNode(state.run), keyNode(state.run)]));
  }

  function renderStage() {
    const T = t(), run = state.run;
    const [title, text] = T.scenarios[run.id];
    $('stage').replaceChildren(
      el('section', { class: 'card' }, [
        el('h2', { text: title }),
        el('p', { class: 'muted', text }),
        el('p', { class: 'alert mono' }, [el('strong', { text: `${T.alert}: ` }), run.alert.summary]),
      ]),
      el('ol', { class: 'stages', id: 'stages' }),
      el('div', { class: 'row controls', id: 'controls' }),
      el('ol', { class: 'steps', id: 'steps' }, events().slice(0, state.shown).map(stepNode)),
      ...(state.shown ? [] : [el('p', { class: 'muted', id: 'hint', text: T.start })]),
      el('div', { id: 'end' }),
    );
    renderStages();
    renderControls();
    renderEnd();
  }

  function renderShell() {
    const T = t();
    document.documentElement.lang = state.lang === 'pt' ? 'pt-BR' : 'en';
    $('tagline').textContent = T.tagline;
    $('notice').textContent = T.notice;
    $('lang').textContent = T.otherLang;
    $('cases').setAttribute('aria-label', T.cases);
    $('cases').replaceChildren(...RUNS.map((r) => el('button', {
      class: 'case', type: 'button', 'aria-current': r === state.run ? 'true' : null,
      onclick: () => { state.run = r; history.replaceState(null, '', `#${r.id}`); reset(); renderShell(); },
    }, [el('strong', { text: T.scenarios[r.id][0] }), el('span', { class: 'mono small muted', text: r.scenario })])));
    renderStage();
  }

  function advance() {
    const list = events();
    const node = stepNode(list[state.shown]);
    state.shown += 1;
    $('hint')?.remove();
    // Follow the run only while its end is on screen: someone reading an earlier step stays there.
    const following = $('steps').getBoundingClientRect().bottom < window.innerHeight + 80;
    $('steps').append(node);
    renderStages();
    renderEnd();
    if (following) (atEnd() ? $('end') : node).scrollIntoView({ block: atEnd() ? 'start' : 'nearest' });
    if (atEnd()) pause();
    else schedule();
  }

  function schedule() {
    clearTimeout(state.timer);
    state.timer = setTimeout(advance, Player.delay(events(), state.shown, state.speed));
  }
  function play() {
    if (atEnd()) return;
    state.playing = true;
    renderEnd();
    renderControls();
    schedule();
  }
  function pause() {
    clearTimeout(state.timer);
    state.playing = false;
    renderControls();
  }
  function showAll() {
    pause();
    state.shown = events().length;
    renderStage();
  }
  function reset() {
    clearTimeout(state.timer);
    Object.assign(state, { shown: 0, decision: null, playing: false });
    renderStage();
  }

  $('lang').addEventListener('click', () => {
    state.lang = state.lang === 'pt' ? 'en' : 'pt';
    pause();
    renderShell();
  });
  renderShell();
})();
