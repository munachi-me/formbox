import { S3Client, PutObjectCommand, GetObjectCommand, DeleteObjectCommand, HeadBucketCommand, ListObjectsV2Command } from "@aws-sdk/client-s3";
import { randomUUID } from "node:crypto";
import { getEnv } from "./env";
import { AVATAR_TYPES, MAX_AVATAR_SIZE } from "./avatar";

export const MAX_COVER_SIZE = 4 * 1024 * 1024;
export const COVER_TYPES: Record<string,string> = {"image/jpeg":"jpg","image/png":"png","image/webp":"webp"};

export function isValidImageSignature(mime: string, bytes: Uint8Array) {
  return mime === "image/png"
    ? bytes[0] === 137 && bytes[1] === 80 && bytes[2] === 78 && bytes[3] === 71
    : mime === "image/jpeg"
      ? bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255
      : mime === "image/webp"
        ? bytes[0] === 82 && bytes[1] === 73 && bytes[2] === 70 && bytes[3] === 70 && bytes[8] === 87 && bytes[9] === 69 && bytes[10] === 66 && bytes[11] === 80
        : false;
}
let instance: S3Client | undefined;
function config() {
  const e = getEnv();
  if (!e.AWS_ENDPOINT_URL_S3 || !e.AWS_ACCESS_KEY_ID || !e.AWS_SECRET_ACCESS_KEY || !e.AWS_REGION || !e.S3_BUCKET) throw new Error("Object storage is not configured");
  return e;
}
function client() {
  const e = config();
  return instance ??= new S3Client({region:e.AWS_REGION, endpoint:e.AWS_ENDPOINT_URL_S3, forcePathStyle:true, credentials:{accessKeyId:e.AWS_ACCESS_KEY_ID!,secretAccessKey:e.AWS_SECRET_ACCESS_KEY!}});
}
export async function storageHealth(){const e=config();await client().send(new HeadBucketCommand({Bucket:e.S3_BUCKET}));return true;}
export async function saveCover(ownerId:string,formId:string,bytes:Uint8Array,mime:string){
  if(!COVER_TYPES[mime] || bytes.length>MAX_COVER_SIZE || !bytes.length) throw new Error("Unsupported image or size");
  // Validate file signature, not only the client-provided MIME type.
  if(!isValidImageSignature(mime,bytes)) throw new Error("Invalid image contents");
  const key=`covers/${ownerId}/${formId}/${randomUUID()}.${COVER_TYPES[mime]}`;
  const e=config();await client().send(new PutObjectCommand({Bucket:e.S3_BUCKET,Key:key,Body:bytes,ContentType:mime,CacheControl:"private, max-age=300"}));
  return key;
}
export async function readCover(key:string){const e=config();return client().send(new GetObjectCommand({Bucket:e.S3_BUCKET,Key:key}));}
export async function removeCover(key:string){const e=config();await client().send(new DeleteObjectCommand({Bucket:e.S3_BUCKET,Key:key}));}

function avatarPrefix(ownerId:string){return `avatars/${ownerId}/`;}
export async function saveAvatar(ownerId:string,bytes:Uint8Array,mime:string){
  if(!AVATAR_TYPES[mime] || bytes.length>MAX_AVATAR_SIZE || !bytes.length) throw new Error("Choose a JPEG, PNG, or WebP image under 2 MB");
  if(!isValidImageSignature(mime,bytes)) throw new Error("The uploaded file is not a valid JPEG, PNG, or WebP image");
  const key=`${avatarPrefix(ownerId)}${randomUUID()}.${AVATAR_TYPES[mime]}`;
  const e=config();await client().send(new PutObjectCommand({Bucket:e.S3_BUCKET,Key:key,Body:bytes,ContentType:mime,CacheControl:"private, no-store"}));
  return key;
}
export async function readAvatar(key:string,ownerId:string){
  if(!key.startsWith(avatarPrefix(ownerId))) throw new Error("Profile image not found");
  const e=config();return client().send(new GetObjectCommand({Bucket:e.S3_BUCKET,Key:key}));
}
export async function removeAvatar(key:string,ownerId:string){
  if(!key.startsWith(avatarPrefix(ownerId))) return;
  const e=config();await client().send(new DeleteObjectCommand({Bucket:e.S3_BUCKET,Key:key}));
}

/** Read-only listing for administrator orphan detection. Paginated at service API. */
export async function listCoverObjects(limit=1000){const e=config();const objects:{key:string;size:number}[]=[];let token:string|undefined;do{const page=await client().send(new ListObjectsV2Command({Bucket:e.S3_BUCKET,Prefix:"covers/",MaxKeys:Math.min(1000,limit-objects.length),ContinuationToken:token}));for(const item of page.Contents??[])if(item.Key)objects.push({key:item.Key,size:item.Size??0});token=page.NextContinuationToken}while(token&&objects.length<limit);return objects}
