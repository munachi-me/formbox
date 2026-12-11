import {
  pgTable,
  uuid,
  text,
  boolean,
  integer,
  timestamp,
  jsonb,
  index,
  uniqueIndex,
} from "drizzle-orm/pg-core";

/**
 * FormBox database schema (PostgreSQL).
 *
 * Runs on Neon PostgreSQL in production and on embedded PGlite
 * (real PostgreSQL compiled to WASM) for local development.
 * The schema is identical in both environments.
 */

export const users = pgTable("users", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  suspendedAt: timestamp("suspended_at", {withTimezone:true}),
  planId:text("plan_id").notNull().default("free").references(()=>plans.id),
  avatarKey:text("avatar_key"),
  avatarMime:text("avatar_mime"),
  avatarSize:integer("avatar_size"),
  avatarUpdatedAt:timestamp("avatar_updated_at",{withTimezone:true}),
  sessionVersion:integer("session_version").notNull().default(0),
});

export const themePreferenceEnum = ["light", "dark", "system"] as const;
export const dateFormatEnum = ["medium", "dmy", "mdy", "iso"] as const;
export const formSortEnum = ["updated", "oldest", "name", "responses"] as const;
export const formsViewEnum = ["list", "grid"] as const;
export const notificationTypeEnum = ["response", "usage", "security"] as const;

export type ThemePreference = (typeof themePreferenceEnum)[number];
export type DateFormatPreference = (typeof dateFormatEnum)[number];
export type FormSortPreference = (typeof formSortEnum)[number];
export type FormsViewPreference = (typeof formsViewEnum)[number];
export type NotificationType = (typeof notificationTypeEnum)[number];

