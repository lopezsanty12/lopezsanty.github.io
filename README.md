# Santiago López — Portafolio & Plataforma Cloud (Next.js 15 + AWS Amplify Gen 3)

Sitio web personal y portafolio de servicios de **Santiago Ventura López Ralac** (_Arquitecto de Datos & Cloud · Backend Engineer_), construido con **Next.js 15 App Router + TypeScript + Vanilla CSS** y backend nativo en **AWS Amplify Gen 3**.

> **Privacidad en repositorio público:** Este repositorio no incluye números de teléfono personales, archivos PDF del CV ni credenciales/salidas locales (`amplify.local.json` y `.secrets/` están ignorados en `.gitignore`). Las portadas adicionales y el CV en PDF opcional se administran desde `/admin` mediante **Amazon S3 (Integrations)**.

## Arquitectura

- **Frontend:** Next.js 15 (App Router, SSR/ISR con revalidación cada 300s), React 19, TypeScript y CSS moderno propio con variables de marca (`#10182C` Midnight Navy, `#255AE2` Cobalt Blue, `#F5F9FC` Cool Porcelain).
- **Tipografías autoalojadas:** `@fontsource-variable/plus-jakarta-sans`, `@fontsource-variable/inter` y `@fontsource-variable/jetbrains-mono` (sin descargas externas durante el build).
- **Internacionalización y temas:** Soporte bilingüe **Español (`ES`) / Inglés (`EN`)** y modo **oscuro / claro** con persistencia en `localStorage`.
- **AWS Amplify Gen 3 (`amplify.jsonc` + `migrations/`):**
  - **Base de datos (PostgreSQL 17 serverless):** 7 tablas creadas e inicializadas mediante [20261225120000_create_portfolio_schema.sql](migrations/20261225120000_create_portfolio_schema.sql): `site_profile`, `service_items`, `project_items`, `experience_items`, `education_items`, `skill_categories` y `contact_messages`.
  - **Seguridad (RLS + Grants):** Row-Level Security habilitado en todas las tablas. El rol `anon` solo lee contenido publicado e inserta (`INSERT`-only) en `contact_messages`; `authenticated` tiene acceso completo para administración.
  - **Autenticación (Better Auth):** Configurada en `amplify.jsonc` con `disableSignUp: true` (tanto en correo/contraseña como en código OTP por correo), `minPasswordLength: 12`, **TOTP (2FA)** y **Email OTP**.
  - **Data API (PostgREST):** Cliente `@aws-amplifygen3/backend-client-js` para navegador y servidor, con fallback automático a `src/lib/seed-data.ts` si el backend está pausado o sin configurar.
  - **Almacenamiento opcional (Amazon S3 Integrations):** Rutas API en `/api/storage/{url,upload,delete}` que utilizan `BUCKET_NAME` y `BUCKET_REGION` inyectados por Amplify; escritura y eliminación validadas con Bearer JWT / sesión autenticada.
- **Panel de Administración (`/admin`):**
  - Acceso discreto desde el ícono de candado en el footer o entrando manualmente a `/admin` (con `noindex`).
  - Inicio de sesión con contraseña o código OTP por correo + paso completo de **verificación en 2 pasos (TOTP, correo o código de respaldo)**.
  - Pestañas: **Mensajes**, **Proyectos**, **Servicios**, **Trayectoria** y **Perfil & CV** (incluye **configuración 2FA con QR local**, códigos de respaldo y **cambio de contraseña** con cierre de otras sesiones).
  - En el sitio público (`/`), si el administrador tiene sesión activa, aparece una **barra discreta flotante** (escritorio y móvil) para volver a `/admin` o cerrar sesión directamente; para visitantes públicos no se muestra nada.

## Estructura Principal

```text
├── amplify.jsonc              # Configuración AWS Amplify Gen 3 (deploy + auth)
├── migrations/
│   └── 20261225120000_create_portfolio_schema.sql
├── public/assets/             # Foto de perfil y fotografías editoriales
├── src/
│   ├── app/
│   │   ├── admin/page.tsx     # Consola /admin (noindex)
│   │   ├── api/storage/       # Rutas S3 Integrations (url, upload, delete)
│   │   ├── actions.ts         # Server Actions (contacto + revalidatePath)
│   │   ├── globals.css        # Sistema de diseño SL + estilos responsive
│   │   ├── icon.svg           # Monograma SL
│   │   ├── layout.tsx         # Fuentes Fontsource, SEO, anti-FOUC tema/idioma
│   │   ├── page.tsx           # Home SSR/ISR + JSON-LD
│   │   ├── robots.ts
│   │   └── sitemap.ts
│   ├── components/            # Secciones públicas, AdminSessionBar y /admin
│   └── lib/                   # Tipos, seed 2026, i18n, mappers y cliente Gen 3
├── .github/workflows/ci.yml   # CI: install + typecheck + build + adapter-nextjs
└── package.json
```

## Desarrollo Local

### 1. Vista previa local (sin backend AWS)

```bash
npm install
npm run dev
```

Sin `AMPLIFY_BACKEND_URL` ni `AMPLIFY_BACKEND_PUBLISHABLE_KEY`, la aplicación muestra los datos de respaldo de `src/lib/seed-data.ts` y permite explorar `/admin` en modo vista previa en memoria.

### 2. Con backend local de AWS Amplify Gen 3

```bash
aws amplifygen3 local run
```

Levanta PostgreSQL 17, la Data API y Better Auth localmente, aplicando `migrations/` automáticamente.

## Despliegue en AWS Amplify Hosting

1. Conecta el repositorio `lopezsanty12/lopezsanty.github.io` en **AWS Amplify Console** (rama `redesign/amplify-nextjs` para producción actual).
2. Amplify aplica `amplify.jsonc`: ejecuta `npm install`, `npx @aws-amplifygen3/adapter-nextjs build` (salida `.amplify`) y aplica las migraciones SQL de `migrations/`.
3. Crea tu usuario administrador en **Authentication** con `slopez@lopezsanty.com` (el registro público está deshabilitado).
4. Entra a `/admin → Perfil & CV` para rotar tu contraseña y activar **2FA (TOTP)** escaneando el código QR local.
5. _(Opcional)_ Conecta un bucket en **Integrations → Amazon S3** para habilitar la carga de portadas y CV en PDF desde `/admin`.
6. En **Domains**, conecta `lopezsanty.com` y `www.lopezsanty.com` **sin** comodín `*.lopezsanty.com`, dejando libre `blog.lopezsanty.com` para un blog futuro.

## Validación CI

El flujo `.github/workflows/ci.yml` ejecuta en Node.js 24:

```bash
npm install --no-audit --no-fund
npm run typecheck
npm run build
npx @aws-amplifygen3/adapter-nextjs build
```
