import type { ContactMessageData, PortfolioData } from './types';

/**
 * Bilingual initial data curated from Santiago Ventura López Ralac's 2026 CV.
 * Personal phone numbers and raw PDF files are excluded from this public repository.
 */
export const SEED_PORTFOLIO_DATA: PortfolioData = {
  source: 'seed',
  profile: {
    profileKey: 'primary',
    fullName: 'Santiago Ventura López Ralac',
    headlineEs: 'Ingeniero de Datos · Backend & Cloud',
    headlineEn: 'Data Engineer · Backend & Cloud',
    subheadlineEs:
      'Ayudo a organizaciones y equipos técnicos a diseñar plataformas de datos, arquitectura cloud en AWS y soluciones con IA confiables en producción.',
    subheadlineEn:
      'I help organizations and engineering teams design reliable data platforms, AWS cloud architecture, and production-ready AI solutions.',
    bioEs:
      'Ingeniero en Sistemas con Maestría en Seguridad Informática (Cum Laude), cursando Especialización en Data Science y Maestría en Management IT. Especializado en Python, FastAPI, Flutter, PostgreSQL y Apache Kafka (Amazon MSK), enfocado en automatización de pipelines, calidad y trazabilidad de datos e integración de agentes de IA para validación y transformación de información.',
    bioEn:
      'Systems Engineer holding an M.Sc. in Information Security (Cum Laude), currently pursuing a Specialization in Data Science and an M.Sc. in IT Management. Specialized in Python, FastAPI, Flutter, PostgreSQL, and Apache Kafka (Amazon MSK), focused on automated pipelines, data quality and lineage, and AI agents for data validation and transformation.',
    locationEs: 'Guatemala',
    locationEn: 'Guatemala',
    email: 'slopez@lopezsanty.com',
    githubUrl: 'https://github.com/lopezsanty12',
    linkedinUrl: 'https://www.linkedin.com/in/lopezsanty12/',
    domain: 'lopezsanty.com',
    availabilityEs: 'Disponible para consultoría, arquitectura cloud y liderazgo técnico',
    availabilityEn: 'Available for consulting, cloud architecture & technical leadership',
    currentRoleEs: 'Technical Leader · PNUD / MIDES',
    currentRoleEn: 'Technical Leader · UNDP / MIDES',
    cvStoragePath: '',
    cvFileName: 'CV-Santiago-Lopez-2026.pdf',
    avatarStoragePath: '/assets/profile.png',
  },
  services: [
    {
      slug: 'data-platforms-streaming',
      sortOrder: 1,
      iconKey: 'database',
      titleEs: 'Plataformas de Datos y Streaming',
      titleEn: 'Data Platforms & Streaming',
      descriptionEs:
        'Arquitectura e ingesta de datos a escala con pipelines resilientes, modelado relacional y gobierno para garantizar trazabilidad y calidad extremo a extremo.',
      descriptionEn:
        'Scalable data architecture and ingestion pipelines with resilient streaming, relational modeling, and governance for end-to-end lineage and quality.',
      highlightsEs: [
        'Apache Kafka / Amazon MSK (aiokafka) y colas con Redis',
        'ETL/ELT, modelado en PostgreSQL y trazabilidad con OpenMetadata',
        'Seguridad, calidad de datos y automatización de validaciones',
      ],
      highlightsEn: [
        'Apache Kafka / Amazon MSK (aiokafka) & Redis queues',
        'ETL/ELT, PostgreSQL modeling & OpenMetadata lineage',
        'Data security, quality controls & automated validation',
      ],
      published: true,
    },
    {
      slug: 'backend-mobile-ai',
      sortOrder: 2,
      iconKey: 'cpu',
      titleEs: 'Backend, Móvil Offline y Agentes de IA',
      titleEn: 'Backend, Offline Mobile & AI Agents',
      descriptionEs:
        'Construcción de APIs asíncronas de alto rendimiento, aplicaciones móviles preparadas para operación en campo sin conectividad e integración de agentes de IA con tool calling.',
      descriptionEn:
        'High-performance asynchronous APIs, offline-first field mobile applications, and production AI agents powered by structured tool calling.',
      highlightsEs: [
        'APIs y microservicios con Python, FastAPI, Django y .NET',
        'Apps móviles en Flutter con sincronización offline y OCR de DPI',
        'Agentes de IA (Gemini tool calling) para operaciones y validación',
      ],
      highlightsEn: [
        'APIs & microservices with Python, FastAPI, Django & .NET',
        'Flutter mobile apps with offline sync & ID document OCR',
        'AI agents (Gemini tool calling) for workflow automation',
      ],
      published: true,
    },
    {
      slug: 'cloud-devops-production',
      sortOrder: 3,
      iconKey: 'cloud',
      titleEs: 'Infraestructura Cloud y DevOps',
      titleEn: 'Cloud Infrastructure & DevOps',
      descriptionEs:
        'Despliegue, automatización y operación de cargas contenedorizadas con entornos aislados, gestión segura de secretos y pipelines CI/CD reproducibles.',
      descriptionEn:
        'Deployment, automation, and operation of containerized workloads with isolated environments, secrets management, and reproducible CI/CD pipelines.',
      highlightsEs: [
        'AWS (ECS/Fargate, ECR, MSK, CloudWatch, Secrets Manager, Amplify)',
        'GCP, Azure (ACR), Terraform, CloudFormation y Ansible',
        'GitLab CI/CD, Jenkins y automatización de despliegues',
      ],
      highlightsEn: [
        'AWS (ECS/Fargate, ECR, MSK, CloudWatch, Secrets Manager, Amplify)',
        'GCP, Azure (ACR), Terraform, CloudFormation & Ansible',
        'GitLab CI/CD, Jenkins & deployment automation',
      ],
      published: true,
    },
    {
      slug: 'dba-observability-qa',
      sortOrder: 4,
      iconKey: 'activity',
      titleEs: 'Bases de Datos, Observabilidad y QA',
      titleEn: 'Database Ops, Observability & QA',
      descriptionEs:
        'Administración integral de motores empresariales, monitoreo proactivo con métricas y alertas, respaldo automatizado y pruebas E2E antes de cada despliegue.',
      descriptionEn:
        'Full-lifecycle enterprise database administration, proactive monitoring and alerting, automated backups, and end-to-end regression testing prior to release.',
      highlightsEs: [
        'DBA en PostgreSQL, MySQL, SQL Server y Oracle',
        'Dashboards y alertas con Prometheus y Grafana en Docker',
        'Automatización QA con Selenium, Cypress y validación API en Postman',
      ],
      highlightsEn: [
        'DBA across PostgreSQL, MySQL, SQL Server & Oracle',
        'Prometheus & Grafana dashboards and alerting on Docker',
        'QA automation with Selenium, Cypress & Postman API suites',
      ],
      published: true,
    },
  ],
  projects: [
    {
      slug: 'cajaclara-ai-agent-saas',
      sortOrder: 1,
      category: 'DATA_AI',
      year: '2026',
      titleEs: 'CajaClara — Agente de IA SaaS',
      titleEn: 'CajaClara — SaaS AI Agent',
      summaryEs:
        'API SaaS sobre Google Cloud para control de caja y cuentas por cobrar que automatiza registros y consultas operativas mediante lenguaje natural y tool calling.',
      summaryEn:
        'Google Cloud SaaS API for cashflow and accounts-receivable control, automating entries and operational queries through natural language and tool calling.',
      challengeEs:
        'Los equipos pequeños y comercios pierden horas registrando manualmente movimientos de caja, facturas por cobrar y conciliaciones en hojas de cálculo propensas a error.',
      challengeEn:
        'Small teams and merchants spend hours manually logging cash entries, receivables, and reconciliations inside error-prone spreadsheets.',
      architectureEs:
        'Backend modular en Python y FastAPI desplegado sobre Google Cloud, con persistencia estructurada para libros de caja y un agente de IA basado en Gemini tool calling que traduce instrucciones en lenguaje natural a operaciones transaccionales validadas.',
      architectureEn:
        'Modular Python and FastAPI backend running on Google Cloud with structured ledger persistence and a Gemini tool-calling agent that translates natural-language requests into validated transactional operations.',
      impactEs:
        'Reduce la fricción operativa permitiendo registrar movimientos, consultar saldos pendientes y generar resúmenes de cobranza desde flujos conversacionales auditables.',
      impactEn:
        'Cuts operational friction by letting teams record transactions, check pending balances, and generate receivables summaries through auditable conversational flows.',
      tags: ['Python', 'FastAPI', 'Gemini Tool Calling', 'GCP', 'AI Agents'],
      coverImagePath: '/assets/project-cajaclara.jpg',
      repoUrl: '',
      liveUrl: '',
      featured: true,
      published: true,
    },
    {
      slug: 'personal-finance-ecosystem',
      sortOrder: 2,
      category: 'FULLSTACK',
      year: '2026',
      titleEs: 'Ecosistema de Finanzas Personales',
      titleEn: 'Personal Finance Ecosystem',
      summaryEs:
        'Plataforma integral con Flutter, FastAPI, PostgreSQL y dashboards analíticos interactivos para migración histórica y análisis automatizado de gastos.',
      summaryEn:
        'End-to-end platform combining Flutter, FastAPI, PostgreSQL, and interactive analytics dashboards for historical data migration and automated expense tracking.',
      challengeEs:
        'Consolidar años de registros financieros dispersos en distintos formatos sin perder consistencia histórica ni sacrificar velocidad de captura desde el teléfono.',
      challengeEn:
        'Consolidating years of fragmented financial records across inconsistent formats without losing historical accuracy or mobile capture speed.',
      architectureEs:
        'Cliente móvil multiplataforma en Flutter conectado a una API REST asíncrona en FastAPI y esquema normalizado en PostgreSQL con rutinas ETL de migración histórica, categorización automática y vistas analíticas de series temporales.',
      architectureEn:
        'Cross-platform Flutter client backed by an asynchronous FastAPI service and normalized PostgreSQL schema featuring ETL routines for historical migration, automated categorization, and time-series analytics.',
      impactEs:
        'Visibilidad centralizada de flujos de efectivo, categorías de gasto y tendencias históricas con una arquitectura reutilizable y fácil de extender.',
      impactEn:
        'Centralized visibility into cashflow, spending categories, and multi-year trends built on a clean, extensible architecture.',
      tags: ['Flutter', 'FastAPI', 'PostgreSQL', 'ETL', 'Analytics'],
      coverImagePath: '/assets/project-finanzas.jpg',
      repoUrl: '',
      liveUrl: '',
      featured: true,
      published: true,
    },
    {
      slug: 'lopezsanty-cloud-platform',
      sortOrder: 3,
      category: 'CLOUD_DEVOPS',
      year: '2026',
      titleEs: 'lopezsanty.com — Plataforma Cloud & CMS',
      titleEn: 'lopezsanty.com — Cloud Platform & CMS',
      summaryEs:
        'Arquitectura web bilingüe sobre Next.js y AWS Amplify Gen 2 con seguridad perimetral en Cloudflare (WAF, DNS y protección DDoS) y gestión dinámica de contenidos.',
      summaryEn:
        'Bilingual web platform built on Next.js and AWS Amplify Gen 2 behind Cloudflare edge security (WAF, DNS & DDoS protection) with dynamic content management.',
      challengeEs:
        'Evolucionar de una página estática hacia un portafolio profesional administrable, rápido y seguro que refleje servicios, casos de estudio y recepción de consultas en español e inglés.',
      challengeEn:
        'Evolving from a static landing page into a fast, secure, and maintainable portfolio showcasing services, case studies, and inquiries in Spanish and English.',
      architectureEs:
        'Frontend en Next.js con renderizado híbrido SSR/ISR y protección perimetral en Cloudflare, respaldado por AWS Amplify Gen 2 con autenticación en Cognito, API GraphQL en AppSync sobre DynamoDB y almacenamiento en Amazon S3.',
      architectureEn:
        'Next.js frontend with hybrid SSR/ISR behind Cloudflare edge security, backed by AWS Amplify Gen 2 with Cognito authentication, AppSync GraphQL over DynamoDB, and Amazon S3 storage.',
      impactEs:
        'Administración ágil de proyectos, servicios y trayectoria en dos idiomas con despliegue continuo y bajo costo operativo en AWS.',
      impactEn:
        'Streamlined bilingual management of projects, services, and experience with continuous deployment and low operational cost on AWS.',
      tags: ['Next.js', 'AWS Amplify', 'Cognito', 'DynamoDB', 'Cloudflare WAF'],
      coverImagePath: '/assets/project-web-infra.jpg',
      repoUrl: 'https://github.com/lopezsanty12/lopezsanty.github.io',
      liveUrl: 'https://lopezsanty.com',
      featured: true,
      published: true,
    },
    {
      slug: 'db-observability-automation',
      sortOrder: 4,
      category: 'CLOUD_DEVOPS',
      year: '2024 – 2026',
      titleEs: 'Observabilidad y Automatización Multi-Motor DB',
      titleEn: 'Multi-Engine DB Observability & Automation',
      summaryEs:
        'Plataforma de monitoreo, alertas y respaldos automatizados en Docker para entornos críticos de PostgreSQL, MySQL, SQL Server y Oracle.',
      summaryEn:
        'Dockerized monitoring, alerting, and automated backup platform covering mission-critical PostgreSQL, MySQL, SQL Server, and Oracle databases.',
      challengeEs:
        'Detectar saturación de conexiones, latencia de consultas y fallos de almacenamiento antes de que impactaran la continuidad operativa de servicios públicos críticos.',
      challengeEn:
        'Detecting connection saturation, query latency, and storage degradation before impacting the availability of critical public-sector services.',
      architectureEs:
        'Stack contenedorizado con Prometheus, Grafana y exportadores específicos por motor, complementado con scripts Bash y tareas CRON para verificación, compresión y rotación segura de respaldos.',
      architectureEn:
        'Containerized Prometheus and Grafana telemetry stack with engine-specific exporters, paired with Bash scripts and CRON jobs for verified, rotated backup pipelines.',
      impactEs:
        'Visibilidad centralizada en tiempo real, reducción de tiempos de diagnóstico de incidentes y mayor confiabilidad en la recuperación ante fallos.',
      impactEn:
        'Centralized real-time visibility, faster incident triage, and stronger recovery reliability across heterogeneous database engines.',
      tags: ['Prometheus', 'Grafana', 'Docker', 'PostgreSQL', 'Oracle'],
      coverImagePath: '/assets/project-db-observability.jpg',
      repoUrl: '',
      liveUrl: '',
      featured: false,
      published: true,
    },
  ],
  experiences: [
    {
      sortOrder: 1,
      roleEs: 'Technical Leader | Proyecto Registro Social de Hogares (RSH)',
      roleEn: 'Technical Leader | Social Household Registry Project (RSH)',
      organization: 'PNUD en Guatemala (en colaboración con MIDES)',
      location: 'Ciudad de Guatemala',
      periodEs: 'Feb. 2026 – Actual',
      periodEn: 'Feb 2026 – Present',
      bulletsEs: [
        'Arquitectura Backend y Streaming: Liderazgo en el diseño y construcción de APIs y servicios asíncronos con Python, FastAPI, PostgreSQL, Amazon MSK (Kafka / aiokafka) y colas con Redis para ingesta y procesamiento de datos a escala nacional.',
        'Infraestructura Cloud y Ambientes: Despliegue y monitoreo de microservicios contenedorizados en AWS (ECS/Fargate, ECR, CloudWatch Logs y Secrets Manager), administrando configuraciones jerárquicas para ambientes dev, capa y prod.',
        'Desarrollo Móvil Offline: Coordinación y construcción de la aplicación móvil en Flutter para captura de datos en campo con soporte offline e integración de escaneo OCR de documentos (DPI).',
        'Calidad de Datos: Exploración inicial de OpenMetadata (PoC en Docker) y prácticas de gobierno y calidad de datos para trazabilidad de la información.',
      ],
      bulletsEn: [
        'Backend & Streaming Architecture: Leading design and delivery of asynchronous APIs and services using Python, FastAPI, PostgreSQL, Amazon MSK (Kafka / aiokafka), and Redis queues for nationwide data ingestion and processing.',
        'Cloud Infrastructure & Environments: Deploying and monitoring containerized microservices on AWS (ECS/Fargate, ECR, CloudWatch Logs, Secrets Manager) with hierarchical configs across dev, staging (capa), and prod environments.',
        'Offline Mobile Engineering: Coordinating and building the Flutter field-capture application featuring offline-first persistence and OCR scanning for national ID documents (DPI).',
        'Data Quality & Governance: Leading an OpenMetadata proof-of-concept (Docker) alongside data governance and quality practices for end-to-end lineage.',
      ],
      current: true,
      published: true,
    },
    {
      sortOrder: 2,
      roleEs: 'Administrador de Base de Datos (DBA)',
      roleEn: 'Database Administrator (DBA)',
      organization: 'Ministerio de Salud Pública y Asistencia Social (MSPAS)',
      location: 'Ciudad de Guatemala',
      periodEs: 'Oct. 2023 – Ene. 2026',
      periodEn: 'Oct 2023 – Jan 2026',
      bulletsEs: [
        'Administración integral de esquemas y rendimiento en PostgreSQL, MySQL, SQL Server y Oracle.',
        'Implementación de monitoreo y alertas proactivas con Prometheus y Grafana desplegados en Docker.',
        'Automatización de copias de seguridad, mantenimiento preventivo y tareas críticas con scripts en Bash y CRON.',
      ],
      bulletsEn: [
        'Full-lifecycle schema and performance administration across PostgreSQL, MySQL, SQL Server, and Oracle.',
        'Implemented proactive monitoring and alerting stacks with Prometheus and Grafana on Docker.',
        'Automated backups, preventive maintenance, and critical operational routines using Bash and CRON.',
      ],
      current: false,
      published: true,
    },
    {
      sortOrder: 3,
      roleEs: 'Analista de Aseguramiento de Calidad (QA)',
      roleEn: 'Quality Assurance (QA) Analyst',
      organization: 'Ministerio de Salud Pública y Asistencia Social (MSPAS)',
      location: 'Guatemala',
      periodEs: 'Jul. 2023 – Sep. 2023',
      periodEn: 'Jul 2023 – Sep 2023',
      bulletsEs: [
        'Implementación de pruebas automatizadas de regresión de interfaz con Selenium y Cypress.',
        'Validación y monitoreo de APIs en Postman, previniendo errores críticos antes de despliegues a producción.',
      ],
      bulletsEn: [
        'Implemented automated UI regression test suites using Selenium and Cypress.',
        'Built API validation and monitoring collections in Postman, catching critical defects before production releases.',
      ],
      current: false,
      published: true,
    },
    {
      sortOrder: 4,
      roleEs: 'Analista de Software .NET / Full-Stack',
      roleEn: '.NET / Full-Stack Software Analyst',
      organization: 'Xelapan',
      location: 'Quetzaltenango',
      periodEs: 'May. 2022 – Jun. 2023',
      periodEn: 'May 2022 – Jun 2023',
      bulletsEs: [
        'Desarrollo y mantenimiento de aplicaciones .NET, soluciones web con PHP, ReactJS y backend en Django bajo metodología SCRUM.',
        'Administración de bases de datos SQL Server y MySQL, y configuración de servidores Linux en AWS, Azure y DigitalOcean.',
      ],
      bulletsEn: [
        'Developed and maintained .NET applications, PHP/ReactJS web solutions, and Django backends under SCRUM.',
        'Administered SQL Server and MySQL databases and configured Linux servers on AWS, Azure, and DigitalOcean.',
      ],
      current: false,
      published: true,
    },
  ],
  education: [
    {
      sortOrder: 1,
      degreeEs: 'Maestría en Management IT',
      degreeEn: 'M.Sc. in IT Management',
      institution: 'Enfoque en finanzas y gestión de TI',
      yearEs: 'En curso',
      yearEn: 'In progress',
      distinctionEs: '',
      distinctionEn: '',
      published: true,
    },
    {
      sortOrder: 2,
      degreeEs: 'Especialización en Data Science',
      degreeEn: 'Specialization in Data Science',
      institution: 'Universidad Rafael Landívar (URL)',
      yearEs: '2026',
      yearEn: '2026',
      distinctionEs: '',
      distinctionEn: '',
      published: true,
    },
    {
      sortOrder: 3,
      degreeEs: 'Maestría en Seguridad Informática',
      degreeEn: 'M.Sc. in Information Security',
      institution: 'Universidad Mariano Gálvez de Guatemala',
      yearEs: '2022',
      yearEn: '2022',
      distinctionEs: 'Distinción Cum Laude',
      distinctionEn: 'Cum Laude Distinction',
      published: true,
    },
    {
      sortOrder: 4,
      degreeEs: 'Ingeniería en Sistemas y Ciencias de la Computación',
      degreeEn: 'B.Sc. in Systems Engineering & Computer Science',
      institution: 'Universidad Mariano Gálvez de Guatemala',
      yearEs: '2020',
      yearEn: '2020',
      distinctionEs: '',
      distinctionEn: '',
      published: true,
    },
  ],
  skillCategories: [
    {
      sortOrder: 1,
      nameEs: 'Datos y Streaming',
      nameEn: 'Data & Streaming',
      skills: [
        'PostgreSQL',
        'SQL',
        'MySQL',
        'SQL Server',
        'Oracle',
        'Apache Kafka',
        'Amazon MSK (aiokafka)',
        'Redis',
        'ETL / ELT',
        'Modelado de datos',
        'OpenMetadata',
      ],
      published: true,
    },
    {
      sortOrder: 2,
      nameEs: 'Backend, Móvil e IA',
      nameEn: 'Backend, Mobile & AI',
      skills: [
        'Python',
        'FastAPI',
        'Flutter (offline, OCR)',
        'Django',
        'Agentes de IA (Gemini tool calling)',
        '.NET',
        'PHP',
        'React / Next.js',
      ],
      published: true,
    },
    {
      sortOrder: 3,
      nameEs: 'Cloud y DevOps',
      nameEn: 'Cloud & DevOps',
      skills: [
        'AWS ECS / Fargate',
        'ECR & MSK',
        'Secrets Manager',
        'CloudWatch',
        'IAM · S3 · EC2 · Route53',
        'CloudFormation',
        'AWS Amplify Gen 2',
        'GCP',
        'Azure (ACR)',
        'Docker',
        'GitLab CI/CD',
        'Terraform',
        'Ansible',
        'Jenkins',
        'Prometheus & Grafana',
        'Linux / Bash',
      ],
      published: true,
    },
    {
      sortOrder: 4,
      nameEs: 'QA y Herramientas',
      nameEn: 'QA & Tooling',
      skills: ['Postman', 'Insomnia', 'DBeaver', 'Selenium', 'Cypress', 'CRON', 'SCRUM'],
      published: true,
    },
  ],
};

export const PREVIEW_SAMPLE_MESSAGES: ContactMessageData[] = [
  {
    id: 'preview-msg-1',
    name: 'Equipo de Arquitectura',
    email: 'arquitectura@ejemplo.com',
    organization: 'Ejemplo Corp',
    serviceInterest: 'Plataformas de Datos y Streaming',
    message:
      'Hola Santiago, nos gustaría conversar sobre el diseño de una plataforma de datos sobre AWS y PostgreSQL.',
    locale: 'es',
    status: 'NEW',
    adminNotes: '',
    createdAt: new Date().toISOString(),
  },
];
