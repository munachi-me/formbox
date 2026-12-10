import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { usageFor } from "@/lib/usage";
import { fail,errorResponse } from "@/lib/api";
export async function GET(){const user=await getCurrentUser();if(!user)return fail("Unauthorized",401);try{return NextResponse.json(await usageFor(user.id),{headers:{"Cache-Control":"private, no-store"}})}catch(e){return errorResponse(e)}}
