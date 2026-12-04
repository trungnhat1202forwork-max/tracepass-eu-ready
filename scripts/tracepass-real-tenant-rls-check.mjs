#!/usr/bin/env node
/**
 * READ-ONLY multi-account RLS verification against real TRACEPASS Cloud.
 * Not invoked in CI: requires four independent authorized test identities
 * belonging to real SME, Supplier, Buyer, and outsider sessions.
 * Never prints passwords, JWTs, organization emails or PDF bytes.
 */
import { createClient } from "@supabase/supabase-js";

const required=[
  "TRACEPASS_SUPABASE_URL","TRACEPASS_SUPABASE_PUBLISHABLE_KEY",
  "TP_QA_REQUEST_ID","TP_QA_DOCUMENT_ID","TP_QA_DOCUMENT_SHARED",
  "TP_QA_SME_EMAIL","TP_QA_SME_PASSWORD",
  "TP_QA_SUPPLIER_EMAIL","TP_QA_SUPPLIER_PASSWORD",
  "TP_QA_BUYER_EMAIL","TP_QA_BUYER_PASSWORD",
  "TP_QA_OUTSIDER_EMAIL","TP_QA_OUTSIDER_PASSWORD"
];
const missing=required.filter(key=>!process.env[key]);
if(missing.length){
  console.error("Cannot validate real tenant isolation. Missing locally configured QA environment variables:",missing.join(", "));
  process.exit(2);
}
const url=process.env.TRACEPASS_SUPABASE_URL;
const key=process.env.TRACEPASS_SUPABASE_PUBLISHABLE_KEY;
const requestId=process.env.TP_QA_REQUEST_ID;
const documentId=process.env.TP_QA_DOCUMENT_ID;
const expectedShared=process.env.TP_QA_DOCUMENT_SHARED==="true";
if(!["true","false"].includes(process.env.TP_QA_DOCUMENT_SHARED)){
  console.error("TP_QA_DOCUMENT_SHARED must explicitly be true or false.");process.exit(2);
}
if(!url.startsWith("https://")||!/^[0-9a-f-]{36}$/i.test(requestId)||
   !/^[0-9a-f-]{36}$/i.test(documentId)){
  console.error("TRACEPASS URL or test UUID is malformed.");process.exit(2);
}

const clients={};
const userIds=new Set();
const result=[];
let errorCount=0;
function ok(label,condition){
  result.push({label,pass:condition});
  if(!condition)errorCount++;
}
try{
  for(const kind of ["SME","SUPPLIER","BUYER","OUTSIDER"]){
    const client=createClient(url,key,{auth:{
      persistSession:false,autoRefreshToken:false,detectSessionInUrl:false
    }});
    const {data,error}=await client.auth.signInWithPassword({
      email:process.env["TP_QA_"+kind+"_EMAIL"],
      password:process.env["TP_QA_"+kind+"_PASSWORD"],
    });
    if(error||!data.user||!data.session)throw new Error(kind+" test identity could not authenticate.");
    if(userIds.has(data.user.id))throw new Error("Every tenant test must use a different confirmed user.");
    if(!data.user.email_confirmed_at)throw new Error(kind+" test identity email is not confirmed.");
    userIds.add(data.user.id);
    clients[kind]=client;
    const ping=await client.rpc("tp_cloud_ping");
    const version=await client.rpc("tp_cloud_security_version");
    if(ping.error||ping.data!=="TRACEPASS_CLOUD_V1"||
       version.error||version.data!=="TRACEPASS_CLOUD_V2_RLS"){
      throw new Error("Refusing to query: this is not verified TRACEPASS Cloud.");
    }
  }

  // Fetch private object path only through the authorized Supplier identity;
  // do NOT print the filename, path, URL, or downloaded file contents.
  const supplierDoc=await clients.SUPPLIER.from("tp_documents")
    .select("id,storage_path,allow_sme_review").eq("id",documentId).maybeSingle();
  if(supplierDoc.error || !supplierDoc.data?.storage_path)
    throw new Error("The authorized Supplier must have a real uploaded document.");
  if(supplierDoc.data.allow_sme_review!==expectedShared)
    throw new Error("Supplied consent expectation does not match Supplier-owned metadata.");
  const storagePath=supplierDoc.data.storage_path;

  // Identity permissions for the same PO/LOT: Buyer sees request metadata,
  // while only SME with sharing consent and assigned Supplier see document.
  for(const kind of ["SME","SUPPLIER","BUYER","OUTSIDER"]){
    const client=clients[kind];
    const [req,doc]=await Promise.all([
      client.from("tp_requests").select("id,po,lot").eq("id",requestId).maybeSingle(),
      client.from("tp_documents").select("id,allow_sme_review,request_id").eq("id",documentId).maybeSingle()
    ]);
    if(req.error||doc.error)throw new Error(kind+" tenant query failed (permissions or unavailable Data API).");
    const shouldSeeRequest=kind!=="OUTSIDER";
    const expectedDoc=kind==="SUPPLIER" ||
      (kind==="SME"&&expectedShared);
    ok(kind+" can access authorized request",Boolean(req.data)===shouldSeeRequest);
    if(kind==="BUYER"||kind==="OUTSIDER"){
      ok(kind+" cannot read private Supplier document",doc.data===null);
    }else if(kind==="SUPPLIER"){
      ok(kind+" can read own Supplier document",Boolean(doc.data));
    }else {
      // The expected consent state comes from a separate verified test fixture.
      ok("SME document read depends on explicit consent",Boolean(doc.data)===expectedDoc);
    }
    // Test the actual Storage bucket policy as a *separate* authorization layer.
    // This can download private bytes into memory, so do not print or persist them.
    const {data:privateBytes,error:storageError}=await client.storage
      .from("tp-evidence").download(storagePath);
    const storageAllowed=kind==="SUPPLIER"||(kind==="SME"&&expectedShared);
    ok(kind+" private Storage read obeys sharing consent",
      storageAllowed ? Boolean(privateBytes)&&!storageError
        : !privateBytes && Boolean(storageError));
  }
  for(const check of result)console.log((check.pass?"PASS ":"FAIL ")+check.label);
  if(errorCount)process.exitCode=1;
  else console.log("READ-ONLY TRACEPASS tenant isolation checks passed for supplied accounts/IDs.");
}finally{
  for(const client of Object.values(clients)){
    try{await client.auth.signOut({scope:"local"});}catch{}
  }
}
