import {parseSyncCode,hashWorkspaceSnapshot,encryptWorkspace,decryptWorkspace,deriveWorkspaceAuthKey,signWorkspaceUpdate} from "./cloudSync.js";

// Domain separation: never write to the primary workspace ID or reuse its encryption key.
export async function plannerCredentials(code){
 const parsed=parseSyncCode(code);if(!parsed)throw Error("Invalid workspace sync code.");
 const material=parsed.id+":"+parsed.secret;
 const id=(await hashWorkspaceSnapshot("yojohan:seasonal:id:v1:"+material)).slice(0,32);
 const secret=await hashWorkspaceSnapshot("yojohan:seasonal:key:v1:"+material);
 if(id===parsed.id)throw Error("Planner namespace collision.");
 return {id,secret};
}
const equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
export function mergePlanner(base,local,remote,prefer){
 const selections={},conflicts=[];
 for(const key of new Set([...Object.keys(base),...Object.keys(local),...Object.keys(remote)])){
  const b=base[key],l=local[key],r=remote[key];
  let value;
  if(equal(l,r))value=l;
  else if(equal(l,b))value=r;
  else if(equal(r,b))value=l;
  else {if(!prefer){conflicts.push(key);continue;}value=prefer==="local"?l:r;}
  if(value!==undefined)selections[key]=value;
 }
 return {selections,conflicts};
}
export async function syncPlanner({api,code,local,decode,prefer,request=fetch}){
 const {id,secret}=await plannerCredentials(code);
 const url=api+"/api/workspace?id="+encodeURIComponent(id);
 const get=await request(url,{method:"GET",cache:"no-store"});if(!get.ok)throw Error("Could not read encrypted planner. Local choices preserved.");
 const remote=await get.json();
 if(!Number.isSafeInteger(remote.version)||remote.version<0)throw Error("Invalid planner version.");
 if(remote.version<local.version||(!remote.version&&remote.record))throw Error("Cloud planner is missing or older. Local choices preserved.");
 let selections={};
 if(remote.version>0){
  if(!remote.record||remote.record.version!==remote.version)throw Error("Invalid encrypted planner record.");
  const payload=await decryptWorkspace(remote.record,secret);
  if(payload?.format!=="yojohan-seasonal-planner"||payload.version!==1)throw Error("Invalid planner payload.");
  selections=decode(payload.selections);
 }
 const merged=mergePlanner(local.baseline,local.selections,selections,prefer);
 if(merged.conflicts.length)return {...merged,version:remote.version};
 if(equal(merged.selections,selections))return {...merged,version:remote.version};
 const encrypted=await encryptWorkspace({format:"yojohan-seasonal-planner",version:1,selections:merged.selections},secret);
 const authKey=await deriveWorkspaceAuthKey(secret);
 const auth=remote.version===0?{authKey}:{auth:await signWorkspaceUpdate(authKey,remote.version,encrypted)};
 const put=await request(url,{method:"PUT",headers:{"Content-Type":"application/json"},body:JSON.stringify({baseVersion:remote.version,...encrypted,...auth})});
 if(put.status===409)throw Error("Cloud choices changed during sync. Retry to merge; local choices preserved.");
 if(!put.ok)throw Error("Could not save encrypted planner. Local choices preserved.");
 const result=await put.json();
 if(result.version!==remote.version+1)throw Error("Invalid sync confirmation.");
 return {...merged,version:result.version};
}
