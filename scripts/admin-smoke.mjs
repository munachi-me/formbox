import assert from "node:assert/strict";
const base=process.env.SMOKE_URL??"http://localhost:3000";let n=0;
function ok(value,title){assert.ok(value,title);console.log(`✓ ${title}`);n++}
async function req(path,{method="GET",body,cookie}={}){const r=await fetch(base+path,{method,headers:{...(body?{"Content-Type":"application/json"}:{}),...(cookie?{Cookie:cookie}:{})},body:body?JSON.stringify(body):undefined,redirect:"manual"});let data;try{data=await r.json()}catch{data=null}return{status:r.status,data,cookie:r.headers.get("set-cookie")?.split(";")[0]}}
if(!process.env.ADMIN_USERNAME||!process.env.ADMIN_PASSWORD)throw new Error("Set test ADMIN_USERNAME and ADMIN_PASSWORD in the shell");
const email=`admin-smoke-${Date.now()}@example.com`;let creatorId,formId,templateId,session;
try{
 let r=await req("/admin");ok(r.status===307,"Anonymous admin page redirects");
 r=await req("/api/admin/forms/00000000-0000-4000-8000-000000000000",{method:"DELETE"});ok(r.status===401,"Anonymous admin mutation denied");
 r=await req("/api/admin/login",{method:"POST",body:{username:process.env.ADMIN_USERNAME,password:"wrong"}});ok(r.status===401,"Invalid admin credentials rejected");
 r=await req("/api/admin/login",{method:"POST",body:{username:process.env.ADMIN_USERNAME,password:process.env.ADMIN_PASSWORD}});ok(r.status===200&&r.cookie,"Admin logs in independently");const admin=r.cookie;
 r=await req("/api/auth/register",{method:"POST",body:{name:"Admin Smoke",email,password:"CreatorPassword42"}});ok(r.status===201,"Ordinary creator registered");creatorId=r.data.user.id;session=r.cookie;
 r=await req(`/api/admin/creators/${creatorId}`,{method:"PATCH",cookie:session,body:{suspended:true}});ok(r.status===401,"Creator cannot access admin API");
 r=await req(`/api/admin/creators/${creatorId}`,{method:"PATCH",cookie:admin,body:{suspended:true}});ok(r.status===200&&r.data.creator.suspendedAt,"Admin suspends creator");
 r=await req("/api/auth/me",{cookie:session});ok(r.status===401,"Suspended creator session is invalidated");
 r=await req("/api/auth/login",{method:"POST",body:{email,password:"CreatorPassword42"}});ok(r.status===401,"Suspended creator cannot log in");
 r=await req(`/api/admin/creators/${creatorId}`,{method:"PATCH",cookie:admin,body:{suspended:false,name:"Restored Creator"}});ok(r.status===200&&!r.data.creator.suspendedAt,"Admin reactivates and edits creator");
 r=await req("/api/auth/login",{method:"POST",body:{email,password:"CreatorPassword42"}});ok(r.status===200,"Reactivated creator can log in");session=r.cookie;
 r=await req("/api/forms",{method:"POST",cookie:session,body:{title:"Admin test form",description:""}});ok(r.status===201,"Creator creates form");formId=r.data.form.id;
 r=await req(`/api/admin/forms/${formId}`,{method:"PATCH",cookie:admin,body:{title:"Moderated form",status:"published"}});ok(r.status===400,"Admin cannot publish empty form");
 r=await req(`/api/forms/${formId}`,{method:"PATCH",cookie:session,body:{title:"Form",description:"",settings:{submitButtonText:"Submit",confirmationMessage:"Thanks",collectEmail:false,allowMultipleSubmissions:true,closed:false,responseLimit:null},questions:[{type:"short_text",title:"Name",description:"",required:true,options:[],settings:{},position:0}]}});ok(r.status===200,"Form question saved");
 r=await req(`/api/admin/forms/${formId}`,{method:"PATCH",cookie:admin,body:{title:"Moderated form",status:"published"}});ok(r.status===200&&r.data.form.status==="published","Admin publishes form");
 const settings=(registration_open,maintenance_mode)=>({registration_open,maintenance_mode,max_cover_bytes:4194304});
 r=await req("/api/admin/settings",{method:"PATCH",cookie:admin,body:settings(false,false)});ok(r.status===200,"Admin closes registration");
 r=await req("/api/auth/register",{method:"POST",body:{name:"Blocked",email:`blocked-${Date.now()}@example.com`,password:"BlockedPass123"}});ok(r.status===403,"Closed registration rejects signups");
 r=await req("/api/admin/settings",{method:"PATCH",cookie:admin,body:settings(true,true)});ok(r.status===200,"Admin enables maintenance mode");
 const [questionId]=[ (await req(`/api/forms/${formId}`,{cookie:session})).data.questions[0].id ];
 const slug=(await req(`/api/forms/${formId}`,{cookie:session})).data.form.slug;
 r=await req(`/api/public/${slug}/submit`,{method:"POST",body:{answers:[{questionId,value:"Sample"}]}});ok(r.status===503,"Maintenance mode blocks public submissions");
 r=await req("/api/admin/settings",{method:"PATCH",cookie:admin,body:settings(true,false)});ok(r.status===200,"Admin restores normal operation");
 r=await req(`/api/public/${slug}/submit`,{method:"POST",body:{answers:[{questionId,value:"Sample"}]}});ok(r.status===201,"Public submission resumes");
 const responseId=(await req(`/api/forms/${formId}/responses`,{cookie:session})).data.responses[0].id;
 r=await req(`/api/admin/responses/${responseId}`,{method:"DELETE",cookie:session});ok(r.status===401,"Creator cannot delete through admin API");
 r=await req(`/api/admin/responses/${responseId}`,{method:"DELETE",cookie:admin});ok(r.status===200,"Admin deletes global response");
 r=await req(`/api/admin/forms/${formId}`,{method:"POST",cookie:admin});ok(r.status===201&&r.data.form.ownerId===creatorId,"Admin duplicate preserves owner");const copyId=r.data.form.id;
 r=await req(`/api/admin/forms/${copyId}`,{method:"DELETE",cookie:admin});ok(r.status===200,"Admin deletes duplicated form");
 const template={title:"Admin test template",description:"A template",category:"Tests",status:"published",questions:[{type:"email",title:"Email",description:"",required:true,options:[],settings:{}}]};
 r=await req("/api/admin/templates",{method:"POST",cookie:admin,body:template});ok(r.status===201,"Admin creates published template");templateId=r.data.template.id;
 r=await req("/api/forms",{method:"POST",cookie:session,body:{title:"From template",templateId}});ok(r.status===201,"Creator can use published admin template");const fromTemplate=r.data.form.id;
 r=await req(`/api/admin/templates/${templateId}`,{method:"PATCH",cookie:admin,body:{status:"archived"}});ok(r.status===200,"Admin archives template");
 r=await req(`/api/admin/templates/${templateId}`,{method:"DELETE",cookie:admin});ok(r.status===200,"Admin deletes template");templateId=null;
 r=await req(`/api/admin/forms/${fromTemplate}`,{method:"DELETE",cookie:admin});ok(r.status===200,"Admin deletes template-created form");
 r=await req(`/api/admin/creators/${creatorId}`,{method:"DELETE",cookie:admin});ok(r.status===200,"Admin deletes creator and owned forms");creatorId=null;
 r=await req("/api/admin/logout",{method:"POST",cookie:admin});ok(r.status===200,"Admin logout");
 console.log(`\n${n} admin checks passed.`);
}catch(e){console.error(e);process.exitCode=1}
