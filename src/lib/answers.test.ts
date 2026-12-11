import { describe, it, expect } from "vitest";
import { validateAnswer, csvEscape, displayAnswer } from "./answers";
import { registerSchema, builderSaveSchema } from "./validation";
import { defaultFormSettings, type Question } from "@/db/schema";
const question=(type:Question["type"],required=true,options:string[]=[],settings:Question["settings"]={}):Question=>({id:"00000000-0000-4000-8000-000000000001",formId:"00000000-0000-4000-8000-000000000002",title:"Test",description:"",type,required,options,settings,page:0,conditional:null,position:0,createdAt:new Date(),updatedAt:new Date()});
describe("registration",()=>{
 it("accepts valid credentials",()=>expect(registerSchema.safeParse({name:"Jane Doe",email:"JANE@example.com",password:"secure123"}).success).toBe(true));
 it("rejects weak passwords",()=>expect(registerSchema.safeParse({name:"Jane",email:"jane@example.com",password:"password"}).success).toBe(false));
 it("rejects invalid emails",()=>expect(registerSchema.safeParse({name:"Jane",email:"bad",password:"secure123"}).success).toBe(false));
});
describe("answer validation",()=>{
 it("requires required answers",()=>expect(validateAnswer(question("short_text"),null)).toContain("required"));
 it("permits optional empty answers",()=>expect(validateAnswer(question("rating",false),null)).toBeNull());
 it("rejects invalid email",()=>expect(validateAnswer(question("email"),"invalid")).toContain("email"));
 it("accepts valid email",()=>expect(validateAnswer(question("email"),"a@b.com")).toBeNull());
 it("rejects unknown choice",()=>expect(validateAnswer(question("single_choice",true,["A","B"]),"C")).toContain("valid"));
 it("rejects duplicate multiple choices",()=>expect(validateAnswer(question("multiple_choice",true,["A","B"]),["A","A"])).toContain("valid"));
 it("rejects out of range ratings",()=>expect(validateAnswer(question("rating",true,[],{maxRating:5}),8)).toContain("rating"));
 it("accepts false as a yes/no answer",()=>expect(validateAnswer(question("yes_no"),false)).toBeNull());
 it("rejects non-numeric numbers",()=>expect(validateAnswer(question("number"),"12")).toContain("number"));
});
describe("builder input",()=>{
 it("accepts valid builder save",()=>expect(builderSaveSchema.safeParse({title:"Test",description:"",settings:defaultFormSettings,pages:[{title:"Page 1",description:"",position:0}],questions:[{type:"email",title:"Email",description:"",required:true,options:[],settings:{},page:0,conditional:null,position:0}]}).success).toBe(true));
 it("rejects unknown question type",()=>expect(builderSaveSchema.safeParse({title:"Test",settings:defaultFormSettings,pages:[{title:"Page 1",description:"",position:0}],questions:[{type:"secret",title:"Secret",required:true,position:0}]}).success).toBe(false));
});
describe("CSV safety",()=>{
 it("escapes commas, quotes and newlines",()=>expect(csvEscape('a,"b"\nc')).toBe('"a,""b""\nc"'));
 it("shows empty answers",()=>expect(displayAnswer(null)).toBe("—"));
});
