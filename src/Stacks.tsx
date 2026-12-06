import {useState,useRef} from "react";
import "./stacks.css";
import {parseSyncCode} from "./cloudSync.js";
import {syncStacks} from "./stacksSync.js";
type Item={id:number;title:string;image:string;note:string;format?:string;year?:number};
type Stack={id:string;title:string;description:string;items:Item[];cover?:number};
const KEY="yojohan:stacks:local:v1";
type State={selections:Record<string,Stack>;baseline:Record<string,Stack>;version:number};
function decode(value:unknown):Record<string,Stack>{
 if(!value||typeof value!=="object"||Array.isArray(value))throw Error("Datos de Stacks inválidos.");
 const out:Record<string,Stack>=Object.create(null);
 for(const [id,v] of Object.entries(value)){
  if(!/^[a-f0-9-]{36}$/.test(id)||!v||v.id!==id||typeof v.title!=="string"||typeof v.description!=="string"||!Array.isArray(v.items)||v.items.some((x:Item)=>!x||!Number.isSafeInteger(x.id)||x.id<=0||typeof x.title!=="string"||typeof x.image!=="string"||typeof x.note!=="string")||new Set(v.items.map((x:Item)=>x.id)).size!==v.items.length)throw Error("Stack inválido. No se reemplazaron los datos.");
  out[id]=v;
 }
 return out;
}
function read(key:string):State{
 const raw=JSON.parse(localStorage.getItem(key)||"null");
 if(raw===null)return {selections:{},baseline:{},version:0};
 if(Array.isArray(raw))return {selections:decode(Object.fromEntries(raw.map(s=>[s.id,s]))),baseline:{},version:0};
 if(!Number.isSafeInteger(raw.version)||raw.version<0)throw Error("Versión local inválida.");
 return {selections:decode(raw.selections),baseline:decode(raw.baseline),version:raw.version};
}
export default function Stacks({editable=false,catalog=[],completed=[],syncCode="",api=""}:{editable?:boolean;catalog?:Item[];completed?:number[];syncCode?:string;api?:string}){
 const key=KEY+(parseSyncCode(syncCode)?":"+parseSyncCode(syncCode)!.id:"");
 const [lists,setLists]=useState<Stack[]>(()=>{try{return editable?Object.values(read(key).selections):[]}catch{return []}}),[selected,setSelected]=useState(""),[query,setQuery]=useState(""),[results,setResults]=useState<Item[]>([]),[status,setStatus]=useState(""),[busy,setBusy]=useState(false),[syncBusy,setSyncBusy]=useState(false),[conflict,setConflict]=useState(false);
 const syncing=useRef(false);
 async function sync(prefer?:"local"|"remote"){
  if(syncing.current||!syncCode||!api)return;
  syncing.current=true;setSyncBusy(true);setConflict(false);
  try{
   const raw=localStorage.getItem(key),local=read(key);
   const result=await syncStacks({api,code:syncCode,local,decode,prefer});
   if(result.conflicts.length){setConflict(true);setStatus("Hay conflictos en "+result.conflicts.length+" Stack(s). Elegí qué versión conservar solo para esos Stacks.");return}
   if(raw!==localStorage.getItem(key))throw Error("Los datos locales cambiaron. Reintentá la sincronización.");
   localStorage.setItem(key,JSON.stringify({selections:result.selections,baseline:result.selections,version:result.version}));
   setLists(Object.values(result.selections));setStatus("Stacks sincronizados y cifrados · versión "+result.version);
  }catch(e){setStatus(e instanceof Error?e.message:"No se pudo sincronizar. Se conservaron los datos locales.")}
  finally{syncing.current=false;setSyncBusy(false)}
 }
 const stack=lists.find(s=>s.id===selected);
 function save(next:Stack[]){try{if(syncing.current)return;const previous=read(key);localStorage.setItem(key,JSON.stringify({...previous,selections:decode(Object.fromEntries(next.map(s=>[s.id,s])))}));setLists(next);setStatus("")}catch{setStatus("No se pudo guardar. Los datos anteriores se conservan.")}}
 function update(patch:Partial<Stack>){if(stack)save(lists.map(s=>s.id===selected?{...s,...patch}:s))}
 async function search(){setBusy(true);setStatus("");setResults([]);try{const match=query.trim().match(/^https:\/\/(?:www\.)?myanimelist\.net\/anime\/(\d+)(?:\/|$)/);if(!match){const found=catalog.filter(x=>x.title.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase())).slice(0,30);setResults(found);if(!found.length)setStatus("No hay coincidencias en tu lista MAL. Podés pegar un enlace de MAL.");return}const url="https://jikan.lucashdo.com/v1/anime/"+match[1];const r=await fetch(url);if(!r.ok)throw Error();const {data}=await r.json();if(!data||!Number.isSafeInteger(data.malId)||typeof data.title!=="string")throw Error();setResults([{id:data.malId,title:data.title,image:typeof data.imageUrl==="string"?data.imageUrl:"",note:"",format:data.type,year:data.aired?.from?Number(String(data.aired.from).slice(0,4)):undefined}])}catch{setStatus("No se pudo consultar el anime. Reintentá.")}finally{setBusy(false)}}
 function move(i:number,d:number){if(!stack||i+d<0||i+d>=stack.items.length)return;const items=[...stack.items];[items[i],items[i+d]]=[items[i+d],items[i]];update({items})}
 return <section className="stacks-panel">{editable&&syncCode&&<div className="stacks-actions"><button disabled={syncBusy} onClick={()=>void sync()}>Sincronizar Stacks</button>{conflict&&<><button disabled={syncBusy} onClick={()=>void sync("local")}>Preferir este dispositivo</button><button disabled={syncBusy} onClick={()=>void sync("remote")}>Preferir nube</button></>}</div>}<fieldset disabled={syncBusy} className="stacks-editor"><header className="stacks-heading"><h2>Stacks</h2>{editable&&!stack&&<button onClick={()=>{const id=crypto.randomUUID();save([...lists,{id,title:"New Stack",description:"",items:[]}]);setSelected(id)}}>+ New Stack</button>}</header>{status&&<p role="status">{status}</p>}{!editable?<p>Los Stacks publicados aparecerán acá.</p>:stack?<><button onClick={()=>{setSelected("");setResults([]);setQuery("")}}>← All Stacks</button><label>Título<input value={stack.title} onChange={e=>update({title:e.target.value})}/></label><label>Descripción<textarea value={stack.description} onChange={e=>update({description:e.target.value})}/></label><small>{stack.items.length} anime · {stack.items.filter(x=>completed.includes(x.id)).length} de {stack.items.length} completados · Privado · guardado localmente</small><form onSubmit={e=>{e.preventDefault();void search()}}><input aria-label="Buscar anime" placeholder="Título en tu lista MAL o enlace" value={query} onChange={e=>setQuery(e.target.value)}/><button disabled={busy||!query.trim()}>Agregar anime</button></form>{results.map(item=><button key={item.id} disabled={stack.items.some(x=>x.id===item.id)} onClick={()=>{update({items:[...stack.items,item]});setResults([]);setQuery("")}}>{item.title}</button>)}<div className="stacks-grid">{stack.items.map((item,i)=><article key={item.id}>{item.image&&<img src={item.image} alt="" loading="lazy"/>}<a href={"https://myanimelist.net/anime/"+item.id} target="_blank" rel="noreferrer">{item.title}</a><small>{[item.format,item.year].filter(Boolean).join(" · ")}</small><textarea aria-label={"Nota "+item.title} placeholder="Nota opcional" value={item.note} onChange={e=>update({items:stack.items.map(x=>x.id===item.id?{...x,note:e.target.value}:x)})}/><div className="stacks-actions"><button disabled={i===0} onClick={()=>move(i,-1)}>↑</button><button disabled={i===stack.items.length-1} onClick={()=>move(i,1)}>↓</button><button onClick={()=>update({cover:item.id})}>{stack.cover===item.id?"Portada ✓":"Portada"}</button><button onClick={()=>update({items:stack.items.filter(x=>x.id!==item.id)})}>Quitar</button></div></article>)}</div><button onClick={()=>{const id=crypto.randomUUID();save([...lists,{...stack,id,title:stack.title+" (copy)"}]);setSelected(id)}}>Duplicar</button> <button onClick={()=>{if(confirm("Eliminar este Stack?")){save(lists.filter(s=>s.id!==selected));setSelected("")}}}>Eliminar</button></>:<div>{lists.length===0&&<p>Todavía no tenés Stacks.</p>}{lists.map(s=>{const cover=s.items.find(x=>x.id===s.cover)||s.items[0];return <button className="stacks-row" key={s.id} onClick={()=>setSelected(s.id)}>{cover?.image?<img src={cover.image} alt=""/>:<span className="stacks-placeholder"/>}<span><strong>{s.title||"Untitled"}</strong><small>{s.items.length} anime</small><span>{s.description}</span></span><span>›</span></button>})}</div>}</fieldset></section>
}
