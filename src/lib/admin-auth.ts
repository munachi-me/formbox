import { cookies } from "next/headers";
import { createHash, timingSafeEqual } from "node:crypto";
import { SignJWT, jwtVerify } from "jose";
import { and, eq, gte, count } from "drizzle-orm";
import { db } from "@/db/client";
import { adminLoginAttempts } from "@/db/schema";
import { getEnv } from "./env";

const COOKIE="formbox_admin";
const MAX_AGE=8*60*60;
function config(){const e=getEnv();if(!e.ADMIN_USERNAME||!e.ADMIN_PASSWORD||!e.ADMIN_SESSION_SECRET)return null;return {username:e.ADMIN_USERNAME,password:e.ADMIN_PASSWORD,secret:new TextEncoder().encode(e.ADMIN_SESSION_SECRET)};}
export function adminConfigured(){return Boolean(config());}
const digest=(v:string)=>createHash("sha256").update(v).digest();
const same=(a:string,b:string)=>timingSafeEqual(digest(a),digest(b));
export async function adminSession(){const cfg=config();if(!cfg)return null;const token=(await cookies()).get(COOKIE)?.value;if(!token)return null;try{const {payload}=await jwtVerify(token,cfg.secret,{issuer:"formbox-admin",audience:"formbox-control"});if(typeof payload.sub!=="string"||!same(payload.sub,cfg.username)||!same(String(payload.version??""),digest(cfg.password).toString("hex")))return null;return cfg.username}catch{return null}}
export async function adminLogin(username:string,password:string,ip:string){const cfg=config();if(!cfg)return {ok:false,code:503} as const;const ipHash=digest(`${ip}:${cfg.secret.length}:${cfg.password}`).toString("hex");
 const [recent]=await db.select({n:count()}).from(adminLoginAttempts).where(and(eq(adminLoginAttempts.ipHash,ipHash),eq(adminLoginAttempts.succeeded,false),gte(adminLoginAttempts.createdAt,new Date(Date.now()-15*60_000))));if(Number(recent?.n??0)>=5)return {ok:false,code:429} as const;
 const ok=same(username,cfg.username)&&same(password,cfg.password);
 await db.insert(adminLoginAttempts).values({ipHash,succeeded:ok});
 if(!ok)return {ok:false,code:401} as const;
 const token=await new SignJWT({sub:cfg.username,version:digest(cfg.password).toString("hex")}).setProtectedHeader({alg:"HS256"}).setIssuer("formbox-admin").setAudience("formbox-control").setIssuedAt().setExpirationTime(`${MAX_AGE}s`).sign(cfg.secret);
 (await cookies()).set(COOKIE,token,{httpOnly:true,sameSite:"strict",secure:process.env.NODE_ENV==="production",path:"/",maxAge:MAX_AGE});return {ok:true,code:200} as const;
}
export async function adminLogout(){(await cookies()).delete(COOKIE)}
