import {useEffect,useState} from "react";
import {CalendarRange,Download,Upload} from "lucide-react";
import "./seasonal-planner.css";

const SEASONS=["winter","spring","summer","fall"] as const;
type Season=typeof SEASONS[number];
type Choice="planning"|"considering"|"skipping";
type Anime={id:number;title:string;cover:string;type:string;episodes:number|null;studios:string;source:string;synopsis:string;date:string;genres:string};
type Saved={anime:Anime;choice:Choice;year:number;season:Season};
type SavedMap=Record<string,Saved>;
const KEY="yojohan:seasonal-planner:v1";
const choices:Record<Choice,string>={planning:"Plan to Watch",considering:"Considering",skipping:"Not Interested"};
const validChoice=(v:unknown):v is Choice=>v==="planning"||v==="considering"||v==="skipping";
const label=(v:string)=>v.charAt(0).toUpperCase()+v.slice(1);
function nextSeason(){const d=new Date(),n=Math.floor(d.getMonth()/3)+1;return {year:d.getFullYear()+Math.floor(n/4),season:SEASONS[n%4]}}
function safeCover(v:unknown){if(typeof v!=="string")return "";try{const u=new URL(v);return u.protocol==="https:"&&u.hostname==="cdn.myanimelist.net"?u.href:""}catch{return ""}}
const str=(v:unknown,max=500)=>typeof v==="string"?v.slice(0,max):"";
function decode(raw:unknown):SavedMap{
 if(!raw||typeof raw!=="object"||Array.isArray(raw))throw Error("Invalid planner data");
 const result:SavedMap={};
 for(const [key,v] of Object.entries(raw)){
  if(!v||typeof v!=="object")throw Error("Invalid entry");
  const item=v as Saved,a=item.anime;
  if(!a||!Number.isSafeInteger(a.id)||a.id<=0||!validChoice(item.choice)||!SEASONS.includes(item.season)||!Number.isInteger(item.year)||item.year<1960||item.year>2100||key!==item.year+"-"+item.season+"-"+a.id)throw Error("Invalid planner entry");
  result[key]={choice:item.choice,year:item.year,season:item.season,anime:{id:a.id,title:str(a.title)||"Anime "+a.id,cover:safeCover(a.cover),type:str(a.type),episodes:Number.isInteger(a.episodes)&&Number(a.episodes)>0?a.episodes:null,studios:str(a.studios),source:str(a.source),synopsis:str(a.synopsis,3000),date:str(a.date),genres:str(a.genres)}};
 }
 return result;
}
function initial():SavedMap{try{return decode(JSON.parse(localStorage.getItem(KEY)||"{}"))}catch{return {}}}
function mapAnime(a:any):Anime{return {id:a.mal_id,title:str(a.title)||"Anime "+a.mal_id,cover:safeCover(a.images?.jpg?.large_image_url||a.images?.jpg?.image_url),type:str(a.type),episodes:Number.isInteger(a.episodes)&&a.episodes>0?a.episodes:null,studios:Array.isArray(a.studios)?a.studios.map((x:any)=>str(x?.name)).filter(Boolean).join(", "):"",source:str(a.source),synopsis:str(a.synopsis,3000),date:str(a.aired?.string),genres:Array.isArray(a.genres)?a.genres.map((x:any)=>str(x?.name)).filter(Boolean).join(", "):""}}
export default function SeasonalPlanner(){
 const [initialSeason]=useState(nextSeason);
 const [year,setYear]=useState(initialSeason.year),[season,setSeason]=useState<Season>(initialSeason.season);
 const [saved,setSaved]=useState<SavedMap>(initial);
 const [catalog,setCatalog]=useState<Anime[]>([]),[page,setPage]=useState(1),[next,setNext]=useState(false);
 const [loading,setLoading]=useState(true),[error,setError]=useState(""),[notice,setNotice]=useState("");
 const [retry,setRetry]=useState(0),[view,setView]=useState<"all"|"selected">("all"),[filter,setFilter]=useState<"all"|Choice>("all");
 const [query,setQuery]=useState("");
 const prefix=year+"-"+season+"-";
 useEffect(()=>{
  const listener=(e:StorageEvent)=>{if(e.key===KEY)setSaved(initial())};
  window.addEventListener("storage",listener);return()=>window.removeEventListener("storage",listener)
 },[]);
 useEffect(()=>{
  if(view!=="all")return;
  const ac=new AbortController();setLoading(true);setError("");setCatalog([]);setNext(false);
  async function load(){try{
   const res=await fetch("https://api.jikan.moe/v4/seasons/"+year+"/"+season+"?sfw=true&page="+page,{signal:ac.signal});
   if(!res.ok)throw Error(res.status===429?"Too many requests. Try again in a minute.":"Season catalog unavailable.");
   const data=await res.json();if(!Array.isArray(data.data))throw Error("Invalid catalog response.");
   if(!ac.signal.aborted){setCatalog([...new Map<number,Anime>(data.data.filter((x:any)=>Number.isSafeInteger(x?.mal_id)&&x.mal_id>0).map((x:any)=>[x.mal_id,mapAnime(x)])).values()]);setNext(data.pagination?.has_next_page===true)}
  }catch(e){if(!ac.signal.aborted)setError(e instanceof Error?e.message:"Catalog unavailable.")}
  finally{if(!ac.signal.aborted)setLoading(false)}
  }void load();return()=>ac.abort();
 },[year,season,page,retry,view]);
 function persist(value:SavedMap){try{localStorage.setItem(KEY,JSON.stringify(value));setSaved(value);setNotice("");return true}catch{setNotice("Could not save changes in this browser.");return false}}
 function change(a:Anime,value:string){const updated={...initial()},key=prefix+a.id;if(validChoice(value))updated[key]={anime:a,choice:value,year,season};else delete updated[key];persist(updated)}
 function selectSeason(y:number,s:Season){setYear(y);setSeason(s);setPage(1);setQuery("");setFilter("all")}
 function backup(){const blob=new Blob([JSON.stringify({version:1,selections:saved},null,2)],{type:"application/json"});const url=URL.createObjectURL(blob);const a=document.createElement("a");a.href=url;a.download="yojohan-seasonal-planner.json";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}
 async function restore(file?:File){if(!file)return;try{if(file.size>5_000_000)throw Error();const data=JSON.parse(await file.text());if(data.version!==1)throw Error();const incoming=decode(data.selections);if(persist({...initial(),...incoming}))setNotice("Selections imported. Other saved selections were preserved.")}catch{setNotice("Invalid planner backup. No selections changed.")}}
 const selected=Object.entries(saved).filter(([k])=>k.startsWith(prefix)).map(([,v])=>v);
 const list=(view==="selected"?selected.map(v=>v.anime):catalog).filter(a=>(!query||[a.title,a.studios,a.genres].join(" ").toLowerCase().includes(query.toLowerCase()))&&(filter==="all"||saved[prefix+a.id]?.choice===filter));
 return <section className="seasonal-planner">
 <header className="public-section-heading"><div><h2>Seasonal Planner</h2><p>Discover your next season</p></div><CalendarRange size={22} aria-hidden="true"/></header>
 <div className="seasonal-controls">
  <label>Season<select aria-label="Season" value={season} onChange={e=>selectSeason(year,e.target.value as Season)}>{SEASONS.map(s=><option key={s} value={s}>{label(s)}</option>)}</select></label>
  <label>Year<input aria-label="Year" type="number" min="1960" max="2100" value={year} onChange={e=>{const n=Number(e.target.value);if(Number.isInteger(n)&&n>=1960&&n<=2100)selectSeason(n,season)}}/></label>
  <button onClick={()=>{const s=nextSeason();selectSeason(s.year,s.season)}} type="button">Next season</button>
 </div>
 <div className="seasonal-summary">{Object.entries(choices).map(([key,name])=><div key={key}><strong>{selected.filter(e=>e.choice===key).length}</strong><span>{name}</span></div>)}</div>
 <div className="seasonal-controls"><button type="button" aria-pressed={view==="all"} onClick={()=>{setView("all");setFilter("all")}}>Browse</button><button type="button" aria-pressed={view==="selected"} onClick={()=>{setView("selected");setFilter("all")}}>My selection ({selected.length})</button>
 <select aria-label="Filter selection" value={filter} onChange={e=>setFilter(e.target.value as "all"|Choice)}><option value="all">All statuses</option>{Object.entries(choices).map(([v,l])=><option key={v} value={v}>{l}</option>)}</select>
 <input aria-label="Search visible anime" placeholder="Search visible titles" value={query} onChange={e=>setQuery(e.target.value)}/></div>
 <p className="seasonal-note">Your choices are stored only in this browser, separate from your MAL account. They are not published or synced with other devices. Catalog via <a href="https://jikan.moe/" target="_blank" rel="noopener noreferrer">Jikan</a>.</p>
 <div className="seasonal-controls"><button type="button" onClick={backup}><Download size={15}/> Export choices</button><label className="seasonal-import"><Upload size={15}/> Import choices<input aria-label="Import planner backup" type="file" accept="application/json,.json" onChange={e=>{void restore(e.target.files?.[0]);e.target.value=""}}/></label></div>
 {notice&&<p role="status" className="seasonal-note">{notice}</p>}
 {view==="all"&&loading?<p role="status">Loading season…</p>:view==="all"&&error?<div role="alert">{error} <button type="button" onClick={()=>setRetry(n=>n+1)}>Retry</button></div>:<>
 <div className="seasonal-list">{list.map(a=><article key={a.id} className="seasonal-card"><div className="seasonal-cover">{a.cover?<img src={a.cover} alt="" loading="lazy"/>:null}</div><div className="seasonal-info"><a className="seasonal-title" href={"https://myanimelist.net/anime/"+a.id} target="_blank" rel="noopener noreferrer">{a.title}</a>
 <p>{[a.type,a.episodes?a.episodes+" episodes":"Episodes TBA",a.studios].filter(Boolean).join(" · ")}</p>{a.genres&&<p>{a.genres}</p>}{a.source&&<p>Source: {a.source}</p>}{a.date&&a.date!=="Not available"&&<p>{a.date}</p>}
 <select aria-label={"Selection for "+a.title} value={saved[prefix+a.id]?.choice||""} onChange={e=>change(a,e.target.value)}><option value="">Not selected</option>{Object.entries(choices).map(([v,l])=><option value={v} key={v}>{l}</option>)}</select>
 {a.synopsis&&<details><summary>Synopsis</summary><p>{a.synopsis}</p></details>}</div></article>)}</div>
 {!list.length&&<p className="seasonal-note">No titles in this view.</p>}
 {view==="all"&&<div className="seasonal-pagination"><button type="button" disabled={page===1} onClick={()=>setPage(p=>p-1)}>Previous</button><span>Page {page}</span><button type="button" disabled={!next} onClick={()=>setPage(p=>p+1)}>Next</button></div>}
 </>}
 </section>
}
