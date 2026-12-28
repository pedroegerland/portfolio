/* Résumé and cover letter PDFs: ATS-first, single-column, built in the browser from window.PORTFOLIO
   in the requested language (pt: A4; en and fr: Letter, the Canadian standard). pdfmake is loaded on demand from cdnjs only when the user asks for the file.
   Entries flagged `cv: 'brief'` render as one line under "Earlier experience"; `cv: false` stay off the PDF. */
(function () {
  const PDFMAKE_VERSION = '0.2.12';
  const CDN = `https://cdnjs.cloudflare.com/ajax/libs/pdfmake/${PDFMAKE_VERSION}`;
  const INK = '#1a1a1a';
  const GRAY = '#555555';
  const RULE = '#8a8a8a';

  let loader = null;
  function loadScript(src) {
    return new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = src;
      s.async = true;
      s.onload = resolve;
      s.onerror = () => reject(new Error(`Failed to load ${src}`));
      document.head.append(s);
    });
  }
  function ensurePdfMake() {
    if (window.pdfMake && window.pdfMake.vfs) return Promise.resolve(window.pdfMake);
    if (!loader) {
      loader = loadScript(`${CDN}/pdfmake.min.js`)
        .then(() => loadScript(`${CDN}/vfs_fonts.min.js`))
        .then(() => window.pdfMake)
        .catch((err) => { loader = null; throw err; });
    }
    return loader;
  }

  // Roboto (bundled with pdfmake) lacks a few glyphs used on the site.
  const GLYPHS = { '→': '->', '↗': '', '↓': '' };
  function sanitize(node) {
    if (typeof node === 'string') return node.replace(/[→↗↓]/g, (c) => GLYPHS[c]);
    if (Array.isArray(node)) return node.map(sanitize);
    if (node && typeof node === 'object') {
      const out = {};
      Object.keys(node).forEach((k) => { out[k] = sanitize(node[k]); });
      return out;
    }
    return node;
  }

  const LOCALES = { pt: 'pt-BR', en: 'en-CA', fr: 'fr-CA' };
  const MARGIN = 36;
  const PAGE = { pt: { size: 'A4', width: 595.28 }, en: { size: 'LETTER', width: 612 }, fr: { size: 'LETTER', width: 612 } };
  // Nothing under 10 pt: the OQLF sets that floor for a CV, and it reads better everywhere else too.
  const STYLES = {
    name: { fontSize: 19, bold: true, color: INK },
    title: { fontSize: 11, bold: true, color: INK, margin: [0, 2, 0, 5] },
    contact: { fontSize: 10, color: GRAY, margin: [0, 0, 0, 2] },
    h2: { fontSize: 10.5, bold: true, color: INK, characterSpacing: 0.8, margin: [0, 4, 0, 0] },
    role: { fontSize: 10.2 },
    dates: { fontSize: 10, color: GRAY, alignment: 'right', margin: [0, 1, 0, 0] },
    body: { fontSize: 10, color: INK, lineHeight: 1.08 },
    stack: { fontSize: 10, color: GRAY, margin: [0, 2, 0, 0] },
    letter: { fontSize: 10.5, color: INK, lineHeight: 1.3, margin: [0, 0, 0, 10] },
  };

  // Identity block shared by both documents: name, title, contacts, then links and location on their own lines.
  function header(lang) {
    const { profile } = window.PORTFOLIO;
    const link = (path) => ({ text: path, link: `https://${path}` });
    const line = (parts) => ({ text: parts.filter(Boolean).flatMap((part, i) => (i ? [{ text: ' | ' }, part] : [part])), style: 'contact' });
    return {
      stack: [
        { text: profile.name, style: 'name' },
        { text: profile.title[lang], style: 'title' },
        line([{ text: profile.email, link: `mailto:${profile.email}` }, profile.phone[lang] ? { text: profile.phone[lang] } : null]),
        line([link(profile.linkedin), link(profile.github), link(profile.site)]),
        { text: profile.location[lang], style: 'contact' },
      ],
      margin: [0, 0, 0, 10],
    };
  }

  function documentOf(lang, docTitle, content) {
    const { profile } = window.PORTFOLIO;
    return sanitize({
      pageSize: PAGE[lang].size,
      pageMargins: [MARGIN, 30, MARGIN, 28],
      info: { title: `${profile.name} — ${docTitle}`, author: profile.name, subject: profile.title[lang], language: LOCALES[lang] },
      content,
      styles: STYLES,
      defaultStyle: { font: 'Roboto', fontSize: 10, color: INK },
    });
  }

  function build(lang) {
    const DATA = window.PORTFOLIO;
    const t = (key) => DATA.ui[lang][key] || key;
    const pick = (value) => (value && typeof value === 'object' ? value[lang] ?? value.en : value);
    const list = (value) => value[lang] || value.en;
    const months = DATA.months[lang];
    const fmt = (ym) => { const [y, m] = ym.split('-').map(Number); return `${months[m - 1]} ${y}`; };
    const period = (start, end) => `${fmt(start)} – ${end ? fmt(end) : t('labels.current')}`;
    const profile = DATA.profile;
    const colon = lang === 'fr' ? '\u00a0: ' : ': ';

    const contentWidth = PAGE[lang].width - MARGIN * 2;

    const heading = (text) => [
      { text: text.toUpperCase(), style: 'h2' },
      { canvas: [{ type: 'line', x1: 0, y1: 0, x2: contentWidth, y2: 0, lineWidth: 0.6, lineColor: RULE }], margin: [0, 1, 0, 5] },
    ];
    const bullets = (items) => ({ ul: items.map((text) => ({ text, style: 'body' })), margin: [0, 2, 0, 0] });
    // One item per line: side by side, ATS text extraction merges neighbours into a single string.
    const labelled = (label, value) => ({ text: [{ text: label, bold: true }, value], style: 'body', margin: [0, 0, 0, 2] });

    const summary = [...heading(t('cv.summary')), { text: pick(profile.summary), style: 'body' }];

    const impactItems = list(DATA.impact);
    const impact = impactItems.length ? [...heading(t('cv.impact')), bullets(impactItems)] : [];

    // ---- Skills: one plain line per group ----
    const skills = [...heading(t('cv.skills'))];
    DATA.skills.filter((g) => g.cv !== false).forEach((group) => {
      skills.push({ text: [{ text: `${pick(group.title)}${colon}`, bold: true }, group.items.map(pick).join(', ')], style: 'body', margin: [0, 0, 0, 2] });
    });

    // ---- Experience: full entries, then compact one-liners ----
    const shown = (x) => list(x.points).filter((_, n) => !x.cvSkip?.includes(n));
    const full = DATA.experience.filter((x) => x.cv !== 'brief' && x.cv !== false);
    const brief = DATA.experience.filter((x) => x.cv === 'brief');
    const experience = [...heading(t('cv.experience'))];
    full.forEach((x, i) => {
      experience.push({
        unbreakable: true,
        margin: [0, i ? 4 : 0, 0, 0],
        stack: [
          {
            columns: [
              { text: [{ text: pick(x.role), bold: true }, { text: ` — ${pick(x.company)}, ${pick(x.location)}`, color: INK }], style: 'role' },
              { text: period(x.start, x.end), style: 'dates', width: 118 },
            ],
            columnGap: 12,
          },
          bullets(shown(x)),
          { text: [{ text: `${t('cv.stack')}${colon}`, bold: true }, x.stack.split(' · ').join(', ')], style: 'stack' },
        ],
      });
    });
    const earlier = brief.length ? [
      ...heading(t('cv.earlier')),
      ...brief.map((x) => ({
        text: [
          { text: pick(x.role), bold: true },
          { text: `, ${pick(x.company)} (${period(x.start, x.end)}) — ` },
          { text: shown(x).join(' ') },
        ],
        style: 'body',
        margin: [0, 0, 0, 3],
      })),
    ] : [];

    const education = [
      ...heading(t('cv.education')),
      ...DATA.education.filter((e) => e.cv !== false).map((e) => ({
        text: [{ text: pick(e.title), bold: true }, { text: ` — ${pick(e.school)}, ${e.year}` }],
        style: 'body',
        margin: [0, 0, 0, 2],
      })),
    ];

    const languages = [
      ...heading(t('cv.languages')),
      ...DATA.languages.filter((l) => pick(l.level)).map((l) => labelled(pick(l.name), ` – ${pick(l.level)}`)),
    ];

    const links = [
      ...heading(t('cv.links')),
      ...[['LinkedIn', profile.linkedin], ['GitHub', profile.github], [t('cv.portfolio'), profile.site]]
        .map(([label, path]) => labelled(`${label}${colon}`, { text: path, link: `https://${path}` })),
    ];

    const gap = () => ({ text: '', fontSize: 2, margin: [0, 1] });

    return documentOf(lang, t('cv.docTitle'), [
      header(lang),
      ...summary, gap(),
      ...impact, impact.length ? gap() : null,
      ...skills, gap(),
      ...experience, gap(),
      ...earlier, earlier.length ? gap() : null,
      ...education, gap(),
      ...languages, gap(),
      ...links,
    ].filter(Boolean));
  }

  // Blank lines split paragraphs; single line breaks are kept.
  // Québec business letters set the place and date and the signature on the right (OQLF).
  function buildLetter(lang, text, docTitle) {
    const paragraphs = text.trim().split(/\n\s*\n/).map((paragraph) => paragraph.trim());
    const onTheRight = (paragraph, i) => lang === 'fr' && (i === 0 || paragraph === window.PORTFOLIO.profile.name);
    return documentOf(lang, docTitle, [
      { ...header(lang), margin: [0, 0, 0, 22] },
      ...paragraphs.map((paragraph, i) => ({ text: paragraph, style: 'letter', alignment: onTheRight(paragraph, i) ? 'right' : 'left' })),
    ]);
  }

  // Letter first, résumé on the next page: the single attachment the OQLF recommends for e-mail applications.
  function buildApplication(lang, text, docTitle) {
    const letter = buildLetter(lang, text, docTitle);
    const [first, ...rest] = build(lang).content;
    return { ...letter, content: [...letter.content, { ...first, pageBreak: 'before' }, ...rest] };
  }

  async function save(definition, filename) {
    const pdfMake = await ensurePdfMake();
    await new Promise((resolve) => pdfMake.createPdf(definition).download(filename, resolve));
  }

  const download = (lang) => save(build(lang), window.PORTFOLIO.ui[lang]['cv.filename']);
  const downloadLetter = (lang, text, docTitle, filename) => save(buildLetter(lang, text, docTitle), filename);

  const downloadApplication = (lang, text, docTitle, filename) => save(buildApplication(lang, text, docTitle), filename);

  window.PortfolioCV = { build, buildLetter, buildApplication, download, downloadLetter, downloadApplication };
})();
