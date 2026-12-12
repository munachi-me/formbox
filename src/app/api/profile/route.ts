import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db/client";
import { users } from "@/db/schema";
import { getCurrentUser, hashPassword, verifyPassword } from "@/lib/auth";
import { updateProfileSchema, changePasswordSchema } from "@/lib/validation";
import { audit } from "@/lib/audit";
import { fail, errorResponse, sameOrigin } from "@/lib/api";
export async function PATCH(req:Request) {
  if(!sameOrigin(req)) return fail("Invalid origin",403);
  const user=await getCurrentUser(); if(!user) return fail("Unauthorized",401);
  try { const body=await req.json();
    if(body.currentPassword!==undefined) { const data=changePasswordSchema.parse(body); if(!await verifyPassword(data.currentPassword,user.passwordHash)) return fail("Current password is incorrect",400);
      await db.update(users).set({passwordHash:await hashPassword(data.newPassword),updatedAt:new Date()}).where(eq(users.id,user.id));
    } else { const data=updateProfileSchema.parse(body); await db.update(users).set({name:data.name,updatedAt:new Date()}).where(eq(users.id,user.id)); }
    await audit(body.currentPassword!==undefined?"creator.password_changed":"creator.profile_updated","creator",user.id,"creator",user.id);
    return NextResponse.json({ok:true});
  } catch(e){return errorResponse(e);}
}
