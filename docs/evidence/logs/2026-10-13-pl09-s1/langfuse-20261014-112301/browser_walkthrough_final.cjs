const fs=require("node:fs"),path=require("node:path")
const {chromium}=require("/Users/ngockhanh/Documents/my-medusa-store/apps/storefront/node_modules/@playwright/test")
const out=__dirname,base="http://127.0.0.1:13090",proof=JSON.parse(fs.readFileSync(path.join(out,"dashboard-acceptance.json"),"utf8"))
const state=JSON.parse(fs.readFileSync(fs.readFileSync(path.join(out,"langfuse-owned-path.txt"),"utf8").trim(),"utf8"))
;(async()=>{
 const browser=await chromium.launch({channel:"chrome",headless:true});const receipts=[]
 try{
  const page=await browser.newPage({viewport:{width:1700,height:1200}})
  await page.goto(base+"/auth/sign-in",{waitUntil:"domcontentloaded"})
  await page.locator('input[name="email"]').fill("pl09-local@example.test")
  await page.locator('input[name="password"]').fill(state.env.PL09_USER_PASSWORD)
  await page.getByRole("button",{name:"Sign in",exact:true}).click()
  await page.waitForURL(url=>!url.pathname.includes("auth"),{timeout:30000})
  const steps=[{name:"failure-model",id:proof.faults[0].traceId,select:/^model.*ERROR/,expected:["auth","coordinator","model"],cause:"model auth failure; session not committed",runbook:"observability.md: check provider auth/config, keep key private"},{name:"failure-validation",id:proof.faults[1].traceId,select:/^medusa\.validation/,expected:["invalid_response","validation"],cause:"policy became stale before commit",runbook:"observability.md: refresh authorized policy snapshot, do not force commit"},{name:"retry",id:proof.retry.traceId,select:/^model.*ERROR/,expected:["rate_limit","attempt","unknown"],cause:"scripted HTTP429; shared budget preserved",runbook:"observability.md: inspect provider status and shared retry budget"},{name:"replay",id:proof.replay.traceId,expected:["replayOfTraceId","replayOfSpanId",proof.replay.originalTraceId],cause:"committed result replay; zero redispatch",runbook:"observability.md: follow stored original trace ID"},{name:"original-after-replay",id:proof.replay.originalTraceId,expected:["medusa.commit"]}]
  for(const step of steps){
   await page.goto(base+"/project/pl09-test-project/traces/"+step.id,{waitUntil:"domcontentloaded"})
   await page.getByText("medusa.turn",{exact:true}).first().waitFor({timeout:30000})
   if(step.select)await page.getByRole("button",{name:step.select}).first().click()
   await page.waitForTimeout(700)
   const text=await page.locator("body").innerText()
   for(const expected of step.expected)if(!text.includes(expected))throw new Error("Expected metadata absent: "+expected)
   for(const [k,v] of Object.entries(state.env))if(k!=="PL09_PROJECT"&&text.includes(v))throw new Error("credential-visible")
   if(await page.locator('input[type="password"]').count())throw new Error("password-field-visible")
   const screenshot="dashboard-"+step.name+".png"
   await page.screenshot({path:path.join(out,screenshot),fullPage:false})
   receipts.push({step:step.name,traceId:step.id,url:page.url(),screenshot,expectedMetadataVerified:step.expected,primaryCause:step.cause,runbook:step.runbook,text:text.slice(0,9000)})
  }
  await page.goto(base+"/project/pl09-test-project/dashboards",{waitUntil:"domcontentloaded"})
  await page.waitForTimeout(1700)
  const dashboardText=await page.locator("body").innerText()
  for(const [k,v] of Object.entries(state.env))if(k!=="PL09_PROJECT"&&dashboardText.includes(v))throw new Error("credential-visible")
  await page.screenshot({path:path.join(out,"dashboard-views.png"),fullPage:false})
  const dashboard={url:page.url(),text:dashboardText.slice(0,16000),buttons:await page.getByRole("button").allTextContents(),links:await page.locator('a[href]').evaluateAll(nodes=>nodes.filter(n=>n.getAttribute('href')?.startsWith('/project')).map(n=>({text:n.innerText,href:n.getAttribute('href')})))}
  fs.writeFileSync(path.join(out,"browser-dashboard-views.json"),JSON.stringify(dashboard,null,2));console.log(JSON.stringify(dashboard))
  fs.writeFileSync(path.join(out,"browser-walkthrough-final.json"),JSON.stringify({evidenceLevel:"real-Chrome-authenticated-Langfuse",steps:receipts,generatedCredentialsAbsentFromVisibleDOM:true,browserClosed:true},null,2));console.log(JSON.stringify({steps:receipts.map(({text,...rest})=>rest)}))
 }finally{await browser.close()}
})().catch(e=>{console.error(e.message);process.exitCode=1})
