"use client";
import { useRef, useState } from "react";
import Image from "next/image";
import { ImagePlus, Trash2 } from "lucide-react";
import { Button } from "./ui";
import { useToast } from "./Toast";

export function CoverControl({formId,hasCover,onChange,available}:{formId:string;hasCover:boolean;onChange:(present:boolean)=>void;available:boolean}){
 const [busy,setBusy]=useState(false),[version,setVersion]=useState(0),input=useRef<HTMLInputElement>(null),{toast}=useToast();
 async function upload(file?:File){if(!file)return;if(!["image/png","image/jpeg","image/webp"].includes(file.type)||file.size>4*1024*1024){toast("Choose a PNG, JPEG or WebP image under 4 MB","error");return}setBusy(true);try{const data=new FormData();data.append("file",file);const r=await fetch(`/api/forms/${formId}/cover`,{method:"POST",body:data});const body=await r.json();if(!r.ok)throw new Error(body.error);onChange(true);setVersion(x=>x+1);toast("Cover image saved")}catch(e){toast(e instanceof Error?e.message:"Upload failed","error")}finally{setBusy(false);if(input.current)input.current.value=""}}
 async function remove(){setBusy(true);try{const r=await fetch(`/api/forms/${formId}/cover`,{method:"DELETE"});if(!r.ok)throw new Error("Could not remove image");onChange(false);toast("Cover removed")}catch(e){toast(e instanceof Error?e.message:"Could not remove image","error")}finally{setBusy(false)}}
 return <div><p className="mb-2 text-xs font-medium">Cover image</p>{hasCover&&<Image src={`/api/forms/${formId}/cover?v=${version}`} alt="Current form cover" width={500} height={150} unoptimized className="mb-3 h-28 w-full rounded-md object-cover"/>}<input ref={input} type="file" className="sr-only" accept="image/png,image/jpeg,image/webp" onChange={e=>upload(e.target.files?.[0])} aria-label="Choose cover image"/><div className="flex gap-2"><Button type="button" size="sm" variant="outline" loading={busy} disabled={!available} onClick={()=>input.current?.click()}><ImagePlus className="h-4 w-4"/>{hasCover?"Replace":"Upload"}</Button>{hasCover&&<Button type="button" size="sm" variant="outline" loading={busy} onClick={remove}><Trash2 className="h-4 w-4"/>Remove</Button>}</div><p className="mt-2 text-[11px] text-zinc-400">PNG, JPEG or WebP · 4 MB max · private by default</p>{!available&&<p className="mt-1 text-xs text-amber-600">Storage is not configured.</p>}</div>
}