export const userPreferences = pgTable("user_preferences", {
  userId: uuid("user_id")
    .primaryKey()
    .references(() => users.id, { onDelete: "cascade" }),
  theme: text("theme", { enum: themePreferenceEnum }).notNull().default("system"),
  timezone: text("timezone").notNull().default("UTC"),
  dateFormat: text("date_format", { enum: dateFormatEnum }).notNull().default("medium"),
  defaultFormSort: text("default_form_sort", { enum: formSortEnum }).notNull().default("updated"),
  defaultFormsView: text("default_forms_view", { enum: formsViewEnum }).notNull().default("list"),
  notifyResponses: boolean("notify_responses").notNull().default(true),
  notifyUsage: boolean("notify_usage").notNull().default(true),
  notifySecurity: boolean("notify_security").notNull().default(true),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const userSessions = pgTable(
  "user_sessions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    tokenHash: text("token_hash").notNull(),
    userAgent: text("user_agent"),
    ipHash: text("ip_hash"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    lastActiveAt: timestamp("last_active_at", { withTimezone: true }).notNull().defaultNow(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  },
  (t) => [
    uniqueIndex("user_sessions_token_hash_unique").on(t.tokenHash),
    index("user_sessions_user_idx").on(t.userId),
    index("user_sessions_expiry_idx").on(t.expiresAt),
  ]
);

export const notifications = pgTable(
  "notifications",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    type: text("type", { enum: notificationTypeEnum }).notNull(),
    title: text("title").notNull(),
    body: text("body").notNull().default(""),
    href: text("href"),
    dedupeKey: text("dedupe_key"),
    readAt: timestamp("read_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("notifications_user_created_idx").on(t.userId, t.createdAt),
    uniqueIndex("notifications_user_dedupe_unique").on(t.userId, t.dedupeKey),
  ]
);

export const formStatusEnum = ["draft", "published", "archived"] as const;
export type FormStatus = (typeof formStatusEnum)[number];

export interface FormThemeSettings {
  accentColor?: string;
  backgroundColor?: string;
  textColor?: string;
  buttonColor?: string;
  fontFamily?: "sans" | "serif" | "mono";
  width?: "narrow" | "default" | "wide";
  layout?: "card" | "plain";
}

export interface FormSuccessSettings {
  title?: string;
  message?: string;
  redirectUrl?: string;
}

export interface FormSettings {
  submitButtonText: string;
  confirmationMessage: string;
  collectEmail: boolean;
  allowMultipleSubmissions: boolean;
  closed: boolean;
  responseLimit: number | null;
  logoUrl?: string;
  theme?: FormThemeSettings;
  success?: FormSuccessSettings;
  scheduledPublishAt?: string | null;
  scheduledCloseAt?: string | null;
}

export const defaultFormSettings: FormSettings = {
  submitButtonText: "Submit",
  confirmationMessage: "Thank you! Your response has been recorded.",
  collectEmail: false,
  allowMultipleSubmissions: true,
  closed: false,
  responseLimit: null,
};

export const forms = pgTable(
  "forms",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    ownerId: uuid("owner_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    description: text("description").notNull().default(""),
    coverKey: text("cover_key"),
    coverMime: text("cover_mime"),
    coverSize: integer("cover_size"),
    slug: text("slug").notNull().unique(),
    status: text("status", { enum: formStatusEnum })
      .notNull()
      .default("draft"),
    settings: jsonb("settings").$type<FormSettings>().notNull().default(defaultFormSettings),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    publishedAt: timestamp("published_at", { withTimezone: true }),
  },
  (t) => [
    index("forms_owner_idx").on(t.ownerId),
    index("forms_status_idx").on(t.status),
    uniqueIndex("forms_slug_unique").on(t.slug),
  ]
);

export const questionTypeEnum = [
  "short_text",
  "long_text",
  "single_choice",
  "multiple_choice",
  "dropdown",
  "email",
  "number",
  "phone",
  "date",
  "rating",
  "linear_scale",
  "yes_no",
] as const;
export type QuestionType = (typeof questionTypeEnum)[number];

export interface QuestionSettings {
  placeholder?: string;
  defaultValue?: string;
  maxRating?: number;
  minLabel?: string;
  maxLabel?: string;
  scaleMin?: number;
  scaleMax?: number;
}

export const conditionOperatorEnum = [
  "equals",
  "not_equals",
  "contains",
  "not_contains",
  "is_empty",
  "is_not_empty",
  "greater_than",
  "less_than",
] as const;
export type ConditionOperator = (typeof conditionOperatorEnum)[number];

export interface ConditionRule {
  questionId: string;
  operator: ConditionOperator;
  value?: string | number | boolean;
}

export interface QuestionCondition {
  action: "show" | "hide";
  logic: "all" | "any";
  rules: ConditionRule[];
}

export const questions = pgTable(
  "questions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    formId: uuid("form_id")
      .notNull()
      .references(() => forms.id, { onDelete: "cascade" }),
    type: text("type", { enum: questionTypeEnum }).notNull(),
    title: text("title").notNull(),
    description: text("description").notNull().default(""),
    required: boolean("required").notNull().default(false),
    options: jsonb("options").$type<string[]>().notNull().default([]),
    settings: jsonb("settings").$type<QuestionSettings>().notNull().default({}),
    page: integer("page").notNull().default(0),
    conditional: jsonb("conditional").$type<QuestionCondition>(),
    position: integer("position").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    index("questions_form_idx").on(t.formId),
    index("questions_form_position_idx").on(t.formId, t.position),
    index("questions_form_page_position_idx").on(t.formId, t.page, t.position),
  ]
);

export const formPages = pgTable(
  "form_pages",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    formId: uuid("form_id")
      .notNull()
      .references(() => forms.id, { onDelete: "cascade" }),
    title: text("title").notNull().default(""),
    description: text("description").notNull().default(""),
    position: integer("position").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("form_pages_form_position_unique").on(t.formId, t.position),
    index("form_pages_form_idx").on(t.formId),
  ]
);

export const responses = pgTable(
  "responses",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    formId: uuid("form_id")
      .notNull()
      .references(() => forms.id, { onDelete: "cascade" }),
    submittedAt: timestamp("submitted_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    respondentEmail: text("respondent_email"),
    ipHash: text("ip_hash"),
    startedAt: timestamp("started_at", { withTimezone: true }),
  },
  (t) => [
    index("responses_form_idx").on(t.formId),
    index("responses_form_submitted_idx").on(t.formId, t.submittedAt),
    index("responses_form_email_idx").on(t.formId, t.respondentEmail),
  ]
);

/** Snapshot of the question at submission time, so history survives edits. */
export interface QuestionSnapshot {
  title: string;
  type: QuestionType;
  required: boolean;
}

export type AnswerValue = string | string[] | number | boolean | null;

export const answers = pgTable(
  "answers",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    responseId: uuid("response_id")
      .notNull()
      .references(() => responses.id, { onDelete: "cascade" }),
    // Nullable + SET NULL: answers keep their snapshot even if the
    // question is later deleted from the form.
    questionId: uuid("question_id").references(() => questions.id, {
      onDelete: "set null",
    }),
    questionSnapshot: jsonb("question_snapshot")
      .$type<QuestionSnapshot>()
      .notNull(),
    answerValue: jsonb("answer_value").$type<AnswerValue>(),
  },
  (t) => [
    index("answers_response_idx").on(t.responseId),
    index("answers_question_idx").on(t.questionId),
    index("answers_response_question_idx").on(t.responseId, t.questionId),
  ]
);

