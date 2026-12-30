const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

global.window = {};
require('../data.js');
require('../cv.js');
require('../letter.js');
const { PORTFOLIO: DATA, PortfolioCV: CV, PortfolioLetter: Letter } = window;
const LANGS = ['pt', 'en', 'fr'];

const textOf = (node) => {
  if (typeof node === 'string') return node;
  if (Array.isArray(node)) return node.map(textOf).join('');
  if (!node || typeof node !== 'object') return '';
  return ['text', 'stack', 'columns', 'ul'].filter((k) => node[k]).map((k) => textOf(node[k])).join('') + (node.style ? '\n' : '');
};
const cvText = (lang) => textOf(CV.build(lang).content);

test('every interface string exists in the three languages', () => {
  LANGS.forEach((lang) => assert.deepEqual(Object.keys(DATA.ui[lang]).sort(), Object.keys(DATA.ui.pt).sort()));
});

test('every demo is published with the site and refuses network requests', () => {
  const demos = DATA.projects.filter((p) => p.demo);
  assert.equal(demos.length, 6);
  demos.forEach((p) => {
    const html = fs.readFileSync(path.join(__dirname, '..', p.demo, 'index.html'), 'utf8');
    // Vite writes the quotes of the policy as entities, which browsers decode.
    assert.match(html.replaceAll('&#39;', "'"), /connect-src 'none'/, p.demo);
    [...html.matchAll(/(?:src|href)="\.\/([^"]+)"/g)].forEach(([, file]) => assert.ok(fs.existsSync(path.join(__dirname, '..', p.demo, file)), `${p.demo}${file}`));
  });
});

test('résumé content has a French version of every bullet', () => {
  DATA.experience.forEach((x) => assert.equal(x.points.fr.length, x.points.en.length));
  assert.equal(DATA.impact.fr.length, DATA.impact.en.length);
});

test('résumé leaves out unfilled metrics, the footer and loose separators', () => {
  LANGS.forEach((lang) => {
    const text = cvText(lang);
    assert.doesNotMatch(text, /\[\[|\]\]|\{\w+\}|undefined|Generated from|Gerado a partir/);
    assert.equal(CV.build(lang).footer, undefined);
    text.split('\n').filter((l) => /^(Stack|Technologies)/.test(l)).forEach((l) => assert.doesNotMatch(l, /·/));
  });
});

test('languages and links are one per line', () => {
  const lines = cvText('fr').split('\n');
  ['Portugais – Langue maternelle', 'Anglais – Avancé (usage professionnel quotidien)', 'Français – Débutant (en apprentissage)', 'GitHub\u00a0: github.com/pedroegerland'].forEach((l) => assert.ok(lines.includes(l), l));
});

test('no résumé or letter text is set under 10 pt', () => {
  LANGS.forEach((lang) => {
    const { styles, defaultStyle } = CV.build(lang);
    [defaultStyle, ...Object.values(styles)].forEach((style) => assert.ok(style.fontSize >= 10));
  });
});

test('the letter is one short page: up to four paragraphs, interview request and enclosure', () => {
  const job = { company: 'Acme', role: 'Go Developer', source: 'LinkedIn', ...Letter.analyze('Payments, KYC, legacy, Kafka, React, APIs') };
  LANGS.forEach((lang) => {
    const text = Letter.write(lang, job);
    assert.ok(text.split('\n\n').filter((p) => p.length > 100).length <= 4);
    assert.match(text, /entrevista|interview|entrevue/);
    assert.match(text, /LinkedIn/);
    assert.match(text, /(Anexo|Enclosure|Pièce jointe) ?:/);
  });
});

test('Québec letters put the date and the signature on the right', () => {
  const text = Letter.write('fr', { company: 'Acme', role: '', ...Letter.analyze('Go') });
  const right = CV.buildLetter('fr', text, 'x').content.filter((node) => node.alignment === 'right').map((node) => node.text);
  assert.equal(right.length, 2);
  assert.equal(right[1], DATA.profile.name);
});

test('the letter only claims technologies that are in data.js', () => {
  const known = JSON.stringify([DATA.skills, DATA.experience.map((x) => x.stack)]).toLowerCase();
  Letter.TERMS.forEach(([label]) => assert.ok(known.includes(label.toLowerCase()), label));
});

test('company and role are read from the usual ways of pasting a posting', () => {
  const cases = [
    ['Acme Inc.\nSenior Backend Developer\n\nWe build things.', 'Acme Inc.', 'Senior Backend Developer'],
    ['Empresa: Banco Azul\nVaga: Engenheiro de Software Sênior\nDescrição', 'Banco Azul', 'Engenheiro de Software Sênior'],
    ['Entreprise : Desjardins\nPoste : Développeur Go', 'Desjardins', 'Développeur Go'],
    ['Senior Software Engineer at Shopify\nAbout the role', 'Shopify', 'Senior Software Engineer'],
  ];
  cases.forEach(([text, company, role]) => assert.deepEqual(Letter.parsePosting(text), { company, role }));
});

test('matching ignores lookalike words and reports what the résumé lacks', () => {
  const { terms, gaps } = Letter.analyze('You will go to clients. Our go-to stack is JavaScript, Kafka and Java on Azure.');
  assert.deepEqual(terms, ['Kafka']);
  assert.deepEqual(gaps, ['Java', 'Azure']);
  assert.ok(Letter.analyze('Backend in Go and AWS').terms.includes('Go'));
});

test('the letter follows the posting and never mentions the gaps', () => {
  const posting = 'Wealth platform with investment APIs in Go. Java and Azure a plus. Investment products for retirement.';
  const job = { company: 'Acme', role: 'Go Developer', ...Letter.analyze(posting) };
  assert.equal(job.themes[0], 'wealth');
  LANGS.forEach((lang) => {
    const text = Letter.write(lang, job, new Date(2026, 11, 28, 12));
    assert.match(text, /Acme/);
    assert.match(text, /Go Developer/);
    assert.match(text, /28/);
    assert.doesNotMatch(text, /Java|Azure|undefined|null/);
  });
});
