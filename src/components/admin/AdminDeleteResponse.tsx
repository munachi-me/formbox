"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button,Modal } from "@/components/ui";
import { useToast } from "@/components/Toast";
export function AdminDeleteResponse({id}:{id:string}){const [open,setOpen]=useState(false),[busy,setBusy]=useState(false);const router=useRouter(),{toast}=useToast();async function remove(){setBusy(true);try{const r=await fetch(`/api/admin/responses/${id}`,{method:"DELETE"});if(!r.ok)throw new Error("Could not delete response");toast("Response deleted");router.replace("/admin/responses");router.refresh()}catch(e){toast(e instanceof Error?e.message:"Deletion failed","error")}finally{setBusy(false)}}return <><Button variant="danger" onClick={()=>setOpen(true)}>Delete response</Button><Modal open={open} onClose={()=>setOpen(false)} title="Delete response?" footer={<><Button variant="outline" onClick={()=>setOpen(false)}>Cancel</Button><Button variant="danger" loading={busy} onClick={remove}>Delete permanently</Button></>}><p className="text-sm text-zinc-500">All answers for this response will be removed.</p></Modal></>}
