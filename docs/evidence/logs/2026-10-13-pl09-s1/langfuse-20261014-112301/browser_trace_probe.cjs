const fs=require("node:fs"),path=require("node:path")
const {chromium}=require("/Users/ngockhanh/Documents/my-medusa-store/apps/storefront/node_modules/@playwright/test")
const out=__dirname,root="http://127.0.0.1:13090"
const state=JSON.parse(fs.readFileSync(fs.readFileSync(path.join(out,"langfuse-owned-path.txt"),"utf8").trim(),"utf8"))
const payload=path.join(out,"telemetry-live-final")
const decodeSpan=s=>Object.fromEntries(s.attributes.filter(a=>a.key.startsWith("langfuse.observation.metadata.")).map(a=>[a.key.slice("langfuse.observation.metadata.".length),Object.values(a.value)[0]]))
const source=fs.readFileSync(path.join(payload,"python-otel-spans.jsonl"),"utf8").trim().split("\n").flatMap(l=>JSON.parse(l).spans)
const success=JSON.parse(fs.readFileSync(path.join(payload,"dashboard-correlation.json"),"utf8")).traceId
const failure=source.find(s=>s.name==="model" && decodeSpan(s).code==="auth").traceId
;(async()=>{
 const browser=await chromium.launch({channel:"chrome",headless:true})
 try{
  const page=await browser.newPage({viewport:{width:1600,height:1100}})
  await page.goto(root+"/auth/sign-in",{waitUntil:"domcontentloaded"})
  await page.locator('input[name="email"]').fill("pl09-local@example.test")
  await page.locator('input[name="password"]').fill(state.env.PL09_USER_PASSWORD)
  await page.getByRole("button",{name:"Sign in",exact:true}).click()
  await page.waitForURL(url=>!url.pathname.includes("auth"),{timeout:30000})
  const receipts=[]
  for(const [kind,id] of [["success",success],["failure",failure]]){
   await page.goto(root+"/project/pl09-test-project/traces/"+id,{waitUntil:"domcontentloaded"})
   await page.getByText("medusa.turn",{exact:true}).first().waitFor({timeout:30000})
   await page.waitForTimeout(1500)
   const text=await page.locator("body").innerText()
   for(const [k,v] of Object.entries(state.env))if(k!=="PL09_PROJECT" && text.includes(v))throw new Error("credential-visible")
   if(await page.locator('input[type="password"]').count())throw new Error("unexpected-password-field")
   const filename="dashboard-"+kind+"-trace.png"
   await page.screenshot({path:path.join(out,filename),fullPage:false})
   const receipt={kind,traceId:id,url:page.url(),screenshot:filename,text:text.slice(0,9000),buttons:await page.getByRole("button").allTextContents(),links:await page.locator('a[href]').evaluateAll(nodes=>nodes.filter(n=>n.getAttribute('href')?.startsWith('/project')).map(n=>({text:n.innerText,href:n.getAttribute('href')})))}
   receipts.push(receipt);console.log(JSON.stringify(receipt))
  }
  fs.writeFileSync(path.join(out,"browser-trace-probe.json"),JSON.stringify({evidenceLevel:"real-Chrome-authenticated-Langfuse-traces",receipts,browserClosed:true},null,2))
 }finally{await browser.close()}
})().catch(e=>{console.error(e.message);process.exitCode=1})
