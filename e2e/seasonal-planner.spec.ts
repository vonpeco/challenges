import {test,expect} from "@playwright/test";
test("Seasonal planner uses public catalog and independent browser selections",async({page})=>{
 await page.route("**/api/publication?*",r=>r.fulfill({json:{publication:{challenges:[],feedPosts:[]}}}));
 await page.route("https://api.jikan.moe/v4/seasons/**",r=>r.fulfill({json:{data:[{mal_id:11,title:"Next anime",type:"TV",episodes:12,studios:[{name:"Studio"}]}],pagination:{has_next_page:false}}}));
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
