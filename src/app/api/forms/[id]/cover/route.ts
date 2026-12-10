import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db/client";
import { forms } from "@/db/schema";
import { fail, ownedForm, safeId, sameOrigin, errorResponse } from "@/lib/api";
import { MAX_COVER_SIZE, COVER_TYPES, saveCover, readCover, removeCover } from "@/lib/storage";
import { lockedUsage,usageFor } from "@/lib/usage";
import { platformValue } from "@/lib/platform";
import { integrationsConfigured } from "@/lib/env";
const getId=async(ctx:{params:Promise<{id:string}>})=>(await ctx.params).id;
export async function POST(req:Request,ctx:{params:Promise<{id:string}>}){
 if(!sameOrigin(req))return fail("Invalid origin",403);const id=await getId(ctx);if(!safeId(id))return fail("Not found",404);
 try{const form=await ownedForm(id);if(!form)return fail("Not found",404);if(!integrationsConfigured().objectStorage)return fail("Storage is unavailable",503);
  if(Number(req.headers.get("content-length")??0)>MAX_COVER_SIZE+100_000)return fail("Image must be under 4 MB",413);
  const payload=await req.formData();const file=payload.get("file");if(!(file instanceof File))return fail("Choose an image");if(!COVER_TYPES[file.type]||file.size>Math.min(MAX_COVER_SIZE,await platformValue("max_cover_bytes",MAX_COVER_SIZE))||!file.size)return fail("Choose a PNG, JPEG or WebP image under 4 MB");
  const usage=await usageFor(form.ownerId);
  if(usage.usage.storageBytes-(form.coverSize??0)+file.size>usage.limits.storageBytes)return fail("Account storage limit reached. See /pricing; subscriptions are coming soon.",403);
  if(file.size>usage.limits.fileBytes)return fail("File exceeds your plan upload limit",413);
  const key=await saveCover(form.ownerId,id,new Uint8Array(await file.arrayBuffer()),file.type);
  try{const result=await db.transaction(async tx=>{
   const quota=await lockedUsage(tx,form.ownerId);
   const [storage]=await tx.select({bytes:(await import("drizzle-orm")).sql<number>`coalesce(sum(${forms.coverSize}),0)::bigint`}).from(forms).where(eq(forms.ownerId,form.ownerId));
   const [current]=await tx.select({coverSize:forms.coverSize}).from(forms).where(eq(forms.id,id));
   if(Number(storage.bytes)-(current?.coverSize??0)+file.size>quota.limits.storageBytes)return false;
   await tx.update(forms).set({coverKey:key,coverMime:file.type,coverSize:file.size,updatedAt:new Date()}).where(eq(forms.id,id));return true;
  });if(!result){await removeCover(key).catch(()=>{});return fail("Account storage limit reached",403)}}catch(e){await removeCover(key).catch(()=>{});throw e;}
  if(form.coverKey)await removeCover(form.coverKey).catch(()=>{});
  return NextResponse.json({ok:true,coverUrl:`/api/forms/${id}/cover`});
 }catch(e){if(e instanceof Error&&e.message==="Invalid image contents")return fail(e.message);return errorResponse(e);}
}
export async function GET(_req:Request,ctx:{params:Promise<{id:string}>}){
 const id=await getId(ctx);if(!safeId(id))return fail("Not found",404);try{const form=await ownedForm(id);if(!form)return fail("Not found",404);if(!form.coverKey)return fail("No image",404);
 const image=await readCover(form.coverKey);if(!image.Body)return fail("No image",404);
 return new Response(Buffer.from(await image.Body.transformToByteArray()),{headers:{"Content-Type":form.coverMime??"image/jpeg","Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff"}});
 }catch(e){return errorResponse(e);}
}
export async function DELETE(req:Request,ctx:{params:Promise<{id:string}>}){
 if(!sameOrigin(req))return fail("Invalid origin",403);const id=await getId(ctx);if(!safeId(id))return fail("Not found",404);
 try{const form=await ownedForm(id);if(!form)return fail("Not found",404);if(form.coverKey){await db.update(forms).set({coverKey:null,coverMime:null,coverSize:null,updatedAt:new Date()}).where(eq(forms.id,id));await removeCover(form.coverKey).catch(()=>{});}return NextResponse.json({ok:true});}catch(e){return errorResponse(e);}
}
