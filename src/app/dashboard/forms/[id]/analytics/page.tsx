import { notFound } from "next/navigation";
import { eq,asc } from "drizzle-orm";
import { db } from "@/db/client";
import { questions,responses,answers } from "@/db/schema";
import { ownedForm,safeId } from "@/lib/api";
import { AnalyticsView,type Insight } from "@/components/AnalyticsView";
export default async function AnalyticsPage({params}:{params:Promise<{id:string}>}){const {id}=await params;if(!safeId(id))notFound();const form=await ownedForm(id);if(!form)notFound();const qs=await db.select().from(questions).where(eq(questions.formId,id)).orderBy(asc(questions.position));const rs=await db.select().from(responses).where(eq(responses.formId,id));const as=await db.select().from(answers);const ids=new Set(rs.map(r=>r.id));const matched=as.filter(a=>ids.has(a.responseId));const days=new Map<string,number>();for(const r of rs){const d=r.submittedAt.toISOString().slice(0,10);days.set(d,(days.get(d)??0)+1);}const insights:Insight[]=qs.map(q=>{const vals=matched.filter(a=>a.questionId===q.id&&a.answerValue!==null&&a.answerValue!=="").map(a=>a.answerValue);const dist=new Map<string,number>();let sum=0,n=0;for(const v of vals){if(typeof v==="number"){sum+=v;n++;}if(Array.isArray(v)){for(const x of v)dist.set(x,(dist.get(x)??0)+1);}else if(typeof v==="string"||typeof v==="boolean"){const key=typeof v==="boolean"?(v?"Yes":"No"):v;dist.set(key,(dist.get(key)??0)+1);}}return{id:q.id,title:q.title,type:q.type,answered:vals.length,average:n?Math.round(sum/n*10)/10:null,distribution:[...dist.entries()].sort((a,b)=>b[1]-a[1]).slice(0,12).map(([name,value])=>({name,value}))}});return <AnalyticsView form={form} total={rs.length} trends={[...days].map(([date,count])=>({date,count}))} insights={insights}/>}

export const metadata = { title: "Form analytics" };
