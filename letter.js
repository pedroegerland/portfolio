/* Cover letter writer: matches a job posting against what the résumé really says and fills a template per language.
   Runs entirely in the browser with no AI service, so the posting never leaves the page. */
(function () {
  // Only technologies present in data.js; tests/letter.test.js enforces it.
  const TERMS = [
    ['Go', /\bgolang\b|(?<![\w-])Go(?![\w-]|\s+(?:to|live|ahead|beyond|above|further|the)\b)/],
    ['Node.js', /\bnode(?:\.?js)?\b/i], ['TypeScript', /\btypescript\b/i], ['GraphQL', /\bgraphql\b/i], ['gRPC', /\bgrpc\b/i],
    ['REST', /\bREST(?:ful)?\b/], ['AWS', /\baws\b|amazon web services/i], ['Kubernetes', /\bkubernetes\b|\bk8s\b|\beks\b/i],
    ['Docker', /\bdocker\b/i], ['Terraform', /\bterraform\b/i], ['Serverless', /\bserverless\b|\blambda\b/i],
    ['PostgreSQL', /\bpostgres(?:ql)?\b/i], ['MongoDB', /\bmongo(?:db)?\b/i], ['DynamoDB', /\bdynamo ?db\b/i], ['Redis', /\bredis\b/i],
    ['Kafka', /\bkafka\b/i], ['RabbitMQ', /\brabbit ?mq\b/i], ['SQS/SNS', /\bsqs\b|\bsns\b/i], ['ElasticSearch', /\belastic ?search\b/i],
    ['Datadog', /\bdatadog\b/i], ['CI/CD', /\bci ?\/ ?cd\b/i], ['React', /\breact(?:\.?js)?\b(?! native)/i], ['Next.js', /\bnext\.?js\b/i],
    ['React Native', /\breact native\b/i], ['Flutter', /\bflutter\b/i],
  ];

  // Common requirements the résumé does not claim: reported to the user, never written in the letter.
  const GAPS = [
    ['Java', /\bjava\b/i], ['Spring', /\bspring\b(?= ?boot|[,/)])/i], ['C#/.NET', /\bc#|\.net\b/i], ['Python', /\bpython\b/i], ['Ruby', /\bruby\b|\brails\b/i],
    ['PHP', /\bphp\b|\blaravel\b/i], ['Rust', /\brust\b/i], ['Scala', /\bscala\b/i], ['Elixir', /\belixir\b/i], ['Azure', /\bazure\b/i],
    ['GCP', /\bgcp\b|google cloud/i], ['Angular', /\bangular\b/i], ['Vue', /\bvue(?:\.?js)?\b/i], ['MySQL', /\bmysql\b/i], ['Oracle', /\boracle\b/i],
    ['Snowflake', /\bsnowflake\b/i], ['Ansible', /\bansible\b/i], ['Jenkins', /\bjenkins\b/i],
    ['francês acima do básico', /\bfran[cç][eê]s\b|\bfrançais\b|\bfrench\b|\bbiling(?:ual|ue)\b/i],
  ];

  // The business domain says more than the tooling, which the stack sentence already covers.
  const DOMAINS = ['credit', 'payments', 'kyc', 'wealth'];

  // Each theme is a fact from data.js, picked by how often the posting touches it.
  const THEMES = [
    { id: 'credit', re: /\bcredit\b|cr[eé]dito|crédit\b|\blending\b|\bloans?\b|empr[eé]stimo|\bprêts?\b|\brisk\b|\brisco\b|\brisque\b|\bscoring\b|underwriting/gi,
      pt: 'Na Cadopay, SaaS de crédito B2B, participei da migração do motor de crédito de regras codificadas para workflows configuráveis, em que cada cliente aplica a própria política sem novo deploy; antes disso, na Traive, construí microsserviços em Go que pontuam pedidos de crédito, da ingestão via Kafka ao score final.',
      en: 'At Cadopay, a B2B credit SaaS, I helped migrate the credit engine from hard-coded rules to configurable workflows, so each client runs its own policy without a deployment; before that, at Traive, I built the Go microservices that score credit requests, from Kafka ingestion to the final risk score.',
      fr: "Chez Cadopay, un SaaS de crédit B2B, j'ai participé à la migration du moteur de crédit de règles codées en dur vers des workflows configurables, où chaque client applique sa propre politique sans déploiement; auparavant, chez Traive, j'ai conçu les microservices en Go qui évaluent les demandes de crédit, de l'ingestion par Kafka au score de risque final." },
    { id: 'payments', re: /payments?\b|pagamentos?|paiements?|\bbank(?:ing|s)?\b|banc[aá]ri[oa]s?|\bbancos?\b|bancaires?|\bpix\b|\bfintech\b|transactions?\b|transa[cç][oõ]es|\bledger\b|\binterac\b/gi,
      pt: 'Em pagamentos e bancos, reestruturei na Stefanini os fluxos de transações para cobrir recargas, celular e Pix, integrei três bancos e, na Zak, refatorei microsserviços legados de pagamento sob um padrão único.',
      en: 'In payments and banking, I reworked transaction flows at Stefanini to cover top-ups, mobile and instant payments, integrated three banks and, at Zak, refactored legacy payment microservices under a single company standard.',
      fr: "En paiements et services bancaires, j'ai refondu chez Stefanini les flux de transactions pour couvrir les recharges, le mobile et les paiements instantanés, intégré trois banques et, chez Zak, restructuré des microservices de paiement hérités selon une norme unique." },
    { id: 'kyc', re: /\bkyc\b|\baml\b|onboarding (?:de clientes|flow|platform|of customers)|customer onboarding|identity|identidade|\bidentité\b|\bfraud\w*|\bfraude\b|compliance|conformit[eé]|conformidade|biometr\w*/gi,
      pt: 'Hoje conduzo o onboarding e a esteira de KYC (validação documental, biometria, SMS e checagem de titularidade), com uma máquina de estados orientada a eventos e trilha de auditoria por trás de cada cadastro.',
      en: 'I currently own customer onboarding and run the KYC pipeline (document validation, biometrics, SMS and ownership checks), with an event-driven state machine and auditing behind every record.',
      fr: "Je suis actuellement responsable de l'intégration des clients et du pipeline KYC (validation de documents, biométrie, SMS et vérification de titularité), avec une machine à états événementielle et un audit derrière chaque dossier." },
    { id: 'integrations', re: /integra(?:tions?|[cç][oõ]es|[cç][aã]o)|intégrations?|third[- ]party|\bpartners?\b|parceiros?|partenaires?|\berps?\b|\bapis?\b|\bwebhooks?\b/gi,
      pt: 'Construí e mantenho conectores para mais de dez ERPs sobre uma camada base compartilhada, que padroniza autenticação, mapeamento de campos e tratamento de erro.',
      en: 'I built and maintain connectors for more than ten ERP systems on a shared base layer that standardizes authentication, field mapping and error handling.',
      fr: "J'ai conçu et je maintiens des connecteurs pour plus de dix ERP sur une couche de base partagée qui normalise l'authentification, la correspondance des champs et la gestion des erreurs." },
    { id: 'legacy', re: /\blegacy\b|\blegados?\b|hérités?|refactor\w*|refator\w*|\brefonte\b|moderni[sz]\w*|migra(?:tions?|te|ting|[cç][aã]o|[cç][oõ]es)|technical debt|d[ií]vida t[eé]cnica|dette technique/gi,
      pt: 'Refatorar sistemas legados é parte constante do meu trabalho: na Dock, consolidei código duplicado entre times e executei migrações críticas com downtime mínimo.',
      en: 'Refactoring legacy systems has been a constant in my work: at Dock, I consolidated duplicated code across teams and ran critical migrations with minimal downtime.',
      fr: "La refonte de systèmes hérités est une constante de mon travail : chez Dock, j'ai consolidé du code dupliqué entre équipes et mené des migrations critiques avec une interruption minimale." },
    { id: 'events', re: /event[- ]driven|orientad[ao] a eventos|événementielle?|distributed|distribu[ií]d[oa]s?|distribués?|micro-?servi[cç]\w*|messag(?:ing|erie)|mensageria|\bkafka\b|\bqueues?\b|\bscalab\w*|escal[aá]ve\w*|évolutif\w*/gi,
      pt: 'Trabalho com sistemas distribuídos e orientados a eventos em produção, com Kafka, RabbitMQ, SQS/SNS e Step Functions.',
      en: 'I work with distributed, event-driven systems in production, using Kafka, RabbitMQ, SQS/SNS and Step Functions.',
      fr: 'Je travaille avec des systèmes distribués et événementiels en production, avec Kafka, RabbitMQ, SQS/SNS et Step Functions.' },
    { id: 'operations', re: /kubernetes|terraform|observab\w*|datadog|\bdevops\b|\bsre\b|reliab\w*|confiabilidade|fiabilité|on-?call|incidents?\b|incidentes?|monitor\w*|surveillance|ci ?\/ ?cd/gi,
      pt: 'Também opero o que construo: serviços em Kubernetes com infraestrutura em Terraform, observabilidade no Datadog, pipelines de CI/CD e resposta a incidentes.',
      en: 'I also run what I build: services on Kubernetes with Terraform-managed infrastructure, Datadog observability, CI/CD pipelines and incident response.',
      fr: "J'exploite aussi ce que je construis : services sur Kubernetes, infrastructure gérée par Terraform, observabilité dans Datadog, pipelines CI/CD et réponse aux incidents." },
    { id: 'wealth', re: /wealth|investment\w*|investimentos?|placements?|patrimo\w*|retirement|aposentadoria|\bretraite\b|\btrading\b|portfolio management|asset management/gi,
      pt: 'Pela Trio, evoluí as APIs de uma plataforma de gestão patrimonial de um cliente norte-americano, usadas por instituições financeiras para lançar experiências de investimento personalizáveis.',
      en: 'Through Trio, I extended the APIs of a US client\'s wealth-management platform, which financial institutions use to launch customizable investment experiences.',
      fr: "Chez Trio, j'ai fait évoluer les API de la plateforme de gestion de patrimoine d'un client américain, que des institutions financières utilisent pour lancer des expériences de placement personnalisables." },
    { id: 'frontend', re: /front-?end|full-?stack|\breact\b|next\.?js|user interface|\bux\b/gi,
      pt: 'Quando a entrega pede, vou até a tela: desenvolvo portais de backoffice, lojista e cliente final em Next.js e React.',
      en: 'When the feature needs it, I take the work through to the screen, shipping back-office, merchant and end-customer portals in Next.js and React.',
      fr: "Quand la fonctionnalité le demande, je vais jusqu'à l'écran : je livre des portails d'administration, marchand et client final en Next.js et React." },
    { id: 'quality', re: /\btest(?:s|ing|es)?\b|\bqa\b|\btdd\b|\bbdd\b|code quality|qualidade de c[oó]digo|qualité du code|code reviews?|revues? de code/gi,
      pt: 'Comecei em QA, com automação em Appium e Selenium, e levo essa disciplina de testes para o código que escrevo e reviso.',
      en: 'I started out in QA, automating tests with Appium and Selenium, and I bring that testing discipline to the code I write and review.',
      fr: "J'ai commencé en assurance qualité, en automatisant des tests avec Appium et Selenium, et j'applique cette rigueur au code que j'écris et que je révise." },
    { id: 'ai', re: /\bllms?\b|\bai\b|\bia\b|artificial intelligence|intelig[eê]ncia artificial|intelligence artificielle|\bagents?\b(?= (?:de ia|d'ia|framework|platform))|\bmcp\b|langgraph|\brag\b/gi,
      pt: 'Em projeto próprio, construí um agente de IA que investiga incidentes de produção, com ferramentas MCP em Go, aprovação humana antes de qualquer ação e avaliação contra casos com gabarito.',
      en: 'In a project of my own, I built an AI agent that investigates production incidents, with MCP tools in Go, human approval before any action and evaluation against cases with answer keys.',
      fr: "Dans un projet personnel, j'ai construit un agent d'IA qui enquête sur les incidents de production, avec des outils MCP en Go, une approbation humaine avant toute action et une évaluation sur des cas avec corrigé." },
    { id: 'stakeholders', re: /stakeholders?|parties prenantes|\bcustomers?\b|\bclientes?\b|\bclients?\b|product managers?|cross-functional|multidisciplin\w*|requirements|requisitos|exigences/gi,
      pt: 'Trabalho direto com clientes em requisitos, especificações e resposta a incidentes, o que mantém o que construo alinhado ao que o negócio precisa.',
      en: 'I work directly with clients on requirements, specifications and incident response, which keeps what I build aligned with what the business needs.',
      fr: "Je travaille directement avec les clients sur les exigences, les spécifications et la réponse aux incidents, ce qui garde ce que je construis aligné sur les besoins de l'entreprise." },
  ];
  const DEFAULT_THEMES = ['integrations', 'legacy'];
  // The OQLF asks for one or two strengths in three or four paragraphs, not a second résumé.
  const MAX_THEMES = 2;
  const MAX_TERMS = 6;

  const TEMPLATES = {
    pt: {
      locale: 'pt-BR', and: ' e ', docTitle: 'Carta de apresentação', file: 'Carta_de_Apresentacao_PT',
      date: (d) => `Jundiaí, ${d}`,
      subject: (role) => `Assunto: candidatura à vaga de ${role}`,
      greeting: (company) => `Prezada equipe de recrutamento da ${company},`,
      opening: (company, role) => `Escrevo para me candidatar ${role ? `à vaga de ${role}` : 'à vaga aberta'} na ${company}. Sou engenheiro de software sênior, com foco em backend e mais de cinco anos de engenharia concentrados em fintech.`,
      stack: (terms) => `A vaga pede experiência com ${terms}, tecnologias com que já trabalhei.`,
      availability: 'Trabalho de forma remota ou híbrida em São Paulo e uso inglês avançado no dia a dia profissional.',
      closing: (company) => `Estou à disposição para uma entrevista e gostaria de conversar sobre como posso contribuir com a ${company}. Meu currículo segue anexo, e meus projetos estão em pedroegerland.github.io/portfolio. Agradeço a atenção.`,
      source: (place) => `Conheci a vaga via ${place}.`,
      signOff: 'Atenciosamente,',
      enclosure: 'Anexo: currículo',
    },
    en: {
      locale: 'en-CA', and: ' and ', docTitle: 'Cover Letter', file: 'Cover_Letter_EN',
      date: (d) => d,
      subject: (role) => `Re: ${role}`,
      greeting: (company) => `Dear ${company} Hiring Team,`,
      opening: (company, role) => `I am writing to apply for the ${role ? `${role} position` : 'open position'} at ${company}. I am a senior backend engineer with more than five years of software engineering experience, concentrated in fintech.`,
      stack: (terms) => `Your posting calls for ${terms}, which I have worked with.`,
      availability: 'I work remotely from Brazil (UTC-3), which overlaps with Canadian business hours, I use English professionally every day, and I am open to relocating to Canada.',
      closing: (company) => `I am available for an interview and would welcome the chance to discuss how I can contribute to ${company}. My résumé is enclosed, and my projects are at pedroegerland.github.io/portfolio. Thank you for your time and consideration.`,
      source: (place) => `I learned of the opening through ${place}.`,
      signOff: 'Sincerely,',
      enclosure: 'Enclosure: résumé',
    },
    fr: {
      locale: 'fr-CA', and: ' et ', docTitle: 'Lettre de présentation', file: 'Lettre_de_presentation_FR',
      date: (d) => `Jundiaí, le ${d}`,
      subject: (role) => `Objet : Candidature au poste de ${role}`,
      greeting: () => 'Madame, Monsieur,',
      opening: (company, role) => `Je souhaite poser ma candidature ${role ? `au poste de ${role}` : 'au poste ouvert'} chez ${company}. Je suis développeur logiciel senior, spécialisé en backend, avec plus de cinq ans d'expérience en développement, principalement en fintech.`,
      stack: (terms) => `Votre offre mentionne ${terms}, des technologies avec lesquelles j'ai déjà travaillé.`,
      availability: "Je travaille à distance depuis le Brésil (UTC-3), ce qui chevauche les heures d'affaires du Canada, j'utilise l'anglais au quotidien dans un cadre professionnel et je suis ouvert à une relocalisation au Canada.",
      closing: (company) => `Je suis disponible pour une entrevue et serais heureux de vous rencontrer pour discuter de ma contribution possible chez ${company}. Vous trouverez mon CV ci-joint et mes projets à l'adresse pedroegerland.github.io/portfolio. Je vous remercie de l'attention portée à ma candidature.`,
      source: (place) => `J'ai pris connaissance de votre offre via ${place}.`,
      enclosure: 'Pièce jointe : Curriculum vitæ',
      signOff: "Veuillez agréer, Madame, Monsieur, l'expression de mes salutations distinguées.",
    },
  };

  const COMPANY_LABEL = /^\s*(?:nome da empresa|empresa|company(?: name)?|entreprise|employer|employeur)\s*[:–-]\s*(.+)$/im;
  const ROLE_LABEL = /^\s*(?:vaga|cargo|t[ií]tulo da vaga|role|position|job title|title|poste|titre(?: du poste)?)\s*[:–-]\s*(.+)$/im;
  const ROLE_WORDS = /\b(?:engineer|developer|programmer|architect|tech lead|engenheir[oa]|desenvolvedora?|programadora?|arquitet[oa]|développeu(?:r|se)|ingénieure?|architecte)\b/i;
  const ROLE_AT_COMPANY = /^(.+?)\s+(?:at|@|na|no|chez)\s+(.+)$/i;

  // Reads the pasted block: labelled lines win, then "Role at Company", then the first short line as the company.
  function parsePosting(text) {
    const lines = text.split('\n').map((line) => line.trim()).filter(Boolean);
    const first = lines[0] || '';
    const labelledCompany = text.match(COMPANY_LABEL)?.[1].trim();
    const labelledRole = text.match(ROLE_LABEL)?.[1].trim();
    const joined = first.length <= 120 ? first.match(ROLE_AT_COMPANY) : null;
    const pair = joined && ROLE_WORDS.test(joined[1]) ? { role: joined[1].trim(), company: joined[2].trim() } : null;
    const firstAsCompany = first.length <= 60 && !ROLE_WORDS.test(first) && !ROLE_LABEL.test(first) ? first : '';
    const roleLine = lines.slice(0, 6).find((line) => line.length <= 90 && ROLE_WORDS.test(line) && !/[.!?]$/.test(line));
    return {
      company: labelledCompany || pair?.company || firstAsCompany,
      role: labelledRole || pair?.role || roleLine || '',
    };
  }

  function analyze(text) {
    const labels = (entries) => entries.filter(([, re]) => re.test(text)).map(([label]) => label);
    const ranked = THEMES
      .map((theme) => ({ id: theme.id, hits: (text.match(theme.re) || []).length * (DOMAINS.includes(theme.id) ? 2 : 1) }))
      .filter((theme) => theme.hits > 0)
      .sort((a, b) => b.hits - a.hits)
      .map((theme) => theme.id);
    return {
      terms: labels(TERMS),
      gaps: labels(GAPS),
      themes: [...new Set([...ranked, ...DEFAULT_THEMES])].slice(0, MAX_THEMES),
    };
  }

  function write(lang, { company, role, source, terms, themes }, date = new Date()) {
    const T = TEMPLATES[lang];
    const top = terms.slice(0, MAX_TERMS);
    const enumerated = top.length > 1 ? top.slice(0, -1).join(', ') + T.and + top[top.length - 1] : top[0];
    const evidence = themes.map((id) => THEMES.find((theme) => theme.id === id)[lang]);
    const day = new Intl.DateTimeFormat(T.locale, { dateStyle: 'long' }).format(date);
    return [
      T.date(day),
      lang === 'pt' ? null : company,
      role ? T.subject(role) : null,
      T.greeting(company),
      [T.opening(company, role), source ? T.source(source) : null, top.length ? T.stack(enumerated) : null].filter(Boolean).join(' '),
      evidence.join(' '),
      T.availability,
      T.closing(company),
      T.signOff,
      window.PORTFOLIO.profile.name,
      T.enclosure,
    ].filter(Boolean).join('\n\n');
  }

  function filename(lang, company, withResume = false) {
    const slug = company.normalize('NFD').replace(/[^\w\s-]/g, '').trim().replace(/[\s-]+/g, '_');
    return `Pedro_Egerland_${TEMPLATES[lang].file}${withResume ? '_CV' : ''}${slug ? `_${slug}` : ''}.pdf`;
  }

  window.PortfolioLetter = { TERMS, THEMES, TEMPLATES, parsePosting, analyze, write, filename };
})();
