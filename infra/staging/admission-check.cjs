// Runs inside the backend image on the staging internal network:
//   node admission-check.cjs suite        two worker processes share Redis quota/concurrency
//   node admission-check.cjs probe        one admit; prints ok|unavailable and elapsed ms
const { fork } = require("node:child_process")
const mod = require("/app/src/lib/ai/public-turn/shared-admission.js")
const url = process.env.AI_ADMISSION_REDIS_URL
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const adm = () => new mod.SharedAdmission(mod.createRedisClient(url), "chk:" + process.env.RUN)

async function worker(task) {
  const a = adm()
  await sleep(300) // let the connection come up, then start together
  const out = []
  if (task.kind === "admit") {
    for (let i = 0; i < task.n; i++) out.push(await a.admit(task.rules))
  } else if (task.kind === "acquire") {
    for (let i = 0; i < task.n; i++) out.push(await a.acquire(task.rules, `${process.pid}-${i}`, task.ttl))
  }
  process.send(out)
  process.exit(0)
}

function run(task) {
  return new Promise((resolve) => {
    const child = fork(__filename, ["worker"], { env: { ...process.env, TASK: JSON.stringify(task) } })
    child.on("message", resolve)
  })
}
const count = (lists) => lists.flat().filter(Boolean).length

async function suite() {
  const results = {}
  const rate = await Promise.all([1, 2].map(() => run({ kind: "admit", n: 15, rules: [{ key: "r", limit: 20 }] })))
  results.sharedRate = { attempts: 30, admitted: count(rate), expected: 20 }

  const a = adm()
  await a.admit([{ key: "b", limit: 3 }]); await a.admit([{ key: "b", limit: 3 }]); await a.admit([{ key: "b", limit: 3 }])
  const blocked = await a.admit([{ key: "a", limit: 5 }, { key: "b", limit: 3 }])
  let aOnly = 0
  while (await a.admit([{ key: "a", limit: 5 }])) aOnly++
  results.allOrNothing = { blockedByB: blocked === false, aStillHadFullQuota: aOnly === 5 }

  const act = await Promise.all([1, 2].map(() => run({ kind: "acquire", n: 5, ttl: 60000, rules: [{ key: "c", limit: 4 }] })))
  results.sharedConcurrency = { attempts: 10, acquired: count(act), expected: 4 }
  await a.release([{ key: "c", limit: 4 }], "nonexistent")
  const full = await a.acquire([{ key: "c", limit: 4 }], "extra", 60000)
  results.stillFull = full === false

  await a.acquire([{ key: "t", limit: 1 }], "short", 300)
  const whileHeld = await a.acquire([{ key: "t", limit: 1 }], "other", 300)
  await sleep(450)
  const afterExpiry = await a.acquire([{ key: "t", limit: 1 }], "other2", 300)
  await a.release([{ key: "t", limit: 1 }], "other2")
  const afterRelease = await a.acquire([{ key: "t", limit: 1 }], "other3", 300)
  results.leases = { blockedWhileHeld: whileHeld === false, freeAfterTtl: afterExpiry === true, freeAfterRelease: afterRelease === true }
  console.log(JSON.stringify(results, null, 2))
  const pass = results.sharedRate.admitted === 20 && results.allOrNothing.blockedByB && results.allOrNothing.aStillHadFullQuota
    && results.sharedConcurrency.acquired === 4 && results.stillFull && Object.values(results.leases).every(Boolean)
  console.log(pass ? "SUITE PASS" : "SUITE FAIL")
  process.exit(pass ? 0 : 1)
}

async function probe() {
  const started = Date.now()
  let status = "ok"
  try { await adm().admit([{ key: "probe", limit: 1000 }]) } catch (e) { status = e.name === "AdmissionUnavailable" ? "unavailable" : "other:" + e.name }
  console.log(JSON.stringify({ status, ms: Date.now() - started }))
  process.exit(0)
}

const mode = process.argv[2]
if (mode === "worker") worker(JSON.parse(process.env.TASK))
else if (mode === "probe") probe()
else suite()
