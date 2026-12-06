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

test("only the feed owner can compose and publish from the mobile public page", async ({page}) => {
  await page.setViewportSize({width:390, height:844});
  await page.route("**/api/animelist?*", route => route.fulfill({json:{data:[], paging:{}}}));
  await page.route("**/api/workspace?*", route => route.fulfill({json:{version:0, record:null}}));
  let isOwner = false;
  let posted = 0;
  await page.route("**/api/publication?*", async route => {
    const publication = {challenges:[], feedPosts:[]};
    if (route.request().method() === "GET") return route.fulfill({json:{publication}});
    if (!isOwner) return route.fulfill({status:403, json:{error:"Sin autorización"}});
    const {payload} = route.request().postDataJSON();
    if (payload.action === "verify") return route.fulfill({json:{ok:true}});
    posted++;
    return route.fulfill({json:{ok:true, publication:{...publication, feedPosts:[payload.post]}}});
  });
  const editor = page.getByRole("textbox", {name:"Publicación", exact:true});
  await page.goto("/share/vonpeco-challenges");
  await expect(page.getByRole("heading", {name:"Feed", exact:true})).toBeVisible();
  await expect(editor).toHaveCount(0);

  await page.evaluate(() => {
    localStorage.setItem("awc2027-vonpeco-workspace-v1", JSON.stringify({
      syncCode:"a".repeat(32) + "." + "b".repeat(64),
    }));
  });
  const denied = page.waitForResponse(response => response.request().method() === "POST" && response.status() === 403);
  await page.reload();
  await denied;
  await expect(editor).toHaveCount(0);

  isOwner = true;
  await page.reload();
  await expect(editor).toBeVisible();
  await expect(page.getByRole("button", {name:"Visibilidad: Pública"})).toBeVisible();
  await expect(page.getByRole("searchbox", {name:"Buscar publicaciones"})).toHaveCount(0);
  await page.getByRole("button", {name:"Más opciones"}).click();
  await editor.fill("Un borrador");
  await page.getByRole("button", {name:"Guardar borrador"}).click();
  await expect(page.getByText("Borradores (1)")).toBeVisible();
  expect(posted).toBe(0);

  await editor.fill("Nuevo episodio");
  await page.getByRole("button", {name:"Post", exact:true}).click();
  await expect(page.locator(".feed-post").getByText("Nuevo episodio")).toBeVisible();
  expect(posted).toBe(1);
});
