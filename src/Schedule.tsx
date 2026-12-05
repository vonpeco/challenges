import { useEffect, useState } from "react";

type MalEntry = {node?:{id:number;title:string;alternative_titles?:{en?:string;ja?:string;synonyms?:string[]}};list_status?:{status?:string}};
const normalize=(s:string)=>s.normalize('NFKC').trim().toLowerCase().replace(/\s+/g,' ');
type Airing = {malId?:number;title:string; route:string; romaji?:string; english?:string; episodeDate:string; episodeNumber:number; imageVersionRoute?:string; airingStatus?:string; delayedUntil?:string; delayedText?:string; donghua?:boolean; airType?:string};
const zone="America/Argentina/Buenos_Aires";
const dateKey=(d:Date)=>new Intl.DateTimeFormat("en-CA",{timeZone:zone,year:"numeric",month:"2-digit",day:"2-digit"}).format(d);
const time=(d:string)=>new Intl.DateTimeFormat("es-AR",{timeZone:zone,hour:"2-digit",minute:"2-digit",hourCycle:"h23"}).format(new Date(d));
export default function Schedule({entries=[],publicView=false}:{entries?:readonly MalEntry[];publicView?:boolean}){
 const [publicEntries,setPublicEntries]=useState<MalEntry[]>([]);
 const [malState,setMalState]=useState<"loading"|"ready"|"error">("loading");
 useEffect(()=>{if(!publicView)return;const controller=new AbortController();async function load(){try{const all=new Map<number,MalEntry>();let offset=0;for(let page=0;page<100;page++){const response=await fetch("https://mal-awc2027.madcapsoru.workers.dev/api/animelist?user=VonPeco&offset="+offset,{signal:controller.signal});if(!response.ok)throw Error("MAL");const body=await response.json();if(!Array.isArray(body.data))throw Error("MAL");for(const item of body.data){if(item.node&&typeof item.node.id==="number"&&typeof item.node.title==="string")all.set(item.node.id,item);}if(!body.paging?.next){if(!controller.signal.aborted){setPublicEntries([...all.values()]);setMalState("ready");}return;}if(!body.data.length)throw Error("MAL");offset+=body.data.length;}throw Error("MAL");}catch{if(!controller.signal.aborted)setMalState("error");}}void load();return()=>controller.abort();},[publicView]);
 const filterEntries=publicView?publicEntries:entries;
 const [items,setItems]=useState<Airing[]>([]);
 const [error,setError]=useState("");
 const [loading,setLoading]=useState(true);
 const [query,setQuery]=useState("");
 const [malFilter,setMalFilter]=useState("watching");
 const [hideChinese,setHideChinese]=useState(false);
 const [revision,setRevision]=useState(0);
 const [selectedDay,setSelectedDay]=useState<string|null>(null);
 const [weekOffset,setWeekOffset]=useState(0);
 const today=dateKey(new Date());
 const anchor=new Date(today+"T12:00:00Z");
 anchor.setUTCDate(anchor.getUTCDate()-((anchor.getUTCDay()+6)%7)+weekOffset*7);
 const days=Array.from({length:7},(_,i)=>{const d=new Date(anchor);d.setUTCDate(d.getUTCDate()+i);return d;});
 const firstDay=dateKey(days[0]), lastDay=dateKey(days[6]);
 const thursday=new Date(anchor);thursday.setUTCDate(thursday.getUTCDate()+3);
 const year=thursday.getUTCFullYear();
 const week=Math.ceil(((Date.UTC(year,thursday.getUTCMonth(),thursday.getUTCDate())-Date.UTC(year,0,1))/86400000+1)/7);
 const activeDay=selectedDay??(weekOffset===0?today:firstDay);
 const changeWeek=(offset:number)=>{if(offset===weekOffset)return;setItems([]);setError("");setLoading(true);setSelectedDay(null);setWeekOffset(offset);};
 useEffect(()=>{
  const controller=new AbortController();
  async function load(){try{
   const response=await fetch("https://vonpeco-schedule.madcapsoru.workers.dev/api/schedule"+(weekOffset===0?"":"?year="+year+"&week="+week),{signal:controller.signal});
   if(!response.ok)throw new Error("HTTP "+response.status);
   const data:unknown=await response.json();
   if(!Array.isArray(data))throw new Error("Respuesta inesperada");
   const valid=data.filter((x):x is Airing=>!!x&&typeof x.title==="string"&&typeof x.route==="string"&&typeof x.episodeDate==="string"&&Number.isFinite(Date.parse(x.episodeDate))&&typeof x.episodeNumber==="number");
   if(data.length&&!valid.length)throw new Error("No se reconocieron las emisiones");
   const inWeek=valid.filter(x=>{const key=dateKey(new Date(x.episodeDate));return key>=firstDay&&key<=lastDay;});
   if(valid.length&&!inWeek.length)throw new Error("El servidor no devolvió la semana solicitada");
   if(!controller.signal.aborted){setItems(inWeek);setError("");}
  }catch(e){if(!controller.signal.aborted)setError(e instanceof Error?e.message:"Error de conexión");}finally{if(!controller.signal.aborted)setLoading(false);}}
  void load();const timer=setInterval(()=>void load(),300000);
  return()=>{controller.abort();clearInterval(timer);};
 },[revision,weekOffset,year,week,firstDay,lastDay]);
 const statusFor=(x:Airing)=>{
 const id=Number(x.malId);
 if(Number.isSafeInteger(id)&&id>0)return filterEntries.find(e=>e.node?.id===id)?.list_status?.status;
 const canonical=(s:string)=>normalize(s).replace(/(\d+)(?:st|nd|rd|th)\s+season\b/g,"season $1").replace(/[^\p{L}\p{N}]+/gu," ").trim();
 const titles=[x.title,x.romaji,x.english,x.route].filter((t):t is string=>typeof t==="string"&&!!t).map(t=>canonical(t.replace(/-/g," "))).filter(Boolean);
 const matches=filterEntries.filter(e=>e.node&&[e.node.title,e.node.alternative_titles?.en,e.node.alternative_titles?.ja,...(e.node.alternative_titles?.synonyms??[])].some(t=>typeof t==="string"&&titles.includes(canonical(t))));
 return matches.length===1?matches[0].list_status?.status:undefined;
 };
 const filtered=items.filter(x=>(malFilter==='all'||statusFor(x)===malFilter)&&(!hideChinese||!x.donghua)&&[x.title,x.romaji,x.english].some(t=>t?.toLowerCase().includes(query.toLowerCase()))).sort((a,b)=>Date.parse(a.episodeDate)-Date.parse(b.episodeDate));
 return <section className="panel" style={{minWidth:0}}>
 <div className="panel-head"><div><h2>Schedule</h2><p>Calendario semanal SUB · Argentina (UTC−3)</p></div><button className="secondary" onClick={()=>{setLoading(true);setRevision(n=>n+1);}}>Actualizar</button></div>
 <div style={{display:"flex",gap:12,flexWrap:"wrap",alignItems:"center",marginBottom:16}}><input aria-label="Buscar anime" placeholder="Buscar anime" value={query} onChange={e=>setQuery(e.target.value)}/><select disabled={publicView&&malState!=="ready"} aria-label="Filtrar por lista MAL" value={malFilter} onChange={e=>setMalFilter(e.target.value)}><option value="all">Todos</option><option value="watching">Watching</option><option value="plan_to_watch">Plan to Watch</option></select><label><input type="checkbox" checked={hideChinese} onChange={e=>setHideChinese(e.target.checked)}/> Ocultar donghua</label></div>
 {publicView&&malState!=="ready"&&<small>{malState==="loading"?"Cargando filtros de MAL…":"Filtros de MAL temporalmente no disponibles."}</small>}
 <div aria-label="Navegación semanal" style={{display:"flex",alignItems:"center",justifyContent:"space-between",gap:8,flexWrap:"wrap",marginBottom:12}}><button type="button" aria-label="Semana anterior" disabled={weekOffset===0} onClick={()=>changeWeek(weekOffset-1)}>‹</button><div style={{textAlign:"center"}}><strong>{new Intl.DateTimeFormat("es-AR",{day:"numeric",month:"short",year:"numeric",timeZone:zone}).format(days[0])} – {new Intl.DateTimeFormat("es-AR",{day:"numeric",month:"short",year:"numeric",timeZone:zone}).format(days[6])}</strong><br/><small>{weekOffset===0?"Semana actual":weekOffset===1?"Próxima semana":"En "+weekOffset+" semanas"}</small></div><button type="button" aria-label="Semana siguiente" disabled={weekOffset===3} onClick={()=>changeWeek(weekOffset+1)}>›</button><button type="button" onClick={()=>{changeWeek(0);setSelectedDay(null);}}>Hoy</button></div>
 {loading&&<p role="status">Cargando calendario…</p>}{error&&<p role="alert">No se pudo actualizar: {error}</p>}
 <style>{`.schedule-day-picker{display:none}.schedule-week{display:grid;grid-template-columns:repeat(7,minmax(110px,1fr));gap:6px;min-width:812px}@media(max-width:700px){.schedule-day-picker{display:flex;gap:6px;flex-wrap:wrap;margin-bottom:12px}.schedule-week{grid-template-columns:minmax(0,1fr);min-width:0}.schedule-week .schedule-day:not(.schedule-selected){display:none}.schedule-day a{max-width:180px;display:inline-block!important;vertical-align:top;width:46%;margin-right:4%}}`}</style>
 <div className="schedule-day-picker" aria-label="Elegir día">{days.map(day=>{const key=dateKey(day);return <button type="button" key={key} aria-pressed={key===activeDay} onClick={()=>setSelectedDay(key)}>{new Intl.DateTimeFormat("es-AR",{weekday:"short",day:"numeric",timeZone:zone}).format(day)}</button>;})}</div>
 <div style={{overflowX:"auto"}}><div className="schedule-week">
 {days.map(day=>{const key=dateKey(day);const rows=filtered.filter(x=>dateKey(new Date(x.episodeDate))===key);return <div key={key} className={"schedule-day"+(key===activeDay?" schedule-selected":"")} style={{minWidth:0}}>
 <h3 style={{margin:"0 0 8px",padding:8,textAlign:"center",fontSize:13,borderRadius:6,background:key===today?"#7651b5":"transparent",color:key===today?"white":undefined}}>{new Intl.DateTimeFormat("es-AR",{weekday:"short",day:"numeric",month:"numeric",timeZone:zone}).format(day)}</h3>
 {rows.map(x=>{const delayed=x.airingStatus?.startsWith("delayed");return <a key={x.route+"-"+x.episodeDate+"-"+x.episodeNumber} href={"https://animeschedule.net/anime/"+encodeURIComponent(x.route)} target="_blank" rel="noreferrer" style={{display:"block",color:"inherit",textDecoration:"none",marginBottom:8}}>
 <div style={{fontSize:11,display:"flex",justifyContent:"space-between"}}><span>EP {x.episodeNumber}</span><span>{time(x.episodeDate)}</span></div>
 <div style={{position:"relative",aspectRatio:"2/3",background:"#25222d",borderRadius:5,overflow:"hidden"}}>
 {x.imageVersionRoute&&<img loading="lazy" alt="" src={"https://img.animeschedule.net/production/assets/public/img/"+x.imageVersionRoute} style={{width:"100%",height:"100%",objectFit:"cover"}} onError={e=>{e.currentTarget.style.display="none";}}/>}
 <span style={{position:"absolute",top:4,left:4,background:delayed?"#a14c25":"#29252e",color:"white",padding:"2px 4px",fontSize:10}}>{delayed?"RETRASADO":(x.airType||"sub").toUpperCase()}</span>
 <span style={{position:"absolute",bottom:0,left:0,right:0,padding:"20px 5px 6px",background:"linear-gradient(transparent,rgba(0,0,0,.95))",color:"white",fontSize:12,lineHeight:1.2}}>{x.title}</span></div>
 {delayed&&<small>{x.delayedText||"Retrasado"}{x.delayedUntil&&!x.delayedUntil.startsWith("0001")?" · "+x.delayedUntil.slice(0,10):""}</small>}
 </a>;})}{!rows.length&&!loading&&!error&&<small>Sin emisiones</small>}</div>;})}
 </div></div><p><small>Datos de emisión: <a href="https://animeschedule.net/" target="_blank" rel="noreferrer">AnimeSchedule</a></small></p></section>;
}
