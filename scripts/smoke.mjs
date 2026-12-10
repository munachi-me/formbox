/**
 * Full-stack smoke test against a running FormBox server.
 * Usage: npm run db:migrate && npm run dev (in another terminal)
 *        npm run test:smoke
 * Creates temporary test accounts and forms, then deletes their forms.
 */
import assert from "node:assert/strict";
const base=process.env.SMOKE_URL??"http://localhost:3000";
const unique=Date.now();
let passed=0;
const ok=(condition,message)=>{assert.ok(condition,message);console.log(`✓ ${message}`);passed++;};
async function request(path,{method="GET",body,cookie}={}){
 const res=await fetch(base+path,{method,headers:{...(body?{"Content-Type":"application/json"}:{}),...(cookie?{Cookie:cookie}:{})},body:body?JSON.stringify(body):undefined,redirect:"manual"});
 let data;try{data=await res.json()}catch{data=null}
 return {status:res.status,data,cookie:res.headers.get("set-cookie")?.split(";")[0]};
}
const user={name:"Smoke Tester",email:`smoke-${unique}@example.com`,password:"SecurePassword123"};
const other={name:"Other Tester",email:`smoke-other-${unique}@example.com`,password:"SecurePassword123"};
try {
 let r=await request("/dashboard");ok(r.status===307,"Unauthorized dashboard access redirects");
 r=await request("/api/forms");ok(r.status===401,"Private forms endpoint rejects visitors");
 r=await request("/api/ai/form",{method:"POST",body:{prompt:"Create a contact form with name and email"}});ok(r.status===401,"AI endpoint rejects visitors");
 r=await request("/api/auth/register",{method:"POST",body:user});ok(r.status===201&&!!r.cookie,"Registration creates a session");const session=r.cookie;
 r=await request("/api/auth/register",{method:"POST",body:user});ok(r.status===409,"Duplicate email is rejected");
 r=await request("/api/auth/login",{method:"POST",body:{email:user.email,password:user.password}});ok(r.status===200,"Login works");
 r=await request("/api/usage",{cookie:session});ok(r.status===200&&r.data.plan==="free"&&r.data.usage.forms===0,"Account usage works on hosted PostgreSQL");
 for(const path of ["/dashboard","/dashboard/forms","/dashboard/templates","/dashboard/analytics","/dashboard/settings"]){
   const page=await fetch(base+path,{headers:{Cookie:session},redirect:"manual"});
   const html=await page.text();
   ok(page.status===200&&!html.includes("This page is temporarily unavailable")&&!html.includes("Something went wrong"),`Authenticated page renders: ${path}`);
 }
 r=await request("/api/auth/register",{method:"POST",body:other});ok(r.status===201,"Second user registers");const otherSession=r.cookie;
 r=await request("/api/forms",{method:"POST",cookie:session,body:{title:"Smoke survey",description:"E2E test"}});ok(r.status===201,"Form creation works");const {id,slug}=r.data.form;
 r=await request(`/api/forms/${id}`,{cookie:otherSession});ok(r.status===404,"Other user cannot read form");
 r=await request(`/api/forms/${id}`,{method:"PATCH",cookie:otherSession,body:{title:"Hacked"}});ok(r.status===404,"Other user cannot edit form");
 r=await request(`/api/forms/${id}/responses`,{cookie:otherSession});ok(r.status===404,"Other user cannot read responses");
 const settings={submitButtonText:"Send",confirmationMessage:"Thanks!",collectEmail:false,allowMultipleSubmissions:true,closed:false,responseLimit:1};
 const q={type:"short_text",title:"Your name",description:"",required:true,options:[],settings:{},position:0};
 r=await request(`/api/forms/${id}`,{method:"PATCH",cookie:session,body:{title:"Updated smoke survey",description:"Edited",settings,questions:[q]}});ok(r.status===200&&r.data.questions.length===1,"Form builder saves questions");const qid=r.data.questions[0].id;
 for(const path of [`/dashboard/forms/${id}/builder`,`/dashboard/forms/${id}/preview`,`/dashboard/forms/${id}/responses`,`/dashboard/forms/${id}/analytics`]){
   const page=await fetch(base+path,{headers:{Cookie:session},redirect:"manual"});
   const html=await page.text();
   ok(page.status===200&&!html.includes("This page is temporarily unavailable")&&!html.includes("Something went wrong"),`Form page renders: ${path.split("/").pop()}`);
 }
 r=await request(`/api/forms/${id}`,{method:"PATCH",cookie:session,body:{status:"published"}});ok(r.status===200&&r.data.form.status==="published","Form publishes");
 r=await request(`/api/public/${slug}/submit`,{method:"POST",body:{answers:[]}});ok(r.status===400,"Required field is enforced");
 r=await request(`/api/public/${slug}/submit`,{method:"POST",body:{answers:[{questionId:qid,value:"Alice"}]}});ok(r.status===201,"Public submission persists");
 r=await request(`/api/public/${slug}/submit`,{method:"POST",body:{answers:[{questionId:qid,value:"Bob"}]}});ok(r.status===403,"Response limit is enforced");
 r=await request(`/api/forms/${id}/responses`,{cookie:session});ok(r.status===200&&r.data.total===1&&r.data.responses[0].answers[0].answerValue==="Alice","Owner reads persisted answers");const responseId=r.data.responses[0].id;
 r=await request(`/api/forms/${id}/analytics`,{cookie:session});ok(r.status===200&&r.data.total===1,"Analytics use actual submissions");
 r=await request(`/api/forms/${id}/duplicate`,{method:"POST",cookie:session});ok(r.status===201&&r.data.form.status==="draft","Duplication creates a draft");const duplicateId=r.data.form.id;
 r=await request(`/api/forms/${id}`,{method:"PATCH",cookie:session,body:{status:"draft"}});ok(r.status===200&&r.data.form.status==="draft","Form unpublishes");
 r=await request(`/api/forms/${id}`,{method:"PATCH",cookie:session,body:{status:"archived"}});ok(r.status===200&&r.data.form.status==="archived","Form archives");
 r=await request(`/api/forms/${id}`,{method:"PATCH",cookie:session,body:{status:"draft"}});ok(r.status===200&&r.data.form.status==="draft","Archived form restores to draft");
 r=await request(`/api/forms/${id}/responses/${responseId}`,{method:"DELETE",cookie:otherSession});ok(r.status===404,"Other user cannot delete responses");
 r=await request(`/api/forms/${id}/responses/${responseId}`,{method:"DELETE",cookie:session});ok(r.status===200,"Owner deletes individual response");
 r=await request(`/api/forms/${id}`,{method:"DELETE",cookie:session});ok(r.status===200,"Form deletes with responses");
 r=await request(`/api/forms/${duplicateId}`,{method:"DELETE",cookie:session});ok(r.status===200,"Duplicate deletes");
 r=await request("/api/auth/logout",{method:"POST",cookie:session});ok(r.status===200,"Logout works");
 console.log(`\n${passed} full-stack checks passed.`);
}catch(e){console.error("Smoke test failed:",e);process.exitCode=1;}
finally {
  // Clean up test accounts (and their forms/responses via FK cascades).
  // This lets the smoke suite run safely against a configured Neon database.
  try {
    const nextEnv = await import("@next/env");
    nextEnv.default.loadEnvConfig(process.cwd());
    if (process.env.DATABASE_URL && process.env.FORMBOX_LOCAL_TEST !== "1") {
      const { default: postgres } = await import("postgres");
      const sql = postgres(process.env.DATABASE_URL, { prepare: false });
      try { await sql`delete from users where email = ${user.email} or email = ${other.email}`; }
      finally { await sql.end(); }
      console.log("Smoke test accounts removed.");
    }
  } catch (error) { console.error("Smoke-test cleanup failed:", error); process.exitCode=1; }
}
