-- ============================================================================
-- lopezsanty.com — AWS Amplify Gen 3 (PostgreSQL 17 + RLS + Better Auth)
-- Initial schema, row-level security policies, explicit grants, and 2026 seed.
-- Public repository hygiene: NO phone numbers and NO raw CV PDF bytes.
-- ============================================================================

-- PostgreSQL 17 includes gen_random_uuid() natively (no pgcrypto extension needed).

-- ----------------------------------------------------------------------------
-- 1. Tables
-- ----------------------------------------------------------------------------

create table public.site_profile (
  id uuid primary key default gen_random_uuid(),
  profile_key text not null unique default 'primary',
  full_name text not null,
  headline_es text not null,
  headline_en text not null,
  subheadline_es text not null,
  subheadline_en text not null,
  bio_es text not null,
  bio_en text not null,
  location_es text not null default 'Guatemala',
  location_en text not null default 'Guatemala',
  email text not null,
  github_url text not null default '',
  linkedin_url text not null default '',
  domain text not null default 'lopezsanty.com',
  availability_es text not null default '',
  availability_en text not null default '',
  current_role_es text not null default '',
  current_role_en text not null default '',
  cv_storage_path text not null default '',
  cv_file_name text not null default 'CV-Santiago-Lopez-2026.pdf',
  avatar_storage_path text not null default '/assets/profile.png',
  updated_at timestamptz not null default now()
);

create table public.service_items (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  sort_order integer not null default 1,
  icon_key text not null default 'layers',
  title_es text not null,
  title_en text not null,
  description_es text not null,
  description_en text not null,
  highlights_es text[] not null default '{}',
  highlights_en text[] not null default '{}',
  published boolean not null default true,
  updated_at timestamptz not null default now()
);

create index service_items_sort_idx on public.service_items (published, sort_order);

create table public.project_items (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  sort_order integer not null default 1,
  category text not null default 'FULLSTACK'
    check (category in ('DATA_AI', 'CLOUD_DEVOPS', 'FULLSTACK')),
  year text not null default '2026',
  title_es text not null,
  title_en text not null,
  summary_es text not null,
  summary_en text not null,
  challenge_es text not null default '',
  challenge_en text not null default '',
  architecture_es text not null default '',
  architecture_en text not null default '',
  impact_es text not null default '',
  impact_en text not null default '',
  tags text[] not null default '{}',
  cover_image_path text not null default '/assets/project-web-infra.jpg',
  repo_url text not null default '',
  live_url text not null default '',
  featured boolean not null default false,
  published boolean not null default true,
  updated_at timestamptz not null default now()
);

create index project_items_sort_idx on public.project_items (published, sort_order);

create table public.experience_items (
  id uuid primary key default gen_random_uuid(),
  sort_order integer not null default 1,
  role_es text not null,
  role_en text not null,
  organization text not null,
  location text not null default 'Guatemala',
  period_es text not null,
  period_en text not null,
  bullets_es text[] not null default '{}',
  bullets_en text[] not null default '{}',
  is_current boolean not null default false,
  published boolean not null default true,
  updated_at timestamptz not null default now()
);

create index experience_items_sort_idx on public.experience_items (published, sort_order);

create table public.education_items (
  id uuid primary key default gen_random_uuid(),
  sort_order integer not null default 1,
  degree_es text not null,
  degree_en text not null,
  institution text not null,
  year_es text not null,
  year_en text not null,
  distinction_es text not null default '',
  distinction_en text not null default '',
  published boolean not null default true,
  updated_at timestamptz not null default now()
);

create index education_items_sort_idx on public.education_items (published, sort_order);

create table public.skill_categories (
  id uuid primary key default gen_random_uuid(),
  sort_order integer not null default 1,
  name_es text not null,
  name_en text not null,
  skills text[] not null default '{}',
  published boolean not null default true,
  updated_at timestamptz not null default now()
);

create index skill_categories_sort_idx on public.skill_categories (published, sort_order);

create table public.contact_messages (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  email text not null,
  organization text not null default '',
  service_interest text not null default '',
  message text not null,
  locale text not null default 'es',
  status text not null default 'NEW'
    check (status in ('NEW', 'READ', 'REPLIED', 'ARCHIVED')),
  admin_notes text not null default '',
  created_at timestamptz not null default now()
);

