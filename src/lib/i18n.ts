import type { Locale, MessageStatus, ProjectCategory } from './types';

export const UI_COPY = {
  es: {
    nav: {
      about: 'Sobre mí',
      services: 'Servicios',
      projects: 'Proyectos',
      experience: 'Trayectoria',
      contact: 'Contacto',
      cta: 'Hablemos',
      menuOpen: 'Abrir menú',
      menuClose: 'Cerrar menú',
      themeToLight: 'Cambiar a modo claro',
      themeToDark: 'Cambiar a modo oscuro',
    },
    hero: {
      viewProjects: 'Explorar proyectos',
      contactMe: 'Hablemos',
      downloadCv: 'Descargar CV (PDF)',
      captionCred: 'M.Sc. Seguridad Informática (Cum Laude)',
      metricLabels: [
        'Liderazgo técnico actual',
        'Arquitectura y operación cloud',
        'Datos, APIs y automatización',
        'Seguridad Informática & Data Science',
      ],
    },
    about: {
      eyebrow: 'Sobre mí',
      title: 'Ingeniería orientada a sistemas confiables en producción',
      principles: [
        {
          title: 'Arquitectura de Datos & Streaming',
          desc: 'Pipelines resilientes, modelado relacional y procesamiento asíncrono con PostgreSQL, Kafka y Redis.',
        },
        {
          title: 'Automatización & Observabilidad',
          desc: 'Despliegues reproducibles, monitoreo proactivo con métricas y calidad integrada antes de cada liberación.',
        },
        {
          title: 'Seguridad & Gobierno',
          desc: 'Buenas prácticas de seguridad informática, gestión de secretos y trazabilidad completa de la información.',
        },
      ],
    },
    services: {
      eyebrow: 'Servicios',
      title: 'Cómo puedo ayudarte',
      subtitle:
        'Acompaño a organizaciones y equipos desde el diseño de la arquitectura hasta la operación estable en producción.',
      deliverablesLabel: 'Enfoque técnico',
    },
    projects: {
      eyebrow: 'Portafolio',
      title: 'Casos de arquitectura y proyectos',
      subtitle:
        'Sistemas en producción, implementaciones de infraestructura con código abierto y prototipos técnicos.',
      filters: {
        ALL: 'Todos',
        DATA_AI: 'Datos & Streaming',
        CLOUD_DEVOPS: 'Cloud & DevOps',
        FULLSTACK: 'Full-Stack',
      } as Record<'ALL' | ProjectCategory, string>,
      featured: 'Destacado',
      viewCase: 'Ver caso completo',
      modalChallenge: 'El reto',
      modalArchitecture: 'Arquitectura y solución',
      modalImpact: 'Impacto y resultado',
      modalStack: 'Tecnologías clave',
      modalRepo: 'Repositorio',
      modalLive: 'Sitio en vivo',
      modalClose: 'Cerrar',
      modalPrivateNote: 'Caso de arquitectura · entorno privado',
      backToProjects: 'Volver a proyectos',
      copyLink: 'Copiar enlace',
      linkCopied: 'Enlace copiado',
      openPage: 'Abrir página',
      otherCases: 'Otros casos de estudio',
      empty: 'No hay proyectos publicados en esta categoría todavía.',
    },
    experience: {
      eyebrow: 'Trayectoria',
      title: 'Experiencia y formación académica',
      workTitle: 'Experiencia profesional',
      educationTitle: 'Educación y posgrados',
      languagesTitle: 'Idiomas',
      spanishLabel: 'Español',
      spanishLevel: 'Nativo',
      englishLabel: 'Inglés',
      englishLevel: 'Técnico (lectura de documentación, código y comunicación escrita)',
    },
    stack: {
      eyebrow: 'Stack técnico',
      title: 'Tecnologías por dominio',
      subtitle:
        'Herramientas utilizadas en producción para ingesta de datos, APIs, nube, automatización y aseguramiento de calidad.',
    },
    contact: {
      eyebrow: 'Contacto',
      title: 'Conversemos sobre tu próximo proyecto',
      subtitle:
        'Disponible para consultoría técnica, arquitectura cloud y de datos, automatización DevOps y desarrollo de soluciones a medida.',
      availabilityLabel: 'Disponibilidad',
      emailLabel: 'Correo electrónico',
      websiteLabel: 'Sitio web',
      copyEmail: 'Copiar',
      copied: 'Copiado',
      linksLabel: 'Redes profesionales',
      form: {
        name: 'Nombre completo',
        namePlaceholder: 'Ej. María González',
        email: 'Correo electrónico',
        emailPlaceholder: 'nombre@empresa.com',
        organization: 'Organización (opcional)',
        organizationPlaceholder: 'Empresa o proyecto',
        service: 'Área de interés',
        servicePlaceholder: 'Selecciona una opción',
        message: 'Cuéntame sobre tu proyecto',
        messagePlaceholder: 'Contexto, objetivos, tecnologías actuales o plazo estimado...',
        submit: 'Enviar mensaje',
        submitting: 'Enviando...',
        success: '¡Gracias por tu mensaje! Me pondré en contacto contigo pronto.',
        errorGeneric:
          'No se pudo enviar el mensaje. Intenta de nuevo o escríbeme directamente por correo.',
        rateLimited:
          'Has enviado demasiados mensajes en poco tiempo. Espera unos minutos o escríbeme directamente por correo.',
        mailtoFallback: 'Abrir correo',
        validationName: 'Ingresa tu nombre (mínimo 2 caracteres).',
        validationEmail: 'Ingresa un correo electrónico válido.',
        validationMessage: 'Escribe un mensaje de al menos 15 caracteres.',
      },
    },
    footer: {
      rights: 'Todos los derechos reservados.',
    },
  },
  en: {
    nav: {
      about: 'About',
      services: 'Services',
      projects: 'Projects',
      experience: 'Experience',
      contact: 'Contact',
      cta: "Let's talk",
      menuOpen: 'Open menu',
      menuClose: 'Close menu',
      themeToLight: 'Switch to light mode',
      themeToDark: 'Switch to dark mode',
    },
    hero: {
      viewProjects: 'Explore projects',
      contactMe: "Let's talk",
      downloadCv: 'Download CV (PDF)',
      captionCred: 'M.Sc. Information Security (Cum Laude)',
      metricLabels: [
        'Current technical leadership',
        'Cloud architecture & operations',
        'Data, APIs & automation',
        'InfoSec & Data Science',
      ],
    },
    about: {
      eyebrow: 'About',
      title: 'Engineering focused on reliable production systems',
      principles: [
        {
          title: 'Data & Streaming Architecture',
          desc: 'Resilient pipelines, relational modeling, and async processing with PostgreSQL, Kafka, and Redis.',
        },
        {
          title: 'Automation & Observability',
          desc: 'Reproducible deployments, proactive metrics monitoring, and automated quality gates before release.',
        },
        {
          title: 'Security & Governance',
          desc: 'Strong security posture, secrets management, and full end-to-end data lineage.',
        },
      ],
    },
    services: {
      eyebrow: 'Services',
      title: 'How I can help',
      subtitle:
        'Partnering with organizations and teams from architectural design through stable production operations.',
      deliverablesLabel: 'Technical focus',
    },
    projects: {
      eyebrow: 'Portfolio',
      title: 'Architecture cases & projects',
      subtitle:
        'Production architectures, open-source infrastructure implementations, and technical prototypes.',
      filters: {
        ALL: 'All',
        DATA_AI: 'Data & Streaming',
        CLOUD_DEVOPS: 'Cloud & DevOps',
        FULLSTACK: 'Full-Stack',
      } as Record<'ALL' | ProjectCategory, string>,
      featured: 'Featured',
      viewCase: 'View case study',
      modalChallenge: 'The challenge',
      modalArchitecture: 'Architecture & solution',
      modalImpact: 'Impact & outcome',
      modalStack: 'Key technologies',
      modalRepo: 'Repository',
      modalLive: 'Live site',
      modalClose: 'Close',
      modalPrivateNote: 'Architecture case · private environment',
      backToProjects: 'Back to projects',
      copyLink: 'Copy link',
      linkCopied: 'Link copied',
      openPage: 'Open page',
      otherCases: 'More case studies',
      empty: 'No published projects in this category yet.',
    },
    experience: {
      eyebrow: 'Experience',
      title: 'Professional background & education',
      workTitle: 'Work experience',
      educationTitle: 'Education & graduate degrees',
      languagesTitle: 'Languages',
      spanishLabel: 'Spanish',
      spanishLevel: 'Native',
      englishLabel: 'English',
      englishLevel: 'Technical (documentation, code & written communication)',
    },
    stack: {
      eyebrow: 'Tech stack',
      title: 'Technologies by domain',
      subtitle:
        'Tools used in production across data ingestion, APIs, cloud, automation, and quality assurance.',
    },
    contact: {
      eyebrow: 'Contact',
      title: "Let's discuss your next project",
      subtitle:
        'Available for technical consulting, cloud and data architecture, DevOps automation, and custom software engineering.',
      availabilityLabel: 'Availability',
      emailLabel: 'Email',
      websiteLabel: 'Website',
      copyEmail: 'Copy',
      copied: 'Copied',
      linksLabel: 'Professional profiles',
      form: {
        name: 'Full name',
        namePlaceholder: 'e.g. Alex Morgan',
        email: 'Email address',
        emailPlaceholder: 'name@company.com',
        organization: 'Organization (optional)',
        organizationPlaceholder: 'Company or project',
        service: 'Area of interest',
        servicePlaceholder: 'Select an option',
        message: 'Tell me about your project',
        messagePlaceholder: 'Context, goals, current stack, or target timeline...',
        submit: 'Send message',
        submitting: 'Sending...',
        success: "Thanks for reaching out! I'll get back to you soon.",
        errorGeneric: 'Could not send your message. Please try again or email me directly.',
        rateLimited:
          'Too many messages sent in a short time. Please wait a few minutes or email me directly.',
        mailtoFallback: 'Open email',
        validationName: 'Please enter your name (at least 2 characters).',
        validationEmail: 'Please enter a valid email address.',
        validationMessage: 'Please write a message of at least 15 characters.',
      },
    },
    footer: {
      rights: 'All rights reserved.',
    },
  },
} as const;

export function pickLocale<T>(locale: Locale, es: T, en: T): T {
  return locale === 'es' ? es : en;
}

export const ADMIN_STATUS_LABELS: Record<MessageStatus, string> = {
  NEW: 'Nuevo',
  READ: 'Leído',
  REPLIED: 'Respondido',
  ARCHIVED: 'Archivado',
};
