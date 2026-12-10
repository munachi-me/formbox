import { adminSession } from "./admin-auth";
import { fail,sameOrigin } from "./api";
export async function adminGuard(req:Request,mutate=false){if(mutate&&!sameOrigin(req))return {name:null,error:fail("Invalid origin",403)};const name=await adminSession();return {name,error:name?null:fail("Unauthorized",401)}}
