import Link from "next/link";
import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { db } from "@/db/client";
import { responses,forms,users,answers } from "@/db/schema";
import { safeId } from "@/lib/api";
import { formatDateTime } from "@/lib/utils";
import { displayAnswer } from "@/lib/answers";
import { AdminDeleteResponse } from "@/components/admin/AdminDeleteResponse";
export default async function ResponseDetail({params}:{params:Promise<{responseId:string}>}){const {responseId:id}=await params;if(!safeId(id))notFound();const [r]=await db.select().from(responses).where(eq(responses.id,id));if(!r)notFound();const [f]=await db.select().from(forms).where(eq(forms.id,r.formId)),[owner]=f?await db.select({name:users.name,email:users.email}).from(users).where(eq(users.id,f.ownerId)):[];const as=await db.select().from(answers).where(eq(answers.responseId,id));return <div className="max-w-3xl"><Link href="/admin/responses" className="text-xs text-brand-600">← All responses</Link><h1 className="mt-4 text-2xl font-semibold">Response {id.slice(0,8)}</h1><p className="mt-2 text-xs text-zinc-500">Submitted {formatDateTime(r.submittedAt)}</p><div className="mt-6 rounded-lg border border-zinc-200 bg-white p-5 text-xs dark:border-zinc-800 dark:bg-zinc-900"><p>Form: {f?<Link className="text-brand-600" href={`/admin/forms/${f.id}`}>{f.title}</Link>:"Deleted"}</p><p className="mt-2">Owner: {owner?.email??"Unknown"} · Respondent: {r.respondentEmail??"Anonymous"}</p></div><div className="mt-5 divide-y divide-zinc-100 rounded-lg border border-zinc-200 bg-white px-5 dark:divide-zinc-800 dark:border-zinc-800 dark:bg-zinc-900">{as.map(a=><div key={a.id} className="py-4"><p className="text-xs text-zinc-500">{a.questionSnapshot.title} · {a.questionSnapshot.type}</p><p className="mt-1 whitespace-pre-wrap text-sm">{displayAnswer(a.answerValue)}</p></div>)}</div><div className="mt-5"><AdminDeleteResponse id={id}/></div></div>}
