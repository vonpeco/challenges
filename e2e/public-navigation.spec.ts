import { test, expect } from "@playwright/test";
test("Public menu remains expanded and content aligned across sections",async({page})=>{
 await page.setViewportSize({width:1440,height:900});
 await page.route("**/api/publication?*",r=>r.fulfill({json:{publication:{challenges:[],feedPosts:[]}}}));
 await page.route("**/api/animelist?*",r=>r.fulfill({json:{data:[],paging:{}}}));
 await page.goto("/share/vonpeco-challenges");
 const nav=page.getByRole("navigation",{name:"Secciones"});
 const content=page.locator(".public-section-content");
 await expect(nav).toBeVisible();
 await expect(page.locator(".public-profile-card")).toBeVisible();
 await expect(page.locator(".mal-banner")).toHaveCount(0);
 await expect(nav.locator(".public-nav-toggle")).toHaveCount(0);
 for(const name of ["Feed","Challenges","Schedule","Ask Peco","Statistics"]){
  await expect(nav.getByRole("button",{name,exact:true}).locator("span")).toBeVisible();
 }
 const before=await content.boundingBox();
 await nav.getByRole("button",{name:"Challenges",exact:true}).click();
 await expect(page.getByRole("heading",{name:"Challenges",exact:true})).toBeVisible();
 expect((await content.boundingBox())?.x).toBe(before?.x);
 await nav.getByRole("button",{name:"Statistics",exact:true}).click();
 await expect(page.getByRole("heading",{name:"Statistics",exact:true})).toBeVisible();
 expect((await content.boundingBox())?.x).toBe(before?.x);
 await page.setViewportSize({width:1000,height:850});
 await expect(nav.getByRole("button",{name:"Feed",exact:true}).locator("span")).toBeVisible();
 await page.setViewportSize({width:390,height:844});
 await expect(nav.getByRole("button",{name:"Statistics",exact:true})).toBeVisible();
 await expect(nav.getByRole("button",{name:"Feed",exact:true}).locator("span")).toBeVisible();
 await expect(page.locator(".public-profile-card")).toBeHidden();
});
