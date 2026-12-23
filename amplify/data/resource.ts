import { type ClientSchema, a, defineData } from '@aws-amplify/backend';

const schema = a.schema({
  SiteProfile: a
    .model({
      profileKey: a.string().required(),
      fullName: a.string().required(),
      headlineEs: a.string().required(),
      headlineEn: a.string().required(),
      subheadlineEs: a.string().required(),
      subheadlineEn: a.string().required(),
      bioEs: a.string().required(),
      bioEn: a.string().required(),
      locationEs: a.string().required(),
      locationEn: a.string().required(),
      email: a.string().required(),
      githubUrl: a.string().required(),
      linkedinUrl: a.string().required(),
      domain: a.string().required(),
      availabilityEs: a.string().required(),
      availabilityEn: a.string().required(),
      currentRoleEs: a.string().required(),
      currentRoleEn: a.string().required(),
      cvStoragePath: a.string(),
      cvFileName: a.string(),
      avatarStoragePath: a.string(),
    })
    .authorization((allow) => [allow.publicApiKey().to(['read']), allow.group('Admins')]),

  ServiceItem: a
    .model({
      slug: a.string().required(),
      sortOrder: a.integer().required(),
      iconKey: a.string().required(),
      titleEs: a.string().required(),
      titleEn: a.string().required(),
      descriptionEs: a.string().required(),
      descriptionEn: a.string().required(),
      highlightsEs: a.string().array(),
      highlightsEn: a.string().array(),
      published: a.boolean().default(true),
    })
    .authorization((allow) => [allow.publicApiKey().to(['read']), allow.group('Admins')]),

  ProjectItem: a
    .model({
      slug: a.string().required(),
      sortOrder: a.integer().required(),
      category: a.enum(['DATA_AI', 'CLOUD_DEVOPS', 'FULLSTACK']),
      year: a.string().required(),
      titleEs: a.string().required(),
      titleEn: a.string().required(),
      summaryEs: a.string().required(),
      summaryEn: a.string().required(),
      challengeEs: a.string().required(),
      challengeEn: a.string().required(),
      architectureEs: a.string().required(),
      architectureEn: a.string().required(),
      impactEs: a.string().required(),
      impactEn: a.string().required(),
      tags: a.string().array(),
      coverImagePath: a.string(),
      repoUrl: a.string(),
      liveUrl: a.string(),
      featured: a.boolean().default(false),
      published: a.boolean().default(true),
    })
    .authorization((allow) => [allow.publicApiKey().to(['read']), allow.group('Admins')]),

  ExperienceItem: a
    .model({
      sortOrder: a.integer().required(),
      roleEs: a.string().required(),
      roleEn: a.string().required(),
      organization: a.string().required(),
      location: a.string().required(),
      periodEs: a.string().required(),
      periodEn: a.string().required(),
      bulletsEs: a.string().array(),
      bulletsEn: a.string().array(),
      current: a.boolean().default(false),
      published: a.boolean().default(true),
    })
    .authorization((allow) => [allow.publicApiKey().to(['read']), allow.group('Admins')]),

  EducationItem: a
    .model({
      sortOrder: a.integer().required(),
      degreeEs: a.string().required(),
      degreeEn: a.string().required(),
      institution: a.string().required(),
      yearEs: a.string().required(),
      yearEn: a.string().required(),
      distinctionEs: a.string(),
      distinctionEn: a.string(),
      published: a.boolean().default(true),
    })
    .authorization((allow) => [allow.publicApiKey().to(['read']), allow.group('Admins')]),

  SkillCategoryItem: a
    .model({
      sortOrder: a.integer().required(),
      nameEs: a.string().required(),
      nameEn: a.string().required(),
      skills: a.string().array(),
      published: a.boolean().default(true),
    })
    .authorization((allow) => [allow.publicApiKey().to(['read']), allow.group('Admins')]),

  ContactMessage: a
    .model({
      name: a.string().required(),
      email: a.string().required(),
      organization: a.string(),
      serviceInterest: a.string(),
      message: a.string().required(),
      locale: a.string().default('es'),
      status: a.enum(['NEW', 'READ', 'REPLIED', 'ARCHIVED']),
      adminNotes: a.string(),
    })
    .authorization((allow) => [allow.publicApiKey().to(['create']), allow.group('Admins')]),
});

export type Schema = ClientSchema<typeof schema>;

export const data = defineData({
  schema,
  authorizationModes: {
    defaultAuthorizationMode: 'apiKey',
    apiKeyAuthorizationMode: {
      expiresInDays: 365,
    },
  },
});
