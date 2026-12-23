# Pedro Egerland — Portfólio / Portfolio

🇧🇷 Site pessoal bilíngue (português e inglês) com projetos, experiência, habilidades e contato.
Publicado em **https://pedroegerland.github.io/portfolio/** via GitHub Pages.

🇬🇧 Bilingual (Portuguese/English) personal site with projects, experience, skills and contact.
Published at **https://pedroegerland.github.io/portfolio/** through GitHub Pages.

## Como funciona / How it works

- HTML, CSS e JavaScript puros — sem build, sem dependências. / Plain HTML, CSS and JS — no build step, no dependencies.
- Todo o conteúdo fica em [`data.js`](data.js) com campos `{ pt, en }`; [`app.js`](app.js) renderiza e troca o idioma
  (`?lang=pt|en`, salvo em `localStorage`, padrão pelo idioma do navegador). / All content lives in `data.js` as `{ pt, en }`
  fields; `app.js` renders it and switches language.
- Capturas de tela em [`assets/projects/`](assets/projects/) foram tiradas das aplicações rodando localmente. / Screenshots
  were taken from the applications running locally.
- O botão "Baixar currículo" gera o PDF no navegador, na hora, a partir de `data.js` e no idioma ativo ([`cv.js`](cv.js), com
  [pdfmake](https://pdfmake.github.io/docs/) carregado sob demanda). Layout em coluna única, pensado para ATS; PT sai em A4 e EN em Letter.
  Entradas com `cv: 'brief'` viram uma linha no PDF e `cv: false` ficam só no site. / The résumé button builds an ATS-first,
  single-column PDF in the browser from `data.js` in the active language (`cv.js` + pdfmake, loaded on demand): A4 for PT, Letter for EN.
  Entries flagged `cv: 'brief'` become one line in the PDF and `cv: false` stay on the site only.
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