export const formEventTypeEnum = ["view", "start", "submit"] as const;
export type FormEventType = (typeof formEventTypeEnum)[number];

export const formEvents = pgTable(
  "form_events",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    formId: uuid("form_id")
      .notNull()
      .references(() => forms.id, { onDelete: "cascade" }),
    visitorId: text("visitor_id").notNull(),
    eventType: text("event_type", { enum: formEventTypeEnum }).notNull(),
    ipHash: text("ip_hash"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("form_events_form_created_idx").on(t.formId, t.createdAt),
    index("form_events_form_type_idx").on(t.formId, t.eventType),
    index("form_events_form_visitor_idx").on(t.formId, t.visitorId),
  ]
);

export const authAttemptActionEnum = ["login", "register"] as const;
export type AuthAttemptAction = (typeof authAttemptActionEnum)[number];

export const authAttempts = pgTable(
  "auth_attempts",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    action: text("action", { enum: authAttemptActionEnum }).notNull(),
    ipHash: text("ip_hash").notNull(),
    emailHash: text("email_hash"),
    succeeded: boolean("succeeded").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("auth_attempts_action_ip_time_idx").on(t.action, t.ipHash, t.createdAt),
    index("auth_attempts_action_email_time_idx").on(t.action, t.emailHash, t.createdAt),
  ]
);

export const integrationTypeEnum = ["webhook", "email"] as const;
export type IntegrationType = (typeof integrationTypeEnum)[number];

export interface WebhookIntegrationConfig {
  url: string;
}
export interface EmailIntegrationConfig {
  recipients: string[];
}
export type IntegrationConfig = WebhookIntegrationConfig | EmailIntegrationConfig;

export const formIntegrations = pgTable(
  "form_integrations",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    formId: uuid("form_id")
      .notNull()
      .references(() => forms.id, { onDelete: "cascade" }),
    type: text("type", { enum: integrationTypeEnum }).notNull(),
    name: text("name").notNull().default(""),
    config: jsonb("config").$type<IntegrationConfig>().notNull().default({ url: "" }),
    secretCiphertext: text("secret_ciphertext"),
    enabled: boolean("enabled").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("form_integrations_form_idx").on(t.formId, t.createdAt),
    index("form_integrations_type_idx").on(t.type),
  ]
);

export const deliveryStatusEnum = ["pending", "success", "failed"] as const;
export type DeliveryStatus = (typeof deliveryStatusEnum)[number];

export const integrationDeliveries = pgTable(
  "integration_deliveries",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    integrationId: uuid("integration_id")
      .notNull()
      .references(() => formIntegrations.id, { onDelete: "cascade" }),
    responseId: uuid("response_id").references(() => responses.id, { onDelete: "set null" }),
    eventType: text("event_type").notNull().default("response.submitted"),
    status: text("status", { enum: deliveryStatusEnum }).notNull().default("pending"),
    attempts: integer("attempts").notNull().default(0),
    responseStatus: integer("response_status"),
    lastError: text("last_error"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("integration_deliveries_integration_idx").on(t.integrationId, t.createdAt),
    index("integration_deliveries_status_idx").on(t.status, t.createdAt),
  ]
);

export type User = typeof users.$inferSelect;
export type NewUser = typeof users.$inferInsert;
export type UserPreferences = typeof userPreferences.$inferSelect;
export type UserSession = typeof userSessions.$inferSelect;
export type Notification = typeof notifications.$inferSelect;
export type Form = typeof forms.$inferSelect;
export type NewForm = typeof forms.$inferInsert;
export type Question = typeof questions.$inferSelect;
export type NewQuestion = typeof questions.$inferInsert;
export type FormPage = typeof formPages.$inferSelect;
export type NewFormPage = typeof formPages.$inferInsert;
export type FormEvent = typeof formEvents.$inferSelect;
export type AuthAttempt = typeof authAttempts.$inferSelect;
export type FormIntegration = typeof formIntegrations.$inferSelect;
export type IntegrationDelivery = typeof integrationDeliveries.$inferSelect;
export type Response = typeof responses.$inferSelect;
export type NewResponse = typeof responses.$inferInsert;
export type Answer = typeof answers.$inferSelect;
export type NewAnswer = typeof answers.$inferInsert;

