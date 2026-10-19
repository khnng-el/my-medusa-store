export type ReadinessProbes = { database: () => Promise<unknown> }

export type ReadinessResult = {
  status: "ready" | "not_ready"
  checks: { database: boolean }
}

async function bounded(probe: () => Promise<unknown>, timeoutMs: number): Promise<boolean> {
  let timer: NodeJS.Timeout | undefined
  try {
    await Promise.race([
      probe(),
      new Promise((_, reject) => { timer = setTimeout(() => reject(new Error("timeout")), timeoutMs) }),
    ])
    return true
  } catch {
    return false
  } finally {
    if (timer) { clearTimeout(timer) }
  }
}

export async function checkReadiness(probes: ReadinessProbes, timeoutMs = 2000): Promise<ReadinessResult> {
  const database = await bounded(probes.database, timeoutMs)
  return { status: database ? "ready" : "not_ready", checks: { database } }
}
