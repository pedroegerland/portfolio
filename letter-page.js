(function () {
  const { parsePosting, analyze, write, filename, TEMPLATES } = window.PortfolioLetter;
  const LANG_HTML = { pt: 'pt-BR', en: 'en-CA', fr: 'fr-CA' };
  const $ = (id) => document.getElementById(id);
  const posting = $('posting'), company = $('company'), role = $('role'), output = $('letter-text'), status = $('letter-status');
  const letters = { pt: '', en: '', fr: '' };
  let active = 'pt';
  let edited = false;

  try { localStorage.setItem('letterTool', '1'); } catch (_) { /* storage blocked */ }

  function show(lang) {
    active = lang;
    output.value = letters[lang];
    output.lang = LANG_HTML[lang];
    status.textContent = '';
    document.querySelectorAll('[data-letter]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.letter === lang));
  }

  posting.addEventListener('input', () => {
    const found = parsePosting(posting.value);
    company.value = found.company;
    role.value = found.role;
  });

  $('letter-form').addEventListener('submit', (e) => {
    e.preventDefault();
    if (edited && !confirm('Gerar de novo substitui o texto que você editou. Continuar?')) return;
    const match = analyze(posting.value);
    const job = { company: company.value.trim(), role: role.value.trim(), source: $('source').value.trim(), ...match };
    Object.keys(letters).forEach((lang) => { letters[lang] = write(lang, job); });
    edited = false;
    $('letter-terms').textContent = match.terms.length
      ? `Na vaga e no seu currículo: ${match.terms.join(', ')}.`
      : 'Nenhuma tecnologia do seu currículo apareceu na vaga. Revise a carta antes de enviar.';
    $('letter-gaps').textContent = match.gaps.length ? `Na vaga, mas fora do seu currículo (não entrou na carta): ${match.gaps.join(', ')}.` : '';
    $('letter-result').hidden = false;
    show(active);
    $('letter-result').scrollIntoView({ behavior: 'smooth' });
  });

  output.addEventListener('input', () => { letters[active] = output.value; edited = true; });
  document.querySelectorAll('[data-letter]').forEach((b) => b.addEventListener('click', () => show(b.dataset.letter)));

  $('letter-copy').addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(output.value);
      status.textContent = 'Texto copiado.';
    } catch (_) {
      output.select();
      status.textContent = 'Não foi possível copiar. O texto está selecionado: use Ctrl/Cmd+C.';
    }
  });

  function onDownload(id, download, withResume) {
    const button = $(id);
    button.addEventListener('click', async () => {
      button.disabled = true;
      status.textContent = 'Gerando PDF…';
      try {
        await download(active, output.value, TEMPLATES[active].docTitle, filename(active, company.value.trim(), withResume));
        status.textContent = 'PDF baixado.';
      } catch (err) {
        console.error(err);
        status.textContent = 'Não foi possível gerar o PDF. Verifique a conexão e tente de novo.';
      } finally {
        button.disabled = false;
      }
    });
  }
  onDownload('letter-pdf', window.PortfolioCV.downloadLetter, false);
  onDownload('application-pdf', window.PortfolioCV.downloadApplication, true);
})();
