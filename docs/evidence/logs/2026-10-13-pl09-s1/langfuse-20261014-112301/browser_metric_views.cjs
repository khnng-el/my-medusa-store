const fs=require("node:fs")
const path=require("node:path")
const { chromium }=require("/Users/ngockhanh/Documents/my-medusa-store/apps/storefront/node_modules/@playwright/test")
const out=__dirname
const state=JSON.parse(fs.readFileSync(fs.readFileSync(path.join(out,"langfuse-owned-path.txt"),"utf8").trim(),"utf8"))
;(async()=>{
 const browser=await chromium.launch({channel:"chrome",headless:true})
 try {
  const page=await browser.newPage({viewport:{width:1440,height:1000}})
  await page.goto("http://127.0.0.1:13090",{waitUntil:"domcontentloaded",timeout:30000})
  await page.waitForTimeout(1500)
  const before={url:page.url(),inputs:await page.locator("input").evaluateAll(nodes=>nodes.map(n=>({type:n.type,name:n.name,placeholder:n.placeholder}))),buttons:await page.getByRole("button").allTextContents(),text:(await page.locator("body").innerText()).slice(0,1500)}
  console.log(JSON.stringify(before))
  fs.writeFileSync(path.join(out,"browser-metrics-login-page.json"),JSON.stringify(before,null,2))
  if(await page.locator('input[name="email"]').count()){
   await page.locator('input[name="email"]').fill("pl09-local@example.test")
   await page.locator('input[type="password"]').fill(state.env.PL09_USER_PASSWORD)
   await page.getByRole("button",{name:"Sign in",exact:true}).click()
   await page.waitForURL(url=>!url.pathname.includes("auth"),{timeout:30000})
   await page.waitForTimeout(2000)
  }
  const listing=JSON.parse(fs.readFileSync(path.join(out,"browser-dashboard-views.json"),"utf8"))
  const native=[]
  for(const [kind,name] of [["latency","Langfuse Latency Dashboard"],["usage","Langfuse Usage Management"]]){
   const link=listing.links.find(l=>l.text===name)
   await page.goto("http://127.0.0.1:13090"+link.href,{waitUntil:"domcontentloaded"})
   await page.waitForTimeout(2200)
   const text=await page.locator("body").innerText()
   for(const [k,v] of Object.entries(state.env))if(k!=="PL09_PROJECT"&&text.includes(v))throw new Error("credential-visible")
   const screenshot="dashboard-native-"+kind+".png";await page.screenshot({path:path.join(out,screenshot),fullPage:false})
   native.push({kind,url:page.url(),text:text.slice(0,20000),screenshot})
  }
  await page.goto("file://"+path.join(out,"metadata-pilot.html"),{waitUntil:"load"})
  await page.screenshot({path:path.join(out,"metadata-pilot.png"),fullPage:true})
  fs.writeFileSync(path.join(out,"browser-metric-views.json"),JSON.stringify({native,pilotSnapshot:"metadata-pilot.html",source:"authenticated Langfuse API; final11traces136spans",screenshot:"metadata-pilot.png",browserClosed:true},null,2));console.log(JSON.stringify({native,pilotSnapshot:"metadata-pilot.html"}))
 } finally {await browser.close()}
})().catch(e=>{console.error(e.message);process.exitCode=1})
