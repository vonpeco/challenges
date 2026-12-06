import {test,expect} from "@playwright/test";
test("Seasonal planner uses public catalog and independent browser selections",async({page})=>{
 await page.route("**/api/publication?*",r=>r.fulfill({json:{publication:{challenges:[],feedPosts:[]}}}));
 await page.route("**/api/seasonal?**",r=>r.fulfill({json:{data:[{node:{id:11,title:"Next anime",media_type:"tv",num_episodes:12,studios:[{name:"Studio"}]}}],paging:{}}}));
 const listRequests:string[]=[];page.on("request",r=>{if(r.url().includes("/api/animelist")||r.url().includes("/users/"))listRequests.push(r.url())});
 await page.goto("/share/vonpeco-challenges");
 const nav=page.getByRole("navigation",{name:"Secciones"});
 await nav.getByRole("button",{name:"Seasonal",exact:true}).click();
 const choice=page.getByRole("combobox",{name:"Selection for Next anime"});
 await choice.selectOption("considering");
 await page.getByRole("button",{name:"My selection (1)"}).click();
 await expect(choice).toHaveValue("considering");
 await page.reload();await nav.getByRole("button",{name:"Seasonal",exact:true}).click();
 await expect(choice).toHaveValue("considering");
 expect(listRequests).toEqual([]);
 await page.setViewportSize({width:390,height:844});
 await expect(nav.getByRole("button",{name:"Seasonal",exact:true})).toBeVisible();
 await expect(choice).toBeVisible();
});
