import { z } from "zod";
import {
  questionTypeEnum,
  formStatusEnum,
  themePreferenceEnum,
  dateFormatEnum,
  formSortEnum,
  formsViewEnum,
  conditionOperatorEnum,
} from "@/db/schema";
import { isValidTimeZone } from "./preferences-shared";

export const registerSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Name must be at least 2 characters")
    .max(80),
  email: z.string().trim().email("Enter a valid email address").max(160),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(128)
    .regex(/[a-zA-Z]/, "Password must contain at least one letter")
    .regex(/[0-9]/, "Password must contain at least one number"),
});

export const loginSchema = z.object({
  email: z.string().trim().email("Enter a valid email address").max(160),
  password: z.string().min(1, "Password is required").max(128),
});

export const createFormSchema = z.object({
  title: z.string().trim().min(1, "Title is required").max(200),
  description: z.string().trim().max(2000).default(""),
});

export const updateFormSchema = z.object({
  title: z.string().trim().min(1, "Title is required").max(200).optional(),
  description: z.string().trim().max(2000).optional(),
  status: z.enum(formStatusEnum).optional(),
});

const hexColor = z.string().regex(/^#[0-9a-fA-F]{6}$/, "Use a six-digit hex colour");

export const formSettingsSchema = z.object({
  submitButtonText: z.string().trim().min(1).max(60),
  confirmationMessage: z.string().trim().min(1).max(1000),
  collectEmail: z.boolean(),
  allowMultipleSubmissions: z.boolean(),
  closed: z.boolean(),
  responseLimit: z.number().int().min(1).max(1_000_000).nullable(),
  logoUrl: z.string().trim().url("Enter a valid logo URL").max(1000).optional().or(z.literal("")),
  theme: z
    .object({
      accentColor: hexColor.optional(),
      backgroundColor: hexColor.optional(),
      textColor: hexColor.optional(),
      buttonColor: hexColor.optional(),
      fontFamily: z.enum(["sans", "serif", "mono"]).optional(),
      width: z.enum(["narrow", "default", "wide"]).optional(),
      layout: z.enum(["card", "plain"]).optional(),
    })
    .optional(),
  success: z
    .object({
      title: z.string().trim().max(120).optional(),
      message: z.string().trim().max(1000).optional(),
      redirectUrl: z.string().trim().url("Enter a valid redirect URL").max(1000).optional().or(z.literal("")),
    })
    .optional(),
  scheduledPublishAt: z.string().datetime({ offset: true }).nullable().optional(),
  scheduledCloseAt: z.string().datetime({ offset: true }).nullable().optional(),
});

const conditionRuleSchema = z.object({
  questionId: z.string().uuid(),
  operator: z.enum(conditionOperatorEnum),
  value: z.union([z.string().max(500), z.number(), z.boolean()]).optional(),
});

const questionConditionSchema = z.object({
  action: z.enum(["show", "hide"]),
  logic: z.enum(["all", "any"]),
  rules: z.array(conditionRuleSchema).max(10),
});

export const questionInputSchema = z.object({
  id: z.string().uuid().optional(),
  type: z.enum(questionTypeEnum),
  title: z.string().trim().min(1, "Question title is required").max(500),
  description: z.string().trim().max(1000).default(""),
  required: z.boolean(),
  options: z.array(z.string().trim().min(1).max(200)).max(50).default([]),
  settings: z
    .object({
      placeholder: z.string().max(200).optional(),
      defaultValue: z.string().max(2000).optional(),
      maxRating: z.number().int().min(2).max(10).optional(),
      minLabel: z.string().max(100).optional(),
      maxLabel: z.string().max(100).optional(),
      scaleMin: z.number().int().min(1).max(10).optional(),
      scaleMax: z.number().int().min(2).max(10).optional(),
    })
    .default({}),
  page: z.number().int().min(0).max(49).default(0),
  conditional: questionConditionSchema.nullable().optional(),
  position: z.number().int().min(0),
});

export const builderPageSchema = z.object({
  title: z.string().trim().max(120).default(""),
  description: z.string().trim().max(500).default(""),
  position: z.number().int().min(0).max(49),
});

export const builderSaveSchema = z.object({
  title: z.string().trim().min(1, "Title is required").max(200),
  description: z.string().trim().max(2000).default(""),
  settings: formSettingsSchema,
  pages: z.array(builderPageSchema).min(1).max(50).optional(),
  questions: z.array(questionInputSchema).max(200),
});

export const submitResponseSchema = z.object({
  answers: z
    .array(
      z.object({
        questionId: z.string().uuid(),
        value: z.union([
          z.string().max(5000),
          z.array(z.string().max(500)).max(50),
          z.number(),
          z.boolean(),
          z.null(),
        ]),
      })
    )
    .max(200),
  respondentEmail: z
    .string()
    .trim()
    .email("Enter a valid email address")
    .max(160)
    .optional()
    .or(z.literal("")),
  visitorId: z.string().trim().min(8).max(80).optional(),
  startedAt: z.string().datetime({ offset: true }).optional(),
});

export const formEventSchema = z.object({
  visitorId: z.string().trim().min(8).max(80),
  eventType: z.enum(["view", "start"]),
});

export const contactSchema = z.object({
  name: z.string().trim().min(2, "Enter your name").max(100),
  email: z.string().trim().email("Enter a valid email address").max(160),
  subject: z.string().trim().min(3, "Enter a subject").max(160),
  message: z.string().trim().min(20, "Please add a little more detail").max(4000),
  website: z.string().max(0).optional().or(z.literal("")),
});

export const updateProfileSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(80),
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, "Current password is required"),
  newPassword: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(128)
    .regex(/[a-zA-Z]/, "Password must contain at least one letter")
    .regex(/[0-9]/, "Password must contain at least one number"),
});

export const accountProfileSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(80),
});

export const accountPasswordSchema = changePasswordSchema;

export const preferencesPatchSchema = z
  .object({
    theme: z.enum(themePreferenceEnum).optional(),
    timezone: z.string().refine(isValidTimeZone, "Choose a valid IANA timezone").optional(),
    dateFormat: z.enum(dateFormatEnum).optional(),
    defaultFormSort: z.enum(formSortEnum).optional(),
    defaultFormsView: z.enum(formsViewEnum).optional(),
    notifyResponses: z.boolean().optional(),
    notifyUsage: z.boolean().optional(),
    notifySecurity: z.boolean().optional(),
  })
  .refine((value) => Object.keys(value).length > 0, "No preference changes supplied");

export const accountDeleteSchema = z.object({
  currentPassword: z.string().min(1, "Current password is required").max(128),
  confirmation: z.literal("DELETE", { errorMap: () => ({ message: "Type DELETE to confirm" }) }),
});

export const sessionRevokeSchema = z
  .object({
    sessionId: z.string().uuid().optional(),
    all: z.boolean().optional(),
  })
  .refine((value) => Boolean(value.sessionId) !== Boolean(value.all), "Choose one session action");
