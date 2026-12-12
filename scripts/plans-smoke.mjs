import assert from "node:assert/strict";
const base=process.env.SMOKE_URL??"http://localhost:3000";let n=0;
const check=(condition,title)=>{assert.ok(condition,title);console.log(`✓ ${title}`);n++};
async function req(path,{method="GET",body,cookie}={}){const r=await fetch(base+path,{method,headers:{...(body?{"Content-Type":"application/json"}:{}),...(cookie?{Cookie:cookie}:{})},body:body?JSON.stringify(body):undefined,redirect:"manual"});let data;try{data=await r.json()}catch{data=null}return {status:r.status,data,cookie:r.headers.get("set-cookie")?.split(";")[0]}}
if(!process.env.ADMIN_USERNAME||!process.env.ADMIN_PASSWORD)throw new Error("Set ADMIN_USERNAME and ADMIN_PASSWORD");
let id,admin,session,original;
try{
 let r=await req("/api/admin/login",{method:"POST",body:{username:process.env.ADMIN_USERNAME,password:process.env.ADMIN_PASSWORD}});check(r.status===200,"Admin login");admin=r.cookie;
 r=await req("/api/admin/plans",{cookie:admin});check(r.status===200,"Admin reads plans");original=r.data.plans.find(p=>p.id==="pro");
 const email=`plans-test-${Date.now()}@example.com`;
 r=await req("/api/auth/register",{method:"POST",body:{name:"Plans Test",email,password:"TestPassword123"}});check(r.status===201,"Register creator");id=r.data.user.id;session=r.cookie;
 r=await req("/api/usage",{cookie:session});check(r.status===200&&r.data.plan==="free"&&r.data.limits.forms===3,"New creator starts Free with server-side usage");
 r=await req("/api/admin/plans",{method:"PATCH",cookie:session,body:{id:"free",limits:{forms:100}}});check(r.status===401,"Creator cannot edit plan definitions");
 r=await req(`/api/admin/creators/${id}`,{method:"PATCH",cookie:session,body:{planId:"pro"}});check(r.status===401,"Creator cannot self-assign Pro");
 const f=[];for(let i=0;i<3;i++){r=await req("/api/forms",{method:"POST",cookie:session,body:{title:`Plans form ${i}`,description:""}});check(r.status===201,"Free form created");f.push(r.data.form)}
 r=await req("/api/forms",{method:"POST",cookie:session,body:{title:"Overflow",description:""}});check(r.status===403,"Fourth form blocked");
 const settings={submitButtonText:"Submit",confirmationMessage:"Thanks",collectEmail:false,allowMultipleSubmissions:true,closed:false,responseLimit:null};const q={type:"short_text",title:"Question",description:"",required:false,options:[],settings:{},position:0};
 r=await req(`/api/forms/${f[0].id}`,{method:"PATCH",cookie:session,body:{title:"Edited despite cap",description:"",settings,questions:Array.from({length:16},(_,i)=>({...q,position:i}))}});check(r.status===403,"Question cap enforced");
 for(let i=0;i<3;i++){r=await req(`/api/forms/${f[i].id}`,{method:"PATCH",cookie:session,body:{title:f[i].title,description:"",settings,questions:[q]}});check(r.status===200,"Existing forms still editable")}
 for(let i=0;i<2;i++){r=await req(`/api/forms/${f[i].id}`,{method:"PATCH",cookie:session,body:{status:"published"}});check(r.status===200,"Form published")}
 r=await req(`/api/forms/${f[2].id}`,{method:"PATCH",cookie:session,body:{status:"published"}});check(r.status===403,"Third published form blocked");
 r=await req("/api/admin/plans",{method:"PATCH",cookie:admin,body:{id:"pro",limits:{monthlyResponses:1,storedResponses:1}}});check(r.status===200,"Admin adjusts Pro entitlements");
 r=await req(`/api/admin/creators/${id}`,{method:"PATCH",cookie:admin,body:{planId:"pro"}});check(r.status===200&&r.data.creator.planId==="pro","Admin assigns Pro");
 r=await req("/api/usage",{cookie:session});check(r.data.plan==="pro"&&r.data.limits.monthlyResponses===1,"Assigned entitlements effective immediately");
 const [detail]=[await req(`/api/forms/${f[0].id}`,{cookie:session})],questionId=detail.data.questions[0].id;
 const submit=()=>req(`/api/public/${f[0].slug}/submit`,{method:"POST",body:{answers:[{questionId,value:"Hi"}]}});
 const results=await Promise.all([submit(),submit(),submit()]);check(results.filter(x=>x.status===201).length===1,"Concurrent submissions admit exactly one response");
 r=await req(`/f/${f[0].slug}`);check(r.status===200,"Public form still renders at limit");
 r=await req("/api/usage",{cookie:session});check(r.data.usage.monthlyResponses===1&&r.data.usage.storedResponses===1,"Recorded monthly and retained usage reflect database");
 r=await req(`/api/forms/${f[0].id}/responses`,{cookie:session});const responseId=r.data.responses[0].id;
 r=await req(`/api/forms/${f[0].id}/responses/${responseId}`,{cookie:session,method:"DELETE"});check(r.status===200,"Owner deletes response explicitly");
 r=await req("/api/usage",{cookie:session});check(r.data.usage.storedResponses===0&&r.data.usage.monthlyResponses===0,"Deletion reconciles retained and calendar-month usage");
 r=await submit();check(r.status===201,"Submission resumes after deletion");
 r=await req("/api/admin/plans",{cookie:admin});check(r.data.plans.find(x=>x.id==="pro").limits.monthlyResponses===1,"Admin plan configuration persists");
 console.log(`${n} plan checks passed.`);
}finally{
 if(admin&&original){const restore=await req("/api/admin/plans",{method:"PATCH",cookie:admin,body:{id:"pro",limits:original.limits,features:original.features}});if(restore.status!==200){console.error("Failed to restore Pro plan",restore.status,restore.data);process.exitCode=1}}
 if(admin&&id)await req(`/api/admin/creators/${id}`,{method:"DELETE",cookie:admin});
}
