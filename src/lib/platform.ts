import { db } from "@/db/client";
import { platformSettings } from "@/db/schema";
import { eq } from "drizzle-orm";
export async function platformValue<T extends string|number|boolean>(key:string,fallback:T):Promise<T>{const [row]=await db.select({value:platformSettings.value}).from(platformSettings).where(eq(platformSettings.key,key)).limit(1);return (row?.value??fallback) as T}

export async function getSettings(){
  const [registration_open,maintenance_mode,max_cover_bytes]=await Promise.all([
    platformValue("registration_open",true),
    platformValue("maintenance_mode",false),
    platformValue("max_cover_bytes",4*1024*1024),
  ]);
  return {registration_open,maintenance_mode,max_cover_bytes};
}
