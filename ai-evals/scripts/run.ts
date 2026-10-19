import { printSafeRunnerError, runEvaluation } from "../../apps/backend/src/lib/ai/evaluation-runner"

runEvaluation(process.argv.slice(2)).catch(printSafeRunnerError)