create index contact_messages_created_idx on public.contact_messages (created_at desc);

-- ----------------------------------------------------------------------------
-- 2. Row-Level Security (RLS)
-- Note: Public sign-up is disabled in amplify.jsonc ("disableSignUp": true),
-- so only admin accounts created in the Amplify Console authenticate.
-- ----------------------------------------------------------------------------

alter table public.site_profile enable row level security;
alter table public.service_items enable row level security;
alter table public.project_items enable row level security;
alter table public.experience_items enable row level security;
alter table public.education_items enable row level security;
alter table public.skill_categories enable row level security;
alter table public.contact_messages enable row level security;

-- site_profile
create policy "site_profile_anon_read"
  on public.site_profile for select to anon using (true);
create policy "site_profile_auth_all"
  on public.site_profile for all to authenticated
  using ((select auth.uid()) is not null)
  with check ((select auth.uid()) is not null);

-- service_items
create policy "service_items_anon_read"
  on public.service_items for select to anon using (published = true);
create policy "service_items_auth_all"
  on public.service_items for all to authenticated
  using ((select auth.uid()) is not null)
  with check ((select auth.uid()) is not null);

-- project_items
create policy "project_items_anon_read"
  on public.project_items for select to anon using (published = true);
create policy "project_items_auth_all"
  on public.project_items for all to authenticated
  using ((select auth.uid()) is not null)
  with check ((select auth.uid()) is not null);

-- experience_items
create policy "experience_items_anon_read"
  on public.experience_items for select to anon using (published = true);
create policy "experience_items_auth_all"
  on public.experience_items for all to authenticated
  using ((select auth.uid()) is not null)
  with check ((select auth.uid()) is not null);

-- education_items
create policy "education_items_anon_read"
  on public.education_items for select to anon using (published = true);
create policy "education_items_auth_all"
  on public.education_items for all to authenticated
  using ((select auth.uid()) is not null)
  with check ((select auth.uid()) is not null);

-- skill_categories
create policy "skill_categories_anon_read"
  on public.skill_categories for select to anon using (published = true);
create policy "skill_categories_auth_all"
  on public.skill_categories for all to authenticated
  using ((select auth.uid()) is not null)
  with check ((select auth.uid()) is not null);

-- contact_messages (anon can INSERT only; never SELECT/UPDATE/DELETE)
create policy "contact_messages_anon_insert"
  on public.contact_messages for insert to anon with check (true);
create policy "contact_messages_auth_all"
  on public.contact_messages for all to authenticated
  using ((select auth.uid()) is not null)
  with check ((select auth.uid()) is not null);

-- ----------------------------------------------------------------------------
-- 3. Explicit Grants
-- ----------------------------------------------------------------------------

grant select on
  public.site_profile,
  public.service_items,
  public.project_items,
  public.experience_items,
  public.education_items,
  public.skill_categories
to anon;

grant insert on public.contact_messages to anon;

grant select, insert, update, delete on
  public.site_profile,
  public.service_items,
  public.project_items,
  public.experience_items,
  public.education_items,
  public.skill_categories,
  public.contact_messages
to authenticated;

-- ----------------------------------------------------------------------------
-- 4. Initial 2026 Seed Data (Idempotent)
-- ----------------------------------------------------------------------------

