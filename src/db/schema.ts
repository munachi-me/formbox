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
});

export const formStatusEnum = ["draft", "published", "archived"] as const;
export type FormStatus = (typeof formStatusEnum)[number];

export interface FormSettings {
  submitButtonText: string;
  confirmationMessage: string;
  collectEmail: boolean;
  allowMultipleSubmissions: boolean;
  closed: boolean;
  responseLimit: number | null;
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
  },
  (t) => [
    index("responses_form_idx").on(t.formId),
    index("responses_form_submitted_idx").on(t.formId, t.submittedAt),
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
  ]
);

export type User = typeof users.$inferSelect;
export type NewUser = typeof users.$inferInsert;
export type Form = typeof forms.$inferSelect;
export type NewForm = typeof forms.$inferInsert;
export type Question = typeof questions.$inferSelect;
export type NewQuestion = typeof questions.$inferInsert;
export type Response = typeof responses.$inferSelect;
export type NewResponse = typeof responses.$inferInsert;
export type Answer = typeof answers.$inferSelect;
export type NewAnswer = typeof answers.$inferInsert;
