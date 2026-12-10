import { db } from "@/db/client";
import { platformSettings } from "@/db/schema";
import { SettingsManager } from "@/components/admin/SettingsManager";
export default async function Settings(){const rows=await db.select().from(platformSettings),v=(key:string,fallback:string|number|boolean)=>rows.find(x=>x.key===key)?.value??fallback;return <SettingsManager initial={{registration_open:Boolean(v("registration_open",true)),maintenance_mode:Boolean(v("maintenance_mode",false)),max_cover_bytes:Number(v("max_cover_bytes",4194304))}}/>}