insert into public.site_profile (
  profile_key,
  full_name,
  headline_es,
  headline_en,
  subheadline_es,
  subheadline_en,
  bio_es,
  bio_en,
  location_es,
  location_en,
  email,
  github_url,
  linkedin_url,
  domain,
  availability_es,
  availability_en,
  current_role_es,
  current_role_en,
  cv_storage_path,
  cv_file_name,
  avatar_storage_path
)
values (
  'primary',
  'Santiago López',
  'Arquitecto de Datos & Cloud · Backend Engineer',
  'Data & Cloud Architect · Backend Engineer',
  'Ayudo a organizaciones y equipos técnicos a diseñar plataformas de datos, arquitectura cloud en AWS y soluciones con IA confiables en producción.',
  'I help organizations and engineering teams design reliable data platforms, AWS cloud architecture, and production-ready AI solutions.',
  'Soy Santiago Ventura López Ralac, Ingeniero en Sistemas con Maestría en Seguridad Informática (Cum Laude), cursando Especialización en Data Science y Maestría en Management IT. Especializado en Python, FastAPI, Flutter, PostgreSQL y Apache Kafka (Amazon MSK), enfocado en automatización de pipelines, calidad y trazabilidad de datos e integración de agentes de IA para validación y transformación de información.',
  'I am Santiago Ventura López Ralac, a Systems Engineer holding an M.Sc. in Information Security (Cum Laude), currently pursuing a Specialization in Data Science and an M.Sc. in IT Management. Specialized in Python, FastAPI, Flutter, PostgreSQL, and Apache Kafka (Amazon MSK), focused on automated pipelines, data quality and lineage, and AI agents for data validation and transformation.',
  'Guatemala',
  'Guatemala',
  'slopez@lopezsanty.com',
  'https://github.com/lopezsanty12',
  'https://www.linkedin.com/in/lopezsanty12/',
  'lopezsanty.com',
  'Disponible para consultoría, arquitectura cloud y liderazgo técnico',
  'Available for consulting, cloud architecture & technical leadership',
  'Technical Leader · PNUD / MIDES',
  'Technical Leader · UNDP / MIDES',
  '',
  'CV-Santiago-Lopez-2026.pdf',
  '/assets/profile.png'
)
on conflict (profile_key) do nothing;

insert into public.service_items (
  slug, sort_order, icon_key, title_es, title_en, description_es, description_en, highlights_es, highlights_en, published
)
values
  (
    'data-platforms-streaming', 1, 'database',
    'Plataformas de Datos y Streaming',
    'Data Platforms & Streaming',
    'Arquitectura e ingesta de datos a escala con pipelines resilientes, modelado relacional y gobierno para garantizar trazabilidad y calidad extremo a extremo.',
    'Scalable data architecture and ingestion pipelines with resilient streaming, relational modeling, and governance for end-to-end lineage and quality.',
    array[
      'Apache Kafka / Amazon MSK (aiokafka) y colas con Redis',
      'ETL/ELT, modelado en PostgreSQL y trazabilidad con OpenMetadata',
      'Seguridad, calidad de datos y automatización de validaciones'
    ]::text[],
    array[
      'Apache Kafka / Amazon MSK (aiokafka) & Redis queues',
      'ETL/ELT, PostgreSQL modeling & OpenMetadata lineage',
      'Data security, quality controls & automated validation'
    ]::text[],
    true
  ),
  (
    'backend-mobile-ai', 2, 'cpu',
    'Backend, Móvil Offline y Agentes de IA',
    'Backend, Offline Mobile & AI Agents',
    'Construcción de APIs asíncronas de alto rendimiento, aplicaciones móviles preparadas para operación en campo sin conectividad e integración de agentes de IA con tool calling.',
    'High-performance asynchronous APIs, offline-first field mobile applications, and production AI agents powered by structured tool calling.',
    array[
      'APIs y microservicios con Python, FastAPI, Django y .NET',
      'Apps móviles en Flutter con sincronización offline y OCR de DPI',
      'Agentes de IA (Gemini tool calling) para operaciones y validación'
    ]::text[],
    array[
      'APIs & microservices with Python, FastAPI, Django & .NET',
      'Flutter mobile apps with offline sync & ID document OCR',
      'AI agents (Gemini tool calling) for workflow automation'
    ]::text[],
    true
  ),
  (
    'cloud-devops-production', 3, 'cloud',
    'Infraestructura Cloud y DevOps',
    'Cloud Infrastructure & DevOps',
    'Despliegue, automatización y operación de cargas contenedorizadas con entornos aislados, gestión segura de secretos y pipelines CI/CD reproducibles.',
    'Deployment, automation, and operation of containerized workloads with isolated environments, secrets management, and reproducible CI/CD pipelines.',
    array[
      'AWS (ECS/Fargate, ECR, MSK, CloudWatch, Secrets Manager, Amplify)',
      'GCP, Azure (ACR), Terraform, CloudFormation y Ansible',
      'GitLab CI/CD, Jenkins y automatización de despliegues'
    ]::text[],
    array[
      'AWS (ECS/Fargate, ECR, MSK, CloudWatch, Secrets Manager, Amplify)',
      'GCP, Azure (ACR), Terraform, CloudFormation & Ansible',
      'GitLab CI/CD, Jenkins & deployment automation'
    ]::text[],
    true
  ),
  (
    'dba-observability-qa', 4, 'activity',
    'Bases de Datos, Observabilidad y QA',
    'Database Ops, Observability & QA',
    'Administración integral de motores empresariales, monitoreo proactivo con métricas y alertas, respaldo automatizado y pruebas E2E antes de cada despliegue.',
    'Full-lifecycle enterprise database administration, proactive monitoring and alerting, automated backups, and end-to-end regression testing prior to release.',
    array[
      'DBA en PostgreSQL, MySQL, SQL Server y Oracle',
      'Dashboards y alertas con Prometheus y Grafana en Docker',
      'Automatización QA con Selenium, Cypress y validación API en Postman'
    ]::text[],
    array[
      'DBA across PostgreSQL, MySQL, SQL Server & Oracle',
      'Prometheus & Grafana dashboards and alerting on Docker',
      'QA automation with Selenium, Cypress & Postman API suites'
    ]::text[],
    true
  )
