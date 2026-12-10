import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { getEnv } from "@/lib/env";
import { fail, sameOrigin } from "@/lib/api";
import { questionTypeEnum } from "@/db/schema";

const requestSchema=z.object({prompt:z.string().trim().min(15).max(1200)});
const generated=z.object({
 title:z.string().trim().min(1).max(200),description:z.string().trim().max(2000),
 questions:z.array(z.object({type:z.enum(questionTypeEnum),title:z.string().trim().min(1).max(500),description:z.string().trim().max(1000).default(""),required:z.boolean(),options:z.array(z.string().trim().min(1).max(200)).max(20).default([])})).min(1).max(20)
});
export async function POST(req:Request){
 if(!sameOrigin(req))return fail("Invalid origin",403);const user=await getCurrentUser();if(!user)return fail("Unauthorized",401);
 const env=getEnv();if(!env.NEON_AI_GATEWAY_BASE_URL||!env.NEON_AI_GATEWAY_TOKEN)return fail("AI assistance is not configured",503);
 try{const {prompt}=requestSchema.parse(await req.json());
  const response=await fetch(`${env.NEON_AI_GATEWAY_BASE_URL.replace(/\/$/,"")}/v1/chat/completions`,{
   method:"POST",headers:{Authorization:`Bearer ${env.NEON_AI_GATEWAY_TOKEN}`,"Content-Type":"application/json"},
   body:JSON.stringify({model:"gpt-5-mini",messages:[{role:"system",content:`You design concise, useful forms. Return ONLY valid JSON with title, description and questions. Each question must have type, title, description, required, options. Allowed types: ${questionTypeEnum.join(", ")}. Use options for choice/dropdown questions. Do not include file uploads, personal secrets, or extraneous prose.`},{role:"user",content:prompt}],max_tokens:1400,temperature:0.4}),signal:AbortSignal.timeout(25000)
  });
  if(!response.ok)return fail(response.status===401||response.status===403?"AI Gateway credentials are not authorized":response.status===429?"AI Gateway rate limit reached":"AI Gateway is temporarily unavailable",503);
  const raw=await response.json();const text=raw?.choices?.[0]?.message?.content;
  if(typeof text!=="string")return fail("AI did not return a usable form",502);
  const cleaned=text.trim().replace(/^```(?:json)?\s*/i,"").replace(/\s*```$/,"");
  let parsed:unknown;try{parsed=JSON.parse(cleaned)}catch{return fail("AI returned invalid JSON; please try again",502)}
  const result=generated.safeParse(parsed);if(!result.success)return fail("AI returned an incomplete form; please try again",502);
  // Return a draft only. Never persist AI output without explicit user review.
  return NextResponse.json({draft:result.data});
 }catch(e){if(e instanceof z.ZodError)return fail(e.issues[0]?.message??"Invalid request");if(e instanceof Error&&e.name==="TimeoutError")return fail("AI Gateway timed out",504);return fail("Could not generate a form",503)}
}
