import { printSafeRunnerError, runEvaluation } from "../lib/ai/evaluation-runner"

export default async function aiSmoke(): Promise<void> {
  const args = process.argv.slice(2).filter((arg) => arg !== "--")
  await runEvaluation(args.length ? args.map((arg) => arg === "--offline" ? "--offline-smoke" : arg) : ["--limit", "1"])
}

if (require.main === module) {
  aiSmoke().catch(printSafeRunnerError)
}
