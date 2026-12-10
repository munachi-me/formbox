import { eq } from "drizzle-orm";
import { db } from "@/db/client";
import { forms } from "@/db/schema";
import { fail, errorResponse } from "@/lib/api";
import { readCover } from "@/lib/storage";
export async function GET(_req:Request,{params}:{params:Promise<{slug:string}>}){
 try{const {slug}=await params;const [form]=await db.select().from(forms).where(eq(forms.slug,slug)).limit(1);if(!form||form.status!=="published"||!form.coverKey)return fail("Not found",404);
 const image=await readCover(form.coverKey);if(!image.Body)return fail("Not found",404);
 return new Response(Buffer.from(await image.Body.transformToByteArray()),{headers:{"Content-Type":form.coverMime??"image/jpeg","Cache-Control":"public, max-age=300","X-Content-Type-Options":"nosniff"}});
 }catch(e){return errorResponse(e);}
}
