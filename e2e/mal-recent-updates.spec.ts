import {test,expect} from "@playwright/test";
test("MAL banner shows latest three valid updates and honest episode progress",async({page})=>{
 const now=Date.now();
 const entry=(id:number,title:string,hours:number,total?:number)=>({node:{id,title,num_episodes:total,media_type:"tv"},list_status:{status:"watching",num_episodes_watched:7,score:0,updated_at:new Date(now-hours*3600000).toISOString()}});
 await page.route("**/api/publication?*",r=>r.fulfill({json:{publication:{challenges:[],feedPosts:[]}}}));
 await page.route("**/api/animelist?*",r=>r.fulfill({json:{data:[entry(1,"Old update",24,20),entry(2,"Unknown total",1),entry(3,"Recent with total",2,11),entry(4,"Third update",3,51),{node:{id:5,title:"No timestamp"},list_status:{status:"watching"}}],paging:{}}}));
 await page.goto("/share/vonpeco-challenges");
 const updates=page.getByRole("region",{name:"Last Anime Updates"});
 await expect(updates).toBeVisible();
 await expect(updates.locator(".mal-recent-title")).toHaveText(["Unknown total","Recent with total","Third update"]);
 await expect(updates.locator(".mal-recent-unknown")).toHaveCount(1);
 await expect(updates.getByRole("progressbar",{name:"Recent with total episode progress"})).toHaveAttribute("max","11");
 await expect(updates.getByRole("progressbar",{name:"Recent with total episode progress"})).toHaveAttribute("value","7");
 await expect(updates.getByText("7/?",{exact:true})).toBeVisible();
 await page.setViewportSize({width:390,height:844});
 await expect(updates).toBeVisible();
 expect(await updates.evaluate(e=>e.scrollWidth<=e.clientWidth+1)).toBeTruthy();
});
