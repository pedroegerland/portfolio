(function () {
  const DATA = window.PORTFOLIO;
  const SUPPORTED = ['pt', 'en', 'fr'];
  const HTML_LANG = { pt: 'pt-BR', en: 'en', fr: 'fr-CA' };
  const OG_LOCALE = { pt: 'pt_BR', en: 'en_US', fr: 'fr_CA' };
  const MONTHS = DATA.months;

  function detectLang() {
    const fromQuery = new URLSearchParams(location.search).get('lang');
    if (SUPPORTED.includes(fromQuery)) return fromQuery;
    try {
      const saved = localStorage.getItem('lang');
      if (SUPPORTED.includes(saved)) return saved;
    } catch (_) { /* storage blocked */ }
    const browser = (navigator.language || 'pt').slice(0, 2).toLowerCase();
    return SUPPORTED.includes(browser) ? browser : 'en';
  }

  const t = (lang, key) => (DATA.ui[lang] && DATA.ui[lang][key]) || DATA.ui.pt[key] || key;
  const pick = (lang, value) => (value && typeof value === 'object' && !Array.isArray(value) ? value[lang] ?? value.en : value);
  const list = (lang, value) => value[lang] || value.en;
  const el = (tag, attrs = {}, children = []) => {
    const node = document.createElement(tag);
    Object.entries(attrs).forEach(([k, v]) => {
      if (v == null || v === false) return;
      if (k === 'class') node.className = v;
      else if (k === 'text') node.textContent = v;
      else if (k === 'html') node.innerHTML = v;
      else node.setAttribute(k, v === true ? '' : v);
    });
    [].concat(children).forEach((c) => c && node.append(c));
    return node;
  };

  function formatPeriod(lang, start, end) {
    const fmt = (ym) => {
      const [y, m] = ym.split('-').map(Number);
      return `${MONTHS[lang][m - 1]} ${y}`;
    };
    return `${fmt(start)} — ${end ? fmt(end) : t(lang, 'labels.current')}`;
  }

  // Photo carousel of a project card: arrows, counter, ← → keys, swipe,
  // a thumbnail strip that follows the photo, and the lightbox in sync.
  function carousel(lang, shots) {
    let index = 0;
    const many = shots.length > 1;
    const img = el('img', { src: shots[0].src, alt: pick(lang, shots[0].alt), loading: 'eager', decoding: 'async', draggable: 'false' });
    const count = many ? el('span', { class: 'project__count', 'aria-live': 'polite' }) : null;
    const nav = (dir, label, sym) => {
      const b = el('button', { type: 'button', class: `project__nav project__nav--${dir}`, 'aria-label': t(lang, label), text: sym });
      b.addEventListener('click', (e) => { e.stopPropagation(); show(index + (dir === 'prev' ? -1 : 1)); });
      return b;
    };
    const main = el('figure', { class: 'project__shot' }, [img, many ? nav('prev', 'aria.prev', '‹') : null, many ? nav('next', 'aria.next', '›') : null, count]);
    const caption = el('p', { class: 'project__caption' });
    const thumbs = el('div', { class: 'project__thumbs' });
    const buttons = shots.map((s, i) => {
      const b = el('button', { type: 'button', 'aria-label': pick(lang, s.alt) }, [el('img', { src: s.src, alt: '', loading: 'lazy' })]);
      b.addEventListener('click', () => show(i));
      thumbs.append(b);
      return b;
    });

    function show(i, fromLightbox) {
      index = (i + shots.length) % shots.length;
      const s = shots[index];
      img.src = s.src;
      img.alt = pick(lang, s.alt);
      caption.textContent = pick(lang, s.alt);
      main.classList.toggle('project__shot--contain', s.fit === 'contain');
      if (count) count.textContent = `${index + 1} / ${shots.length}`;
      buttons.forEach((b, j) => b.setAttribute('aria-current', j === index));
      // Keep the active thumbnail visible without scrolling the page.
      const b = buttons[index];
      if (many) thumbs.scrollTo({ left: b.offsetLeft - (thumbs.clientWidth - b.offsetWidth) / 2, behavior: 'smooth' });
      // Warm the neighbours so the next click is instant.
      [index + 1, index - 1].forEach((k) => { const n = shots[(k + shots.length) % shots.length]; if (n) new Image().src = n.src; });
      if (!fromLightbox && lightboxOwner === show) setLightbox(shots, index, lang);
    }

    // Swipe on touch screens; a tap opens the lightbox.
    let x0 = null;
    main.addEventListener('pointerdown', (e) => { x0 = e.clientX; });
    main.addEventListener('pointerup', (e) => {
      if (x0 == null) return;
      const dx = e.clientX - x0;
      x0 = null;
      if (many && Math.abs(dx) > 40) show(index + (dx < 0 ? 1 : -1));
      else if (!e.target.closest('.project__nav')) openLightbox(shots, index, lang, show);
    });

    const box = el('div', { class: 'project__media', tabindex: '0', 'aria-label': t(lang, 'aria.gallery'), 'aria-roledescription': 'carousel' }, [main, caption, many ? thumbs : null]);
    box.addEventListener('keydown', (e) => {
      if (!lightbox.hidden) return; // the lightbox handles the keys while open
      if (e.key === 'ArrowRight') { e.preventDefault(); show(index + 1); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); show(index - 1); }
    });
    show(0);
    return box;
  }

  function renderProjects(lang) {
    const root = document.getElementById('projects-list');
    root.replaceChildren();
    DATA.projects.forEach((p) => {
      const shots = p.shots || [];
      let media = null;
      if (shots.length > 0) {
        media = carousel(lang, shots);
      }

      const links = el('div', { class: 'project__links' });
      if (p.live) links.append(el('a', { class: 'btn btn--primary btn--sm', href: p.live, target: '_blank', rel: 'noreferrer', text: `${t(lang, 'labels.live')} ↗` }));
      if (p.demo) links.append(el('a', { class: 'btn btn--primary btn--sm', href: `${p.demo}?lang=${lang === 'pt' ? 'pt' : 'en'}`, target: '_blank', rel: 'noreferrer', text: `${t(lang, 'labels.demo')} ↗` }));
      if (p.repo && !p.repoPrivate) links.append(el('a', { class: 'btn btn--ghost btn--sm', href: p.repo, target: '_blank', rel: 'noreferrer', text: `${t(lang, 'labels.repo')} ↗` }));

      const body = el('div', { class: 'project__body' }, [
        el('div', { class: 'project__top' }, [
          el('h3', { text: pick(lang, p.name) }),
          el('span', { class: `badge badge--${p.status}`, text: t(lang, `labels.status.${p.status}`) }),
        ]),
        el('p', { class: 'project__desc', text: pick(lang, p.desc) }),
        el('ul', { class: 'project__points' }, list(lang, p.points).map((pt) => el('li', { text: pt }))),
        el('div', { class: 'tags' }, p.tags.map((tag) => el('span', { class: 'tag', text: tag }))),
        links,
        p.repoPrivate ? el('p', { class: 'project__note', text: `// ${t(lang, 'labels.private')}` }) : null,
      ]);

      root.append(el('article', { class: `project${media ? '' : ' project--no-media'}`, id: `project-${p.id}` }, [
        media,
        body,
      ]));
    });
  }

  function renderExperience(lang) {
    const root = document.getElementById('experience-list');
    root.replaceChildren();
    DATA.experience.forEach((x) => {
      root.append(el('li', { class: `tl ${x.end ? '' : 'tl--current'}` }, [
        el('div', { class: 'tl__meta' }, [
          el('span', { class: 'tl__period', text: formatPeriod(lang, x.start, x.end) }),
          el('span', { text: pick(lang, x.location) }),
        ]),
        el('h3', { class: 'tl__role' }, [
          document.createTextNode(`${pick(lang, x.role)} · `),
          el('span', { class: 'tl__company', text: pick(lang, x.company) }),
        ]),
        el('ul', { class: 'tl__points' }, list(lang, x.points).map((pt) => el('li', { text: pt }))),
        el('p', { class: 'tl__stack', text: x.stack }),
      ]));
    });
  }

  function renderSkills(lang) {
    const root = document.getElementById('skills-list');
    root.replaceChildren();
    DATA.skills.forEach((group) => {
      root.append(el('div', { class: 'skill' }, [
        el('h3', { text: pick(lang, group.title) }),
        el('div', { class: 'tags' }, group.items.map((item) => el('span', { class: 'tag', text: pick(lang, item) }))),
      ]));
    });
  }

  function renderImpact(lang) {
    const root = document.getElementById('impact-list');
    const items = list(lang, DATA.impact);
    root.replaceChildren(...items.map((text) => el('li', { text })));
    root.closest('section').hidden = items.length === 0;
  }

  function renderLists(lang) {
    const edu = document.getElementById('education-list');
    edu.replaceChildren(...DATA.education.map((e) => el('li', {}, [el('strong', { text: pick(lang, e.title) }), el('span', { text: `${pick(lang, e.school)} · ${e.year}` })])));
    const langs = document.getElementById('languages-list');
    langs.replaceChildren(...DATA.languages.filter((l) => pick(lang, l.level)).map((l) => el('li', {}, [el('strong', { text: pick(lang, l.name) }), el('span', { text: pick(lang, l.level) })])));
    const goals = document.getElementById('goals-list');
    goals.replaceChildren(...list(lang, DATA.goals).map((g) => el('li', {}, [el('strong', { text: g })])));
    // Goals read as filler to North American recruiters; keep the block for the Brazilian page only.
    document.getElementById('goals-block').hidden = lang !== 'pt';
  }

  function applyStatic(lang) {
    document.querySelectorAll('[data-i18n]').forEach((node) => {
      node.textContent = t(lang, node.getAttribute('data-i18n'));
    });
    document.querySelectorAll('[data-i18n-aria]').forEach((node) => {
      node.setAttribute('aria-label', t(lang, node.getAttribute('data-i18n-aria')));
    });
    document.querySelectorAll('[data-cv]').forEach((node) => {
      if (!node.disabled) node.textContent = `${t(lang, 'hero.cv')} ↓`;
    });
    const setMeta = (selector, value) => { const node = document.querySelector(selector); if (node) node.setAttribute('content', value); };
    setMeta('meta[name="description"]', t(lang, 'meta.description'));
    setMeta('meta[property="og:title"]', t(lang, 'meta.ogTitle'));
    setMeta('meta[property="og:description"]', t(lang, 'meta.description'));
    setMeta('meta[property="og:locale"]', OG_LOCALE[lang]);
    const alternates = SUPPORTED.filter((l) => l !== lang);
    document.querySelectorAll('meta[property="og:locale:alternate"]').forEach((node, i) => node.setAttribute('content', OG_LOCALE[alternates[i]]));
    document.documentElement.lang = HTML_LANG[lang];
    document.querySelectorAll('.lang button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.lang === lang));
  }

  let currentLang = 'pt';
  function setLang(lang, persist = true) {
    currentLang = lang;
    applyStatic(lang);
    renderProjects(lang);
    renderImpact(lang);
    renderExperience(lang);
    renderSkills(lang);
    renderLists(lang);
    if (persist) {
      try { localStorage.setItem('lang', lang); } catch (_) { /* ignore */ }
      const url = new URL(location.href);
      url.searchParams.set('lang', lang);
      history.replaceState(null, '', url);
    }
  }

  // Lightbox
  // Lightbox: full-size photo with the same prev/next as its card.
  const lightbox = document.getElementById('lightbox');
  let lightboxOwner = null; // the card's show(), kept in sync
  let lbShots = [], lbIndex = 0, lbLang = 'pt';
  function setLightbox(shots, index, lang) {
    lbShots = shots; lbIndex = index; lbLang = lang;
    const s = shots[index];
    const target = lightbox.querySelector('img');
    target.src = s.src;
    target.alt = pick(lang, s.alt);
    lightbox.querySelector('.lightbox__caption').textContent = pick(lang, s.alt);
    lightbox.querySelector('.lightbox__count').textContent = shots.length > 1 ? `${index + 1} / ${shots.length}` : '';
    lightbox.querySelectorAll('.lightbox__nav').forEach((b) => { b.hidden = shots.length < 2; });
  }
  function openLightbox(shots, index, lang, owner) {
    lightboxOwner = owner;
    setLightbox(shots, index, lang);
    lightbox.hidden = false;
    document.body.style.overflow = 'hidden';
  }
  function stepLightbox(d) {
    const i = (lbIndex + d + lbShots.length) % lbShots.length;
    setLightbox(lbShots, i, lbLang);
    if (lightboxOwner) lightboxOwner(i, true);
  }
  function closeLightbox() {
    lightbox.hidden = true;
    lightboxOwner = null;
    document.body.style.overflow = '';
  }
  lightbox.addEventListener('click', (e) => {
    if (e.target.closest('.lightbox__nav')) return stepLightbox(e.target.closest('.lightbox__nav--prev') ? -1 : 1);
    if (e.target.closest('.lightbox__figure img')) return; // clicking the photo keeps it open
    closeLightbox();
  });
  let lbX = null;
  lightbox.addEventListener('pointerdown', (e) => { lbX = e.clientX; });
  lightbox.addEventListener('pointerup', (e) => {
    if (lbX != null && lbShots.length > 1 && Math.abs(e.clientX - lbX) > 40) stepLightbox(e.clientX < lbX ? 1 : -1);
    lbX = null;
  });
  document.addEventListener('keydown', (e) => {
    if (lightbox.hidden) return;
    if (e.key === 'Escape') closeLightbox();
    if (e.key === 'ArrowRight' && lbShots.length > 1) stepLightbox(1);
    if (e.key === 'ArrowLeft' && lbShots.length > 1) stepLightbox(-1);
  });

  document.querySelectorAll('.lang button').forEach((b) => b.addEventListener('click', () => setLang(b.dataset.lang)));

  // Résumé: generated on the fly from DATA in the active language (see cv.js).
  document.querySelectorAll('[data-cv]').forEach((btn) => btn.addEventListener('click', async () => {
    const lang = currentLang;
    const buttons = [...document.querySelectorAll('[data-cv]')];
    buttons.forEach((b) => { b.disabled = true; b.textContent = t(lang, 'cv.generating'); });
    try {
      await window.PortfolioCV.download(lang);
    } catch (err) {
      console.error(err);
      alert(t(lang, 'cv.error'));
    } finally {
      buttons.forEach((b) => { b.disabled = false; b.textContent = `${t(currentLang, 'hero.cv')} ↓`; });
    }
  }));
  // The cover letter tool is for the site's owner: its tab only shows in browsers that have opened the page.
  try { document.getElementById('letter-link').hidden = localStorage.getItem('letterTool') !== '1'; } catch (_) { /* storage blocked */ }
  document.getElementById('year').textContent = new Date().getFullYear();
  setLang(detectLang(), false);
})();
