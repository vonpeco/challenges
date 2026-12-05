// Deploy to the existing vonpeco-schedule Worker; keep ANIMESCHEDULE_TOKEN as an existing secret.
// No credentials are stored in this file.
const zone = "America/Argentina/Buenos_Aires";
const dateKey = d => new Intl.DateTimeFormat("en-CA",{timeZone:zone,year:"numeric",month:"2-digit",day:"2-digit"}).format(d);
const isoWeek = d => {
  const thursday = new Date(Date.UTC(d.getUTCFullYear(),d.getUTCMonth(),d.getUTCDate()));
  thursday.setUTCDate(thursday.getUTCDate()+3-((thursday.getUTCDay()+6)%7));
  const year = thursday.getUTCFullYear();
  return {year,week:Math.ceil(((thursday-Date.UTC(year,0,1))/86400000+1)/7)};
};
export default {
 async fetch(request,env) {
  const url=new URL(request.url);
  const headers={"Access-Control-Allow-Origin":"*","Access-Control-Allow-Methods":"GET, OPTIONS","Content-Type":"application/json; charset=utf-8","X-Content-Type-Options":"nosniff"};
  const reply=(data,status=200)=>new Response(JSON.stringify(data),{status,headers});
  if(url.pathname!=="/api/schedule")return reply({error:"Not found"},404);
  if(request.method==="OPTIONS")return new Response(null,{status:204,headers});
  if(request.method!=="GET")return reply({error:"Method not allowed"},405);
  const today=new Date(dateKey(new Date())+"T12:00:00Z");
  const allowed=Array.from({length:4},(_,i)=>{const d=new Date(today);d.setUTCDate(d.getUTCDate()+i*7);return isoWeek(d)});
  const y=url.searchParams.get("year"),w=url.searchParams.get("week");
  if((y===null)!==(w===null))return reply({error:"year and week are required together"},400);
  if(y!==null&&(!/^\d{4}$/.test(y)||!/^\d{1,2}$/.test(w)||!allowed.some(a=>a.year===Number(y)&&a.week===Number(w))))return reply({error:"Week outside supported range"},400);
  if(!env.ANIMESCHEDULE_TOKEN)return reply({error:"Schedule service unavailable"},503);
  const upstream=new URL("https://animeschedule.net/api/v3/timetables/sub");
  upstream.searchParams.set("tz",zone);
  if(y!==null){upstream.searchParams.set("year",y);upstream.searchParams.set("week",w);}
  try{
   const response=await fetch(upstream,{headers:{Authorization:"Bearer "+env.ANIMESCHEDULE_TOKEN,Accept:"application/json"},cf:{cacheEverything:true,cacheTtl:120}});
   if(!response.ok)return reply({error:"Schedule provider unavailable"},response.status===429?429:502);
   const data=await response.json();
   if(!Array.isArray(data))return reply({error:"Unexpected schedule response"},502);
   return reply(data);
  }catch{return reply({error:"Schedule provider unavailable"},502);}
 }
};
