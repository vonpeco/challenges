import {useEffect,useMemo,useState} from "react";
import {History} from "lucide-react";
import "./anime-history.css";

type Entry={node:{id:number;title?:string;main_picture?:{medium?:string;large?:string}};list_status?:{status?:string;score?:number;finish_date?:string;updated_at?:string;num_episodes_watched?:number}};
const MONTHS=["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
const ZONE="America/Argentina/Buenos_Aires";
const dayKey=(date:Date)=>new Intl.DateTimeFormat("en-CA",{timeZone:ZONE,year:"numeric",month:"2-digit",day:"2-digit"}).format(date);
function finishPeriod(value?:string){
 const m=/^(\d{4})(?:-(0[1-9]|1[0-2])(?:-(0[1-9]|[12]\d|3[01]))?)?$/.exec(value??"");
 if(!m||Number(m[1])<1901||Number(m[1])>9999)return null;
 if(m[3]){const d=new Date(value+"T00:00:00Z");if(!Number.isFinite(d.getTime())||d.toISOString().slice(0,10)!==value)return null;}
 return {year:Number(m[1]),month:m[2]?Number(m[2]):null};
}
function mean(entries:Entry[]){const scores=entries.map(e=>e.list_status?.score).filter((v):v is number=>typeof v==="number"&&v>=1&&v<=10);return scores.length?(scores.reduce((a,b)=>a+b,0)/scores.length).toFixed(2):"—"}
function TitleList({entries,activity=false}:{entries:Entry[];activity?:boolean}){
 return <div className="history-titles">{entries.length?entries.map(e=><a key={e.node.id} className="history-title" href={"https://myanimelist.net/anime/"+e.node.id} target="_blank" rel="noopener noreferrer">
  <span className="history-cover">{e.node.main_picture?.medium||e.node.main_picture?.large?<img loading="lazy" alt="" src={e.node.main_picture?.medium||e.node.main_picture?.large}/>:null}</span>
  <span><strong>{e.node.title||"MAL #"+e.node.id}</strong><small>{activity?("Episode progress: "+(e.list_status?.num_episodes_watched??"—")+" · "+new Intl.DateTimeFormat("en-GB",{timeZone:ZONE,hour:"2-digit",minute:"2-digit"}).format(new Date(e.list_status!.updated_at!))):("Finished: "+(e.list_status?.finish_date||"Unknown"))}</small></span>
  <b>{e.list_status?.score||"—"}</b>
 </a>):<p className="history-note">No recorded titles for this selection.</p>}</div>;
}
export default function AnimeHistory(){
 const [entries,setEntries]=useState<Entry[]|null>(null);
 const [error,setError]=useState(false);
 const [selected,setSelected]=useState<string|null>(null);
 const [activeDay,setActiveDay]=useState<string|null>(null);
 useEffect(()=>{const controller=new AbortController();async function load(){try{
  const all=new Map<number,Entry>();let offset=0;
  for(let i=0;i<100;i++){const response=await fetch("https://mal-awc2027.madcapsoru.workers.dev/api/animelist?user=VonPeco&offset="+offset,{signal:controller.signal});
   if(!response.ok)throw Error("MAL");const body=await response.json();
   if(!Array.isArray(body.data))throw Error("MAL");
   for(const e of body.data){if(Number.isSafeInteger(e?.node?.id)&&e.node.id>0)all.set(e.node.id,e)}
   if(!body.paging?.next){if(!controller.signal.aborted)setEntries([...all.values()]);return;}
   if(!body.data.length)throw Error("MAL");offset+=body.data.length;
  }throw Error("MAL");
 }catch{if(!controller.signal.aborted)setError(true)}}void load();return()=>controller.abort()},[]);
 const data=useMemo(()=>{
  const groups=new Map<string,Entry[]>(),daily=new Map<string,Entry[]>(),years=new Set<number>();let unknown=0,yearOnly=0,dated=0;
  const add=(map:Map<string,Entry[]>,key:string,e:Entry)=>{const list=map.get(key)||[];list.push(e);map.set(key,list)};
  for(const e of entries??[]){
   const updated=Date.parse(e.list_status?.updated_at??"");
   if(Number.isFinite(updated)){add(daily,dayKey(new Date(updated)),e);dated++;}
   if(e.list_status?.status!=="completed")continue;
   const period=finishPeriod(e.list_status.finish_date);
   if(!period){add(groups,"unknown",e);unknown++;continue;}
   years.add(period.year);add(groups,String(period.year),e);
   if(period.month===null){yearOnly++;add(groups,"year-only",e);continue;}
   add(groups,period.year+"-"+period.month,e);
  }
  const sortedYears=[...years].sort((a,b)=>b-a);
  const max=Math.max(1,...sortedYears.flatMap(y=>MONTHS.map((_,i)=>groups.get(y+"-"+(i+1))?.length??0)));
  const days=Array.from({length:21},(_,i)=>{const key=dayKey(new Date(Date.now()-(20-i)*86400000));return {key,entries:daily.get(key)??[]}});
  return {groups,years:sortedYears,max,unknown,yearOnly,dated,days};
 },[entries]);
 const selection=selected??(data.years.length?String(data.years[0]):"unknown");
 const selectedEntries=data.groups.get(selection)??[];
 const recentTotal=data.days.reduce((n,d)=>n+d.entries.length,0);
 const day=activeDay??data.days.at(-1)?.key;
 const dayEntries=data.days.find(d=>d.key===day)?.entries??[];
 const peak=Math.max(1,...data.days.map(d=>d.entries.length));
 const selectionLabel=selection==="unknown"?"Unknown completion date":selection==="year-only"?"Year known, month unknown":selection.includes("-")?MONTHS[Number(selection.split("-")[1])-1]+" "+selection.split("-")[0]:selection;
 return <section className="anime-history">
  <header className="public-section-heading"><div><h2>History</h2><p>When I watched anime</p></div><History size={22} aria-hidden="true"/></header>
  {error?<p role="alert" className="history-note">MAL history is temporarily unavailable.</p>:!entries?<p role="status" className="history-note">Loading MAL list…</p>:<>
   <section className="history-card" aria-label="Recent list activity"><header><h3>Recent list activity</h3><a href="https://myanimelist.net/history/VonPeco/anime" target="_blank" rel="noopener noreferrer">MAL episode history ↗</a></header>
   <div className="history-summary"><div><strong>{data.dated?recentTotal:"—"}</strong><span>Titles last updated in 21 days</span></div><div><strong>{data.dated}</strong><span>Entries with update timestamps</span></div></div>
   <p className="history-note">Latest list update per title, not episodes watched. Earlier updates and individual viewing events are not included. Dates use Argentina time.</p>
   {data.dated>0&&<><div className="history-daily">{data.days.map(d=><button type="button" key={d.key} aria-label={d.key+": "+d.entries.length+" latest list updates"} aria-pressed={day===d.key} onClick={()=>setActiveDay(d.key)} title={d.key+" · "+d.entries.length}><span className="history-bar" style={{height:Math.max(2,d.entries.length/peak*100)+"%"}}/><small>{d.key.slice(-2)}</small></button>)}</div><h4>{day} · {dayEntries.length} updates</h4><TitleList entries={dayEntries} activity/></>}
   {!data.dated&&<p className="history-note">The MAL list did not return update timestamps.</p>}
   </section>
   <section className="history-card" aria-label="Completion by month"><header><h3>Completion by month</h3></header>
    <p className="history-note">Completed titles grouped by their recorded MAL finish date. Select a month or year to view its titles.</p>
    {data.years.length>0?<div className="history-heat-scroll"><table className="history-heat"><thead><tr><th>Year</th>{MONTHS.map(m=><th key={m}>{m}</th>)}<th>Total</th></tr></thead><tbody>
     {data.years.map(y=><tr key={y}><th><button type="button" aria-pressed={selection===String(y)} onClick={()=>setSelected(String(y))}>{y}</button></th>{MONTHS.map((m,i)=>{const key=y+"-"+(i+1),n=data.groups.get(key)?.length??0;return <td key={key}><button type="button" className="history-cell" style={{background:n?"rgba(165,117,217,"+(0.18+0.82*n/data.max)+")":"#211e2b"}} aria-label={m+" "+y+": "+n+" completed"} aria-pressed={selection===key} title={m+" "+y+" · "+n} onClick={()=>setSelected(key)}>{n||"·"}</button></td>})}<td>{data.groups.get(String(y))?.length??0}</td></tr>)}
    </tbody></table></div>:<p className="history-note">No completed titles with a recorded year.</p>}
    <div className="history-unknown">{data.unknown>0&&<button type="button" aria-pressed={selection==="unknown"} onClick={()=>setSelected("unknown")}>{data.unknown} without a finish date</button>}{data.yearOnly>0&&<button type="button" aria-pressed={selection==="year-only"} onClick={()=>setSelected("year-only")}>{data.yearOnly} without a finish month</button>}</div>
    <div className="history-selection"><h4>{selectionLabel}</h4><span>{selectedEntries.length} completed · Mean score {mean(selectedEntries)}</span></div>
    <TitleList entries={selectedEntries}/>
   </section>
  </>}
 </section>;
}
