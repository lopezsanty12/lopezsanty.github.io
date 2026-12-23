# Santiago López — Portafolio & Plataforma Cloud (Next.js 15 + AWS Amplify Gen 2)

Rediseño completo del sitio web personal y portafolio de servicios de **Santiago Ventura López Ralac** (*Ingeniero de Datos | Senior Backend & Cloud Engineer*), migrado a **Next.js 15 App Router + TypeScript + Vanilla CSS** con backend fullstack en **AWS Amplify Gen 2**.

> **Privacidad en repositorio público:** Este repositorio no incluye números de teléfono personales, archivos PDF del CV ni credenciales/salidas reales de AWS (`amplify_outputs.json` está ignorado en `.gitignore`). El CV en PDF y las portadas adicionales se administran desde `/admin` y se almacenan en **Amazon S3 (Amplify Storage)**.

## Arquitectura

- **Frontend:** Next.js 15 (App Router, SSR/ISR con revalidación), React 19, TypeScript y CSS moderno propio (sin Tailwind CDN).
- **Internacionalización:** Soporte bilingüe completo **Español (`ES`) / Inglés (`EN`)** en toda la interfaz y en los modelos de datos.
- **Tema:** Modo oscuro de ingeniería e infraestructura por defecto (`#0B0F14`) con selector de modo claro (`#F6F8FA`).
- **AWS Amplify Gen 2 (`amplify/`):**
  - **Auth (`amplify/auth/resource.ts`):** Amazon Cognito con inicio de sesión por correo electrónico y grupo `Admins`.
  - **Data (`amplify/data/resource.ts`):** AWS AppSync + Amazon DynamoDB para `SiteProfile`, `ServiceItem`, `ProjectItem`, `ExperienceItem`, `EducationItem`, `SkillCategoryItem` y `ContactMessage`.
    - Lectura pública mediante `apiKey` (solo lectura en contenido y `create` en `ContactMessage`).
    - Escritura y bandeja de mensajes restringidas al grupo Cognito `Admins` (`userPool`).
  - **Storage (`amplify/storage/resource.ts`):** Amazon S3 con permisos explícitos para `Admins` (`read`, `write`, `delete`) y lectura pública en `public/media/*` y `public/cv/*`.
- **Panel de Administración (`/admin`):**
  - Protegido por Cognito Auth (maneja el reto inicial `CONFIRM_SIGN_IN_WITH_NEW_PASSWORD_REQUIRED` y valida pertenencia al grupo `Admins`).
  - Pestañas: **Mensajes**, **Proyectos** (con carga de portadas a S3), **Servicios**, **Trayectoria** (experiencia + educación) y **Perfil & CV** (con carga/eliminación del CV en PDF en S3).
  - Incluye botón de **Importar CV 2026 (Seed)** para poblar las tablas de DynamoDB en el primer despliegue.
  - En entornos sin `amplify_outputs.json` desplegado, permite explorar la consola en modo **vista previa local**.

## Estructura Principal

```text
├── amplify/
│   ├── auth/resource.ts       # Cognito + grupo Admins
│   ├── data/resource.ts       # Esquema AppSync / DynamoDB
│   ├── storage/resource.ts    # Bucket S3 (portadas y CV PDF)
│   ├── backend.ts             # Entry point defineBackend
│   ├── package.json           # "type": "module"
│   └── tsconfig.json
├── public/assets/             # Foto de perfil y portadas editoriales
├── scripts/
│   └── ensure-amplify-outputs.mjs
├── src/
│   ├── app/
│   │   ├── admin/page.tsx     # Consola /admin (noindex)
│   │   ├── actions.ts         # Server Actions (contacto + revalidatePath)
│   │   ├── globals.css        # Sistema de diseño Vanilla CSS
│   │   ├── layout.tsx         # Fuentes, SEO, anti-FOUC tema/idioma
│   │   ├── page.tsx           # Home SSR/ISR + JSON-LD
│   │   ├── robots.ts
│   │   └── sitemap.ts
│   ├── components/            # Componentes públicos y de /admin
│   └── lib/                   # Tipos, seed CV 2026, i18n y clientes Amplify
├── .github/workflows/ci.yml   # CI: npm install + typecheck + next build
├── amplify.yml                # Pipeline CI/CD de AWS Amplify Hosting
└── package.json
```

## Desarrollo Local

### 1. Modo vista previa (sin cuenta AWS)

```bash
npm install
npm run dev
```

El script `predev` ejecuta `scripts/ensure-amplify-outputs.mjs`, creando un `amplify_outputs.json` mínimo local para que Next.js y TypeScript funcionen usando los datos semilla bilingües del CV 2026.

### 2. Con Sandbox real de AWS Amplify Gen 2

Con credenciales AWS configuradas localmente:

```bash
npx ampx sandbox
```

Este comando despliega un entorno personal temporal (Cognito, AppSync, DynamoDB y S3) y genera un `amplify_outputs.json` real (ignorado por Git). Al terminar de desarrollar, recuerda eliminarlo para evitar costos innecesarios:

```bash
npx ampx sandbox delete
```

## Despliegue en AWS Amplify Hosting

1. En **AWS Amplify Console**, crea una nueva aplicación conectada a este repositorio de GitHub (`lopezsanty12/lopezsanty.github.io`).
2. Selecciona la rama a desplegar (`redesign/amplify-nextjs` para pruebas o `main` una vez aprobado el PR). Amplify detectará automáticamente `amplify.yml`.
3. Espera a que finalice el despliegue de `backend` (`ampx pipeline-deploy`) y `frontend` (`next build`).
4. **Configurar tu usuario Administrador:**
   - Ve a **Amazon Cognito → User Pools** (creado por Amplify) → **Users → Create user** con tu correo y una contraseña temporal.
   - Ve a **Groups → Admins** → **Add user to group** y selecciona tu usuario.
5. Ingresa a `https://<tu-dominio>/admin`, inicia sesión, define tu nueva contraseña y presiona **Importar CV 2026 (Seed)**.
6. En la pestaña **Perfil & CV**, sube tu archivo PDF del CV hacia **Amazon S3**. Automáticamente el botón principal del sitio cambiará de *Solicitar CV actualizado* a *Descargar CV (PDF)*.
7. **Dominio personalizado y WAF:** Conecta `lopezsanty.com` en Amplify Hosting y mantén DNS/WAF perimetral con Cloudflare.

## Buenas Prácticas de Costos

- **Evita activar AWS WAF integrado en Amplify** (inicia en ~\$15/mes + reglas); Cloudflare en modo DNS/WAF cubre la capa perimetral sin costo.
- **No dejes sandboxes activos** (`npx ampx sandbox delete` al finalizar pruebas).
- **Limpia previews de PR/ramas antiguas** si activas despliegues de vista previa.
- Con ISR (`revalidate = 300`), Cognito Free Tier (10,000 MAU), DynamoDB Free Tier y almacenamiento S3 mínimo (< 50 MB), un portafolio personal suele operar entre **\$0 y \$3/mes** dependiendo del tráfico SSR y despliegues.

## Validación CI

El flujo `.github/workflows/ci.yml` ejecuta en cada push y PR:

```bash
npm install --no-audit --no-fund
npm run typecheck
npm run build
```

`npm run typecheck` valida tanto el proyecto Next.js (`tsconfig.json`) como la definición del backend Amplify Gen 2 (`amplify/tsconfig.json`).