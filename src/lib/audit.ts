import { db } from "@/db/client";
import { auditEvents } from "@/db/schema";
export async function audit(eventType:string,actorType:"admin"|"creator"|"respondent",actorId:string|null,targetType:string,targetId:string|null,metadata:Record<string,string|number|boolean>={},result="success"){
 try{await db.insert(auditEvents).values({eventType,actorType,actorId,targetType,targetId,metadata,result})}catch(e){console.error("Audit persistence failed",e instanceof Error?e.name:"unknown");throw e}
}