on conflict (slug) do nothing;

insert into public.project_items (
  slug, sort_order, category, year, title_es, title_en, summary_es, summary_en,
  challenge_es, challenge_en, architecture_es, architecture_en, impact_es, impact_en,
  tags, cover_image_path, repo_url, live_url, featured, published
)
values
  (
    'rsh-data-streaming-platform', 1, 'DATA_AI', '2026',
    'Plataforma Nacional de Datos, Streaming y Captura Offline (RSH)',
    'Nationwide Data, Streaming & Offline Capture Platform (RSH)',
    'Caso de arquitectura como Technical Leader (PNUD / MIDES): APIs asíncronas, streaming con Amazon MSK (Kafka), microservicios en AWS ECS/Fargate y captura móvil offline en Flutter con OCR.',
    'Architecture case study as Technical Leader (UNDP / MIDES): async APIs, Amazon MSK (Kafka) streaming, AWS ECS/Fargate microservices, and offline-first Flutter field capture with OCR.',
    'Coordinar la captura de información en campo con conectividad intermitente y procesarla de forma confiable y trazable a escala nacional mediante servicios desacoplados.',
    'Coordinating field data capture under intermittent connectivity and processing it reliably with full lineage at nationwide scale using decoupled services.',
    'APIs y workers asíncronos con Python, FastAPI, PostgreSQL, Amazon MSK (Kafka / aiokafka) y colas en Redis sobre AWS (ECS/Fargate, ECR, CloudWatch Logs y Secrets Manager). Aplicación móvil en Flutter con almacenamiento offline y escaneo OCR de documentos (DPI), más PoC de gobierno y trazabilidad con OpenMetadata en Docker.',
    'Async APIs and workers built with Python, FastAPI, PostgreSQL, Amazon MSK (Kafka / aiokafka), and Redis queues on AWS (ECS/Fargate, ECR, CloudWatch Logs, Secrets Manager). Offline-first Flutter mobile app with ID document OCR, alongside an OpenMetadata governance proof-of-concept in Docker.',
    'Base técnica resiliente para ingesta, validación y despliegue ordenado en múltiples ambientes, priorizando disponibilidad, calidad y trazabilidad del dato.',
    'Resilient technical foundation for ingestion, validation, and multi-environment delivery focused on availability, data quality, and end-to-end lineage.',
    array['Python', 'FastAPI', 'Amazon MSK', 'AWS ECS', 'Flutter Offline', 'PostgreSQL']::text[],
    '/assets/project-rsh-architecture.jpg', '', '', true, true
  ),
  (
    'lopezsanty-cloud-platform', 2, 'CLOUD_DEVOPS', '2026',
    'lopezsanty.com — Plataforma Cloud & CMS',
    'lopezsanty.com — Cloud Platform & CMS',
    'Arquitectura web bilingüe sobre Next.js 15 y AWS Amplify Gen 3 con PostgreSQL 17 (RLS), Better Auth y seguridad perimetral en Cloudflare.',
    'Bilingual web platform built on Next.js 15 and AWS Amplify Gen 3 with PostgreSQL 17 (RLS), Better Auth, and Cloudflare edge security.',
    'Evolucionar de una página estática hacia un portafolio profesional administrable, rápido y seguro que refleje servicios, casos de estudio y recepción de consultas en español e inglés.',
    'Evolving from a static landing page into a fast, secure, and maintainable portfolio showcasing services, case studies, and inquiries in Spanish and English.',
    'Frontend en Next.js 15 con renderizado híbrido SSR/ISR y protección perimetral en Cloudflare, respaldado por AWS Amplify Gen 3 con autenticación Better Auth, Data API (PostgREST) sobre PostgreSQL 17 serverless con Row-Level Security (RLS) e integración opcional de Amazon S3.',
    'Next.js 15 frontend with hybrid SSR/ISR behind Cloudflare edge security, backed by AWS Amplify Gen 3 with Better Auth authentication, PostgREST Data API over serverless PostgreSQL 17 with Row-Level Security (RLS), and optional Amazon S3 integration.',
    'Administración ágil de proyectos, servicios y trayectoria en dos idiomas con despliegue continuo, migraciones SQL versionadas y bajo costo operativo en AWS.',
    'Streamlined bilingual management of projects, services, and experience with continuous deployment, versioned SQL migrations, and low operational cost on AWS.',
    array['Next.js 15', 'AWS Amplify Gen 3', 'PostgreSQL 17', 'RLS', 'Cloudflare WAF']::text[],
    '/assets/project-web-infra.jpg', 'https://github.com/lopezsanty12/lopezsanty.github.io', 'https://lopezsanty.com', true, true
  ),
  (
    'db-observability-automation', 3, 'CLOUD_DEVOPS', '2024 – 2026',
    'Observabilidad de Bases de Datos con Prometheus y Grafana',
    'Database Observability with Prometheus & Grafana',
    'Implementación en Docker para monitoreo de MySQL y PostgreSQL disponible en GitHub, aplicada junto con experiencia operativa en SQL Server, Oracle y automatización de respaldos en MSPAS.',
    'Dockerized MySQL and PostgreSQL monitoring implementation available on GitHub, paired with production DBA observability across SQL Server, Oracle, and automated backups at MSPAS.',
    'Detectar saturación de conexiones, latencia de consultas y fallos de almacenamiento antes de que impactaran la continuidad operativa de servicios críticos.',
    'Detecting connection saturation, query latency, and storage degradation before impacting the availability of critical services.',
    'Stack reproducible en Docker Compose (repositorio monitorizacion_db) integrando Prometheus, Grafana y exportadores para MySQL y PostgreSQL, complementado con scripts Bash y tareas CRON para verificación y rotación de respaldos.',
    'Reproducible Docker Compose stack (monitorizacion_db repository) combining Prometheus, Grafana, and MySQL/PostgreSQL exporters, complemented with Bash scripts and CRON jobs for verified backup rotation.',
    'Visibilidad centralizada en tiempo real, reducción de tiempos de diagnóstico de incidentes y mayor confiabilidad en la recuperación ante fallos.',
    'Centralized real-time visibility, faster incident triage, and stronger recovery reliability across heterogeneous database engines.',
    array['Prometheus', 'Grafana', 'Docker', 'PostgreSQL', 'MySQL', 'Bash']::text[],
    '/assets/project-db-observability.jpg', 'https://github.com/lopezsanty12/monitorizacion_db', '', true, true
  ),
  (
    'personal-finance-ecosystem', 4, 'FULLSTACK', '2026',
    'Ecosistema de Finanzas Personales (Prototipo)',
    'Personal Finance Ecosystem (Prototype)',
    'Prototipo funcional de uso personal desarrollado con Flutter, FastAPI, PostgreSQL y dashboards analíticos para consolidación histórica y control de gastos.',
    'Functional personal-use prototype built with Flutter, FastAPI, PostgreSQL, and analytics dashboards for historical consolidation and expense tracking.',
    'Consolidar registros financieros personales dispersos en distintos formatos sin perder consistencia histórica ni agilidad para capturar movimientos desde el teléfono.',
    'Consolidating fragmented personal financial records across formats without losing historical accuracy or fast mobile capture.',
    'Cliente móvil en Flutter conectado a una API REST asíncrona en FastAPI y esquema normalizado en PostgreSQL con rutinas ETL de migración histórica y vistas analíticas por categoría y periodo.',
    'Flutter mobile client backed by an async FastAPI REST service and normalized PostgreSQL schema with ETL historical migration routines and category/period analytics views.',
    'Herramienta propia en uso continuo que sirve como banco de pruebas real para arquitectura limpia móvil-API-datos antes de una eventual salida a producción.',
    'Daily-use personal tool serving as a practical testbed for clean mobile-API-data architecture ahead of any production rollout.',
    array['Flutter', 'FastAPI', 'PostgreSQL', 'ETL', 'Prototipo']::text[],
    '/assets/project-finanzas.jpg', '', '', false, true
  )
