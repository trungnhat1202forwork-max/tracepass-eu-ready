#!/usr/bin/env node
/**
 * Privileged operator-only backup of TRACEPASS private Storage bytes.
 * NEVER run in browser, Cloudflare Worker or public GitHub Actions.
 * Requires a server-side secret from the owner of the exact TRACEPASS project.
 */
import { createClient } from "@supabase/supabase-js";
import { createHash } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import { resolve, join } from "node:path";

if(!process.argv.includes("--acknowledge-private-data")){
  console.error("This exports private supplier PDFs. Run only on an authorized local admin computer with --acknowledge-private-data.");
  process.exit(2);
}
const url=process.env["TRACEPASS_SUPABASE_URL"]?.trim();
const key=process.env["TRACEPASS_SUPABASE_SECRET_KEY"]?.trim();
if(!url?.startsWith("https://")||!key||key.startsWith("sb_publishable_")){
  console.error("Set TRACEPASS_SUPABASE_URL and TRACEPASS_SUPABASE_SECRET_KEY only in the local operator environment.");
  process.exit(2);
}
const root=resolve(process.env["TRACEPASS_BACKUP_DIR"]??
  "./private-backups/tracepass-"+new Date().toISOString().replace(/[:.]/g,"-"));
const client=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false}});
const ping=await client.rpc("tp_cloud_ping");
const security=await client.rpc("tp_cloud_security_version");
if(ping.error||ping.data!=="TRACEPASS_CLOUD_V1"||
   security.error||security.data!=="TRACEPASS_CLOUD_V2_RLS"){
  throw new Error("Refusing to export: credentials do not identify the verified TRACEPASS Cloud database.");
}
await mkdir(root,{recursive:true,mode:0o700});
const manifest={created_at:new Date().toISOString(),bucket:"tp-evidence",objects:[]};
const checked=new Set();
const names=[];
async function walk(prefix=""){
  if(checked.has(prefix))return;
  checked.add(prefix);
  let offset=0;
  while(true){
    const {data,error}=await client.storage.from("tp-evidence").list(prefix,{
      limit:100,offset,sortBy:{column:"name",order:"asc"}
    });
    if(error)throw new Error("Storage list failed for "+prefix+": "+error.message);
    if(!data?.length)break;
    for(const row of data){
      const part=row.name;
      if(!/^[a-zA-Z0-9._-]+$/.test(part)||part==="."||part===".."){
        throw new Error("Unsafe Storage object name encountered.");
      }
      const path=prefix?prefix+"/"+part:part;
      if(row.id)names.push(path);
      else await walk(path);
    }
    if(data.length<100)break;
    offset+=data.length;
  }
}
await walk();
for(const path of names){
  const {data,error}=await client.storage.from("tp-evidence").download(path);
  if(error||!data)throw new Error("Storage download failed for "+path+": "+(error?.message??"no data"));
  const buffer=Buffer.from(await data.arrayBuffer());
  const target=resolve(root,"tp-evidence",...path.split("/"));
  if(!target.startsWith(resolve(root,"tp-evidence")+"/"))
    throw new Error("Unsafe destination path.");
  await mkdir(resolve(target,".."),{recursive:true,mode:0o700});
  await writeFile(target,buffer,{mode:0o600,flag:"wx"});
  manifest.objects.push({path,bytes:buffer.length,sha256:createHash("sha256").update(buffer).digest("hex")});
}
await writeFile(join(root,"storage-manifest.json"),JSON.stringify(manifest,null,2)+"\n",{
  mode:0o600,flag:"wx"
});
console.log("TRACEPASS private Storage backup completed. Objects:",manifest.objects.length);
console.log("Keep the backup encrypted and off GitHub. Directory:",root);