export const auditEvents=pgTable("audit_events",{
 id:uuid("id").primaryKey().defaultRandom(),eventType:text("event_type").notNull(),actorType:text("actor_type").notNull(),actorId:text("actor_id"),targetType:text("target_type").notNull(),targetId:text("target_id"),result:text("result").notNull().default("success"),metadata:jsonb("metadata").$type<Record<string,string|number|boolean>>().notNull().default({}),createdAt:timestamp("created_at",{withTimezone:true}).notNull().defaultNow(),
},t=>[index("audit_events_created_idx").on(t.createdAt),index("audit_events_target_idx").on(t.targetType,t.targetId)]);
export const adminLoginAttempts=pgTable("admin_login_attempts",{
 id:uuid("id").primaryKey().defaultRandom(),ipHash:text("ip_hash").notNull(),succeeded:boolean("succeeded").notNull().default(false),createdAt:timestamp("created_at",{withTimezone:true}).notNull().defaultNow(),
},t=>[index("admin_attempt_ip_time_idx").on(t.ipHash,t.createdAt)]);
export const managedTemplates=pgTable("managed_templates",{
 id:uuid("id").primaryKey().defaultRandom(),
 slug:text("slug"),
 title:text("title").notNull(),
 description:text("description").notNull().default(""),
 category:text("category").notNull().default("General"),
 intendedUse:text("intended_use").notNull().default(""),
 icon:text("icon").notNull().default("LayoutTemplate"),
 featured:boolean("featured").notNull().default(false),
 useCount:integer("use_count").notNull().default(0),
 status:text("status",{enum:formStatusEnum}).notNull().default("draft"),
 questions:jsonb("questions").$type<{type:QuestionType;title:string;description:string;required:boolean;options:string[];settings:QuestionSettings}[]>().notNull().default([]),
 settings:jsonb("settings").$type<Partial<FormSettings>>().notNull().default({}),
 requiredFeature:text("required_feature"),
 coverKey:text("cover_key"),
 createdAt:timestamp("created_at",{withTimezone:true}).notNull().defaultNow(),
 updatedAt:timestamp("updated_at",{withTimezone:true}).notNull().defaultNow(),
},t=>[
 index("managed_templates_status_idx").on(t.status),
 uniqueIndex("managed_templates_slug_unique").on(t.slug),
 index("managed_templates_featured_idx").on(t.featured),
]);
export const contactMessages=pgTable("contact_messages",{
 id:uuid("id").primaryKey().defaultRandom(),
 name:text("name").notNull(),
 email:text("email").notNull(),
 subject:text("subject").notNull(),
 message:text("message").notNull(),
 ipHash:text("ip_hash").notNull(),
 status:text("status",{enum:["new","read","archived"]}).notNull().default("new"),
 createdAt:timestamp("created_at",{withTimezone:true}).notNull().defaultNow(),
},t=>[index("contact_messages_created_idx").on(t.createdAt),index("contact_messages_status_idx").on(t.status)]);
export const platformSettings=pgTable("platform_settings",{
 key:text("key").primaryKey(),value:jsonb("value").$type<string|number|boolean>().notNull(),updatedAt:timestamp("updated_at",{withTimezone:true}).notNull().defaultNow(),
});

export const plans=pgTable("plans",{
 id:text("id").primaryKey(),limits:jsonb("limits").$type<PlanLimits>().notNull(),features:jsonb("features").$type<PlanFeatures>().notNull(),available:boolean("available").notNull().default(false),updatedAt:timestamp("updated_at",{withTimezone:true}).notNull().defaultNow()
});
export type PlanLimits={forms:number;publishedForms:number;questions:number;monthlyResponses:number;storedResponses:number;fileQuestions:number;fileBytes:number;storageBytes:number};
export type PlanFeatures={basicAnalytics:boolean;csvExport:boolean;advancedAnalytics:boolean;removeBranding:boolean;customThemes:boolean;teams:boolean};