on conflict (slug) do nothing;

insert into public.experience_items (
  sort_order, role_es, role_en, organization, location, period_es, period_en, bullets_es, bullets_en, is_current, published
)
select v.sort_order, v.role_es, v.role_en, v.organization, v.location, v.period_es, v.period_en, v.bullets_es, v.bullets_en, v.is_current, v.published
from (
  values
    (
      1,
      'Technical Leader | Proyecto Registro Social de Hogares (RSH)',
      'Technical Leader | Social Household Registry Project (RSH)',
      'PNUD en Guatemala (en colaboración con MIDES)',
      'Ciudad de Guatemala',
      'Feb. 2026 – Actual',
      'Feb 2026 – Present',
      array[
        'Arquitectura Backend y Streaming: Liderazgo en el diseño y construcción de APIs y servicios asíncronos con Python, FastAPI, PostgreSQL, Amazon MSK (Kafka / aiokafka) y colas con Redis para ingesta y procesamiento de datos a escala nacional.',
        'Infraestructura Cloud y Ambientes: Despliegue y monitoreo de microservicios contenedorizados en AWS (ECS/Fargate, ECR, CloudWatch Logs y Secrets Manager), administrando configuraciones jerárquicas para ambientes dev, capa y prod.',
        'Desarrollo Móvil Offline: Coordinación y construcción de la aplicación móvil en Flutter para captura de datos en campo con soporte offline e integración de escaneo OCR de documentos (DPI).',
        'Calidad de Datos: Exploración inicial de OpenMetadata (PoC en Docker) y prácticas de gobierno y calidad de datos para trazabilidad de la información.'
      ]::text[],
      array[
        'Backend & Streaming Architecture: Leading design and delivery of asynchronous APIs and services using Python, FastAPI, PostgreSQL, Amazon MSK (Kafka / aiokafka), and Redis queues for nationwide data ingestion and processing.',
        'Cloud Infrastructure & Environments: Deploying and monitoring containerized microservices on AWS (ECS/Fargate, ECR, CloudWatch Logs, Secrets Manager) with hierarchical configs across dev, staging (capa), and prod environments.',
        'Offline Mobile Engineering: Coordinating and building the Flutter field-capture application featuring offline-first persistence and OCR scanning for national ID documents (DPI).',
        'Data Quality & Governance: Leading an OpenMetadata proof-of-concept (Docker) alongside data governance and quality practices for end-to-end lineage.'
      ]::text[],
      true, true
    ),
    (
      2,
      'Administrador de Base de Datos (DBA)',
      'Database Administrator (DBA)',
      'Ministerio de Salud Pública y Asistencia Social (MSPAS)',
      'Ciudad de Guatemala',
      'Oct. 2023 – Ene. 2026',
      'Oct 2023 – Jan 2026',
      array[
        'Administración integral de esquemas y rendimiento en PostgreSQL, MySQL, SQL Server y Oracle.',
        'Implementación de monitoreo y alertas proactivas con Prometheus y Grafana desplegados en Docker.',
        'Automatización de copias de seguridad, mantenimiento preventivo y tareas críticas con scripts en Bash y CRON.'
      ]::text[],
      array[
        'Full-lifecycle schema and performance administration across PostgreSQL, MySQL, SQL Server, and Oracle.',
        'Implemented proactive monitoring and alerting stacks with Prometheus and Grafana on Docker.',
        'Automated backups, preventive maintenance, and critical operational routines using Bash and CRON.'
      ]::text[],
      false, true
    ),
    (
      3,
      'Analista de Aseguramiento de Calidad (QA)',
      'Quality Assurance (QA) Analyst',
      'Ministerio de Salud Pública y Asistencia Social (MSPAS)',
      'Guatemala',
      'Jul. 2023 – Sep. 2023',
      'Jul 2023 – Sep 2023',
      array[
        'Implementación de pruebas automatizadas de regresión de interfaz con Selenium y Cypress.',
        'Validación y monitoreo de APIs en Postman, previniendo errores críticos antes de despliegues a producción.'
      ]::text[],
      array[
        'Implemented automated UI regression test suites using Selenium and Cypress.',
        'Built API validation and monitoring collections in Postman, catching critical defects before production releases.'
      ]::text[],
      false, true
    ),
    (
      4,
      'Analista de Software .NET / Full-Stack',
      '.NET / Full-Stack Software Analyst',
      'Xelapan',
      'Quetzaltenango',
      'May. 2022 – Jun. 2023',
      'May 2022 – Jun 2023',
      array[
        'Desarrollo y mantenimiento de aplicaciones .NET, soluciones web con PHP, ReactJS y backend en Django bajo metodología SCRUM.',
        'Administración de bases de datos SQL Server y MySQL, y configuración de servidores Linux en AWS, Azure y DigitalOcean.'
      ]::text[],
      array[
        'Developed and maintained .NET applications, PHP/ReactJS web solutions, and Django backends under SCRUM.',
        'Administered SQL Server and MySQL databases and configured Linux servers on AWS, Azure, and DigitalOcean.'
      ]::text[],
      false, true
    )
) as v(sort_order, role_es, role_en, organization, location, period_es, period_en, bullets_es, bullets_en, is_current, published)
where not exists (select 1 from public.experience_items);

