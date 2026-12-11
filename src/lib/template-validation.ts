import { z } from "zod";
import { formSettingsSchema, questionInputSchema } from "./validation";
export const templateSchema=z.object({
  title:z.string().trim().min(2).max(200),
  description:z.string().trim().max(2000).default(""),
  category:z.string().trim().min(1).max(60),
  intendedUse:z.string().trim().max(300).default(""),
  icon:z.string().trim().max(60).default("LayoutTemplate"),
  featured:z.boolean().default(false),
  status:z.enum(["draft","published","archived"]).default("draft"),
  settings:formSettingsSchema.partial().default({}),
  requiredFeature:z.enum(["basicAnalytics","csvExport","advancedAnalytics","removeBranding","customThemes","teams"]).nullable().optional(),
  questions:z.array(questionInputSchema.omit({position:true,id:true})).min(1).max(40),
});
