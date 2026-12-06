import { useEffect, useState } from "react";
import "./mal-banner.css";
import avatar from "../avatar.png";
import logo from "../mal-logo.webp";
type Entry = {node:{id:number;title?:string;main_picture?:{medium?:string;large?:string};num_episodes?:number;media_type?:string;average_episode_duration?:number};list_status?:{status?:string;score?:number;num_episodes_watched?:number;updated_at?:string}};
const statusLabels:Record<string,string>={watching:"Watching",completed:"Completed",on_hold:"On Hold",dropped:"Dropped",plan_to_watch:"Plan to Watch"};
function relativeUpdate(timestamp:number){
 const minutes=Math.max(0,Math.floor((Date.now()-timestamp)/60000));
 if(minutes===0)return "Just now";
 const [value,unit]=minutes<60?[minutes,"minute"] as const:minutes<1440?[Math.floor(minutes/60),"hour"] as const:[Math.floor(minutes/1440),"day"] as const;
 return new Intl.RelativeTimeFormat("en",{numeric:"always"}).format(-value,unit);
}
function RecentUpdates({entries}:{entries:Entry[]|null}){
 const recent=(entries??[]).flatMap(entry=>{
  const updated=Date.parse(entry.list_status?.updated_at??"");
  return Number.isFinite(updated)&&entry.node.title&&entry.list_status?.status?[{entry,updated}]:[];
 }).sort((a,b)=>b.updated-a.updated||a.entry.node.id-b.entry.node.id).slice(0,3);
 if(!recent.length)return null;
 return <section className="mal-recent-updates" aria-label="Last Anime Updates">
  <div className="mal-recent-heading"><h2>Last Anime Updates</h2><a href="https://myanimelist.net/history/VonPeco" target="_blank" rel="noopener noreferrer">Anime History ↗</a></div>
  <div className="mal-recent-list">{recent.map(({entry,updated})=>{
   const {node,list_status:status}=entry;
   const watched=Math.max(0,status?.num_episodes_watched??0);
   const total=typeof node.num_episodes==="number"&&node.num_episodes>0?node.num_episodes:undefined;
   const picture=node.main_picture?.medium||node.main_picture?.large;
   return <article className="mal-recent-item" key={node.id}>
    <a className="mal-recent-cover" href={"https://myanimelist.net/anime/"+node.id} tabIndex={-1} aria-hidden="true" target="_blank" rel="noopener noreferrer">{picture?<img src={picture} alt="" loading="lazy"/>:<span/>}</a>
    <div className="mal-recent-body">
     <a className="mal-recent-title" href={"https://myanimelist.net/anime/"+node.id} target="_blank" rel="noopener noreferrer" title={node.title}>{node.title}</a>
     {total?<progress aria-label={node.title+" episode progress"} max={total} value={Math.min(watched,total)}/>:<div className="mal-recent-unknown" aria-label="Total episodes unknown"/>}
     <div className="mal-recent-meta"><span>{statusLabels[status?.status??""]??status?.status} <b>{watched}/{total??"?"}</b> · Scored {status?.score||"—"}</span><time dateTime={new Date(updated).toISOString()} title={new Date(updated).toLocaleString()}>{relativeUpdate(updated)}</time></div>
    </div>
   </article>
  })}</div>
 </section>;
}
export default function MalBanner(){
 const [entries,setEntries]=useState<Entry[]|null>(null);
 const [error,setError]=useState(false);
 useEffect(()=>{const controller=new AbortController();async function load(){try{const all=new Map<number,Entry>();let offset=0;for(let page=0;page<100;page++){const response=await fetch("https://mal-awc2027.madcapsoru.workers.dev/api/animelist?user=VonPeco&offset="+offset,{signal:controller.signal});if(!response.ok)throw Error("MAL");const body=await response.json();if(!Array.isArray(body.data))throw Error("MAL");for(const item of body.data)all.set(item.node.id,item);if(!body.paging?.next){setEntries([...all.values()]);return;}if(!body.data.length)throw Error("MAL");offset+=body.data.length;}throw Error("MAL");}catch{if(!controller.signal.aborted)setError(true);}}void load();return()=>controller.abort();},[]);
 const count=(key:string)=>entries?.filter(e=>e.list_status?.status===key).length;
 const format=(key:string)=>entries?.filter(e=>e.node.media_type===key).length;
 const episodes=entries?.reduce((n,e)=>n+(e.list_status?.num_episodes_watched||0),0);
 const scores=entries?.map(e=>e.list_status?.score||0).filter(n=>n>0)||[];
 const mean=scores.length?(scores.reduce((a,b)=>a+b,0)/scores.length).toFixed(2):undefined;
 const show=(v:number|string|undefined)=>v??"—";
 const stats=[["▷","Watching",count("watching")],["☑","Completed",count("completed")],["▤","Episodes",episodes],["◷","Days",undefined],["Ⅱ","On Hold",count("on_hold")],["⊠","Dropped",count("dropped")],["◇","Franchises",undefined],["☆","Mean Score",mean]] as const;
 const formats=[["Anime",entries?.length],["TV",format("tv")],["Movie",format("movie")],["OVA",format("ova")],["Special",format("special")],["ONA",format("ona")],["Episodes",episodes]] as const;
 return <section className="mal-banner" aria-label="MyAnimeList statistics"><div className="mal-banner-avatar"><img className="mal-avatar-image" src={avatar} alt="VonPeco" /><div className="mal-profile-name"><strong>VonPeco</strong><a className="mal-mobile-profile" href="https://myanimelist.net/profile/VonPeco" target="_blank" rel="noreferrer">MAL Profile ↗</a></div></div><div className="mal-banner-main"><div className="mal-banner-top"><div className="mal-banner-brand"><a href="https://myanimelist.net/profile/VonPeco" target="_blank" rel="noreferrer"><span className="mal-logo-crop"><img src={logo} alt="MyAnimeList" /></span></a><strong>Years on MAL: <em>—</em></strong><small>myanimelist.net/profile/VonPeco</small></div><div className="mal-banner-stats">{stats.map(([icon,label,value])=><div key={label}><i aria-hidden="true"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">{icon==="▷"?<><rect x="3" y="3" width="18" height="18" rx="2"/><path d="m10 7 6 5-6 5z"/></>:icon==="☑"?<><rect x="3" y="3" width="18" height="18" rx="2"/><path d="m7 12 3 3 7-7"/></>:icon==="▤"?<><rect x="4" y="4" width="16" height="16" rx="2"/><path d="M8 8h8M8 12h8M8 16h8"/></>:icon==="◷"?<><circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/></>:icon==="Ⅱ"?<><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M9 8v8m6-8v8"/></>:icon==="⊠"?<><rect x="3" y="3" width="18" height="18" rx="2"/><path d="m8 8 8 8m0-8-8 8"/></>:icon==="◇"?<><rect x="9" y="2" width="6" height="6"/><rect x="2" y="16" width="6" height="6"/><rect x="16" y="16" width="6" height="6"/><path d="M12 8v4H5v4m7-4h7v4"/></>:<path d="m12 2 3 7 7 1-5 5 1 7-6-4-6 4 1-7-5-5 7-1z"/>}</svg></i><span>{label}</span><b>{show(value)}</b></div>)}</div></div><div className="mal-banner-formats">{formats.map(([label,value])=><div key={label}><b>{show(value)}</b><span>{label}</span></div>)}</div></div><RecentUpdates entries={entries}/>{error&&<small className="mal-banner-note">Estadísticas de MAL temporalmente no disponibles.</small>}</section>;
}
