import type { Question, AnswerValue, QuestionCondition } from "@/db/schema";
export type AnswerQuestion = Pick<Question,"id"|"type"|"title"|"description"|"required"|"options"|"settings"> & { page?: number; conditional?: QuestionCondition | null };
export function validateAnswer(q:AnswerQuestion, value:AnswerValue): string | null {
  const empty=value===null || value==="" || (Array.isArray(value)&&value.length===0);
  if(empty) return q.required ? `${q.title} is required` : null;
  switch(q.type) {
    case "short_text": case "long_text": case "phone":
      if(typeof value!=="string") return `${q.title} must be text`;
      if(q.type==="phone" && !/^[+\d\s().-]{5,25}$/.test(value)) return "Enter a valid phone number";
      return null;
    case "email":
      if(typeof value!=="string" || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) return "Enter a valid email address";
      return null;
    case "number":
      if(typeof value!=="number" || !Number.isFinite(value)) return `${q.title} must be a number`;
      return null;
    case "date":
      if(typeof value!=="string" || !/^\d{4}-\d{2}-\d{2}$/.test(value) || Number.isNaN(Date.parse(value))) return "Enter a valid date";
      return null;
    case "single_choice": case "dropdown":
      if(typeof value!=="string" || !q.options.includes(value)) return "Choose a valid option";
      return null;
    case "multiple_choice":
      if(!Array.isArray(value) || value.some(v=>!q.options.includes(v)) || new Set(value).size!==value.length) return "Choose valid options";
      return null;
    case "yes_no":
      if(typeof value!=="boolean") return "Choose Yes or No";
      return null;
    case "rating":
      if(typeof value!=="number" || !Number.isInteger(value) || value<1 || value>(q.settings.maxRating??5)) return "Choose a valid rating";
      return null;
    case "linear_scale":
      if(typeof value!=="number" || !Number.isInteger(value) || value<(q.settings.scaleMin??1) || value>(q.settings.scaleMax??5)) return "Choose a valid scale value";
      return null;
  }
}
export function displayAnswer(v:AnswerValue): string { if(v===null || v==="") return "—"; if(Array.isArray(v)) return v.join(", ") || "—"; if(typeof v==="boolean") return v?"Yes":"No"; return String(v); }
export function csvEscape(value:string):string { return `"${value.replace(/"/g,'""')}"`; }
