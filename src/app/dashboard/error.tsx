"use client";
import { Button } from "@/components/ui";
import { CircleAlert } from "lucide-react";
export default function Error({reset}:{error:Error;reset:()=>void}){return <div className="flex flex-col items-center py-20 text-center"><CircleAlert className="h-10 w-10 text-red-500"/><h2 className="mt-5 text-xl font-semibold">Something went wrong</h2><p className="mt-2 text-sm text-zinc-500">We couldn’t load this page. Please try again.</p><Button className="mt-5" onClick={reset}>Try again</Button></div>}
