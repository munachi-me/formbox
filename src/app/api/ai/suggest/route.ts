import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { getEnv } from "@/lib/env";
import { fail, sameOrigin } from "@/lib/api";
const input=z.object({mode:z.enum(["wording","options","description","questions","redundancy"]),title:z.string().trim().min(1).max(200),questions:z.array(z.string().max(500)).max(30).default([])});
const output=z.object({suggestion:z.string().trim().max(2000),options:z.array(z.string().trim().min(1).max(200)).max(12).default([])});
export async function POST(req:Request){
 if(!sameOrigin(req))return fail("Invalid origin",403);if(!await getCurrentUser())return fail("Unauthorized",401);
 const env=getEnv();if(!env.NEON_AI_GATEWAY_BASE_URL||!env.NEON_AI_GATEWAY_TOKEN)return fail("AI assistance unavailable",503);
 try{const data=input.parse(await req.json());const tasks={wording:"Improve this question's clarity and neutrality. Return the revised question in suggestion.",options:"Suggest 3–7 relevant, mutually exclusive answer choices in options. Use suggestion for a brief explanation.",description:"Write a concise helpful form description in suggestion.",questions:"Suggest useful additional questions in options. Use suggestion for a brief explanation.",redundancy:"Identify potentially redundant questions in suggestion; do not remove anything."};
 const r=await fetch(`${env.NEON_AI_GATEWAY_BASE_URL.replace(/\/$/,"")}/v1/chat/completions`,{method:"POST",headers:{Authorization:`Bearer ${env.NEON_AI_GATEWAY_TOKEN}`,"Content-Type":"application/json"},body:JSON.stringify({model:"gpt-5-mini",messages:[{role:"system",content:`Return only JSON {"suggestion":string,"options":string[]}. ${tasks[data.mode]} Never include personal data.`},{role:"user",content:JSON.stringify({form:data.title,questions:data.questions})}],max_tokens:450}),signal:AbortSignal.timeout(20000)});
 if(!r.ok)return fail(r.status===401||r.status===403?"AI Gateway credentials are not authorized":"AI Gateway unavailable",503);
 const raw=await r.json(),text=raw?.choices?.[0]?.message?.content;if(typeof text!=="string")return fail("Invalid AI response",502);
 const parsed=output.safeParse(JSON.parse(text.trim().replace(/^```(?:json)?\s*/i,"").replace(/\s*```$/, "")));if(!parsed.success)return fail("Invalid AI suggestion",502);return NextResponse.json(parsed.data);
 }catch(e){if(e instanceof z.ZodError)return fail(e.issues[0]?.message??"Invalid input");return fail("Could not generate a suggestion",503)}
}