insert into public.education_items (
  sort_order, degree_es, degree_en, institution, year_es, year_en, distinction_es, distinction_en, published
)
select v.sort_order, v.degree_es, v.degree_en, v.institution, v.year_es, v.year_en, v.distinction_es, v.distinction_en, v.published
from (
  values
    (1, 'Maestría en Management IT', 'M.Sc. in IT Management', 'Enfoque en finanzas y gestión de TI', 'En curso', 'In progress', '', '', true),
    (2, 'Especialización en Data Science', 'Specialization in Data Science', 'Universidad Rafael Landívar (URL)', '2026', '2026', '', '', true),
    (3, 'Maestría en Seguridad Informática', 'M.Sc. in Information Security', 'Universidad Mariano Gálvez de Guatemala', '2022', '2022', 'Distinción Cum Laude', 'Cum Laude Distinction', true),
    (4, 'Ingeniería en Sistemas y Ciencias de la Computación', 'B.Sc. in Systems Engineering & Computer Science', 'Universidad Mariano Gálvez de Guatemala', '2020', '2020', '', '', true)
) as v(sort_order, degree_es, degree_en, institution, year_es, year_en, distinction_es, distinction_en, published)
where not exists (select 1 from public.education_items);

insert into public.skill_categories (
  sort_order, name_es, name_en, skills, published
)
select v.sort_order, v.name_es, v.name_en, v.skills, v.published
from (
  values
    (
      1, 'Datos y Streaming', 'Data & Streaming',
      array['PostgreSQL', 'SQL', 'MySQL', 'SQL Server', 'Oracle', 'Apache Kafka', 'Amazon MSK (aiokafka)', 'Redis', 'ETL / ELT', 'Modelado de datos', 'OpenMetadata']::text[],
      true
    ),
    (
      2, 'Backend, Móvil e IA', 'Backend, Mobile & AI',
      array['Python', 'FastAPI', 'Flutter (offline, OCR)', 'Django', 'Agentes de IA (Gemini tool calling)', '.NET', 'PHP', 'React / Next.js']::text[],
      true
    ),
    (
      3, 'Cloud y DevOps', 'Cloud & DevOps',
      array['AWS ECS / Fargate', 'ECR & MSK', 'Secrets Manager', 'CloudWatch', 'IAM · S3 · EC2 · Route53', 'CloudFormation', 'AWS Amplify Gen 3', 'GCP', 'Azure (ACR)', 'Docker', 'GitLab CI/CD', 'Terraform', 'Ansible', 'Jenkins', 'Prometheus & Grafana', 'Linux / Bash']::text[],
      true
    ),
    (
      4, 'QA y Herramientas', 'QA & Tooling',
      array['Postman', 'Insomnia', 'DBeaver', 'Selenium', 'Cypress', 'CRON', 'SCRUM']::text[],
      true
    )
) as v(sort_order, name_es, name_en, skills, published)
where not exists (select 1 from public.skill_categories);
