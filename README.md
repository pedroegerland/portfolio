# Pedro Egerland — Portfólio / Portfolio

🇧🇷 Site pessoal em português, inglês e francês (Québec) com projetos, experiência, habilidades e contato.
Publicado em **https://pedroegerland.github.io/portfolio/** via GitHub Pages.

🇬🇧 Personal site in Portuguese, English and French (Québec) with projects, experience, skills and contact.
Published at **https://pedroegerland.github.io/portfolio/** through GitHub Pages.

## Como funciona / How it works

- HTML, CSS e JavaScript puros — sem build, sem dependências. / Plain HTML, CSS and JS — no build step, no dependencies.
- Todo o conteúdo fica em [`data.js`](data.js) com campos `{ pt, en, fr }` (sem `fr`, vale o `en`: bullets e legendas dos projetos); [`app.js`](app.js) renderiza e troca o idioma
  (`?lang=pt|en|fr`, salvo em `localStorage`, padrão pelo idioma do navegador). / All content lives in `data.js` as `{ pt, en, fr }`
  fields (a missing `fr` falls back to `en`: project bullets and captions); `app.js` renders it and switches language.
- Capturas de tela em [`assets/projects/`](assets/projects/) foram tiradas das aplicações rodando localmente. / Screenshots
  were taken from the applications running locally.
- O botão "Baixar currículo" gera o PDF no navegador, na hora, a partir de `data.js` e no idioma ativo ([`cv.js`](cv.js), com
  [pdfmake](https://pdfmake.github.io/docs/) carregado sob demanda). Layout em coluna única, pensado para ATS; PT sai em A4; EN e FR em Letter.
  Entradas com `cv: 'brief'` viram uma linha no PDF e `cv: false` ficam só no site. / The résumé button builds an ATS-first,
  single-column PDF in the browser from `data.js` in the active language (`cv.js` + pdfmake, loaded on demand): A4 for PT, Letter for EN and FR.
  Entries flagged `cv: 'brief'` become one line in the PDF and `cv: false` stay on the site only.
- Métricas: preencha `metrics` em `data.js` (ex.: `bureauCost: '32%'`) e o número entra nas frases marcadas com `[[ ... {bureauCost}]]`,
  no site e no PDF, nos três idiomas; vazio, o trecho some. / Metrics: fill `metrics`
  in `data.js` and the number shows up in every marked sentence; while empty, the segment is dropped.
- [`cover-letter.html`](cover-letter.html) gera a carta de apresentação (PT-BR, EN-CA, FR-CA) a partir da empresa e da descrição da vaga coladas,
  cruzando a vaga com o currículo por palavras-chave ([`letter.js`](letter.js)), sem IA nem servidor. A página é `noindex` e a aba só aparece
  no navegador que já a abriu. / Builds a cover letter from a pasted posting by keyword matching against the résumé, with no AI or server.
- Regras de mercado seguidas pelos PDFs / Market rules behind the PDFs: 2 páginas, sem foto nem dados pessoais ([Job Bank](https://www.jobbank.gc.ca/findajob/resources/write-good-resume),
  [OQLF](https://vitrinelinguistique.oqlf.gouv.qc.ca/22593/la-redaction-et-la-communication/redaction-administrative-et-commerciale/curriculum-vitae/conseils-pour-la-redaction-du-curriculum-vitae)),
  letra de 10 pt ou mais (OQLF), carta de uma página com data e assinatura à direita em FR. `cvSkip` tira do PDF os bullets que sobram. /
  2 pages, no photo or personal data, 10 pt minimum, one-page letter; `cvSkip` keeps surplus bullets off the PDF.
- [`demo/`](demo/) traz as demonstrações dos produtos (MealMate, AgendaDeck, LojaDeck, ImobiDeck, MicroTrade): o app real com dados inventados,
  todo no navegador, sem servidor nem AWS. O ServiceDeck usa os mesmos endereços na prévia ao vivo. Para atualizar, rode `./update-demos.sh`
  (gera a partir dos repositórios vizinhos) e faça o commit. / Product demos: the real apps over made-up data, entirely in the browser.
  ServiceDeck embeds the same addresses. Run `./update-demos.sh` and commit to refresh them.
  O `demo/agent-platform/` é a reprodução de execuções reais gravadas na avaliação do agente. / A replay of real recorded agent runs.
- Testes / Tests: `node --test` (rodam antes do deploy / run before the deploy).
- Deploy automático pelo workflow [`pages.yml`](.github/workflows/pages.yml) a cada push em `main`. / Deployed automatically
  on every push to `main`.

## Projetos em destaque / Featured projects

| Projeto | Stack | Repositório |
|---------|-------|-------------|
| Agent Platform | AI incident agent: Python + LangGraph, Go MCP tools, local LLMs (Ollama), human approval, shadow-mode pilot on a real AWS account | [agent-platform](https://github.com/pedroegerland/agent-platform) |
| Karen Clemente Ateliê | Go + React monolith, DynamoDB, S3/CloudFront, Lambda, CDK | [karenclementeatelie](https://github.com/pedroegerland/karenclementeatelie) |
| Imobiliária Marques & Henriques | React/TS, Go Lambdas, DynamoDB, Cognito, SAM | [imobiliaria-marques-e-henriques](https://github.com/pedroegerland/imobiliaria-marques-e-henriques) |
| MealMate | Go 1.27 + React monolith, SQLite, JWT, ECS Fargate + EFS (CDK) | [mealmate](https://github.com/pedroegerland/mealmate) |

## Rodar localmente / Run locally

```bash
python3 -m http.server 4173
# http://localhost:4173
```

## Licença / License

Código sob [MIT](LICENSE). Textos, imagens e marcas dos projetos pertencem aos respectivos donos. /
Code under MIT; project texts, images and brands belong to their owners.
