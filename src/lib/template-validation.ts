import { z } from "zod";
import { questionInputSchema } from "./validation";
export const templateSchema=z.object({title:z.string().trim().min(2).max(200),description:z.string().trim().max(2000).default(""),category:z.string().trim().min(1).max(60),status:z.enum(["draft","published","archived"]).default("draft"),questions:z.array(questionInputSchema.omit({position:true,id:true})).min(1).max(40)});
