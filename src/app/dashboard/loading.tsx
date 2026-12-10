import { Skeleton } from "@/components/ui";
export default function Loading(){return <div className="space-y-5"><Skeleton className="h-8 w-48"/><Skeleton className="h-4 w-72"/><div className="grid gap-4 sm:grid-cols-3">{[1,2,3].map(x=><Skeleton key={x} className="h-36"/>)}</div><Skeleton className="h-72"/></div>}
