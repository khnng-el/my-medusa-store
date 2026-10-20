import { AiError } from "./errors"

export type RuntimeConfigurationId = "B1" | "B2"
const PROMPT_VERSIONS = { B1: "b1-p03-v1", B2: "b2-pl12-v1" } as const

// The multi-agent configuration is a deployment-wide server setting, never a per-request or browser choice.
// B1 (separate Advisor) is the default. B2 drops the Advisor model call and is only supported without native
// checkpoints because the checkpoint graph is a separate implementation. Python must be started with the same
// value (AI_PYTHON_CONFIGURATION); Medusa announces it in `x-ai-configuration` and Python rejects a mismatch.
export function runtimeConfiguration(env: Record<string, string | undefined> = process.env):
  { configurationId: RuntimeConfigurationId; promptVersion: string } {
  const value = env.AI_RUNTIME_CONFIGURATION ?? "B1"
  if (value !== "B1" && value !== "B2") { throw new AiError("configuration") }
  if (value === "B2" && (env.AI_PYTHON_CHECKPOINT_MODE ?? "off") !== "off") { throw new AiError("configuration") }
  return { configurationId: value, promptVersion: PROMPT_VERSIONS[value] }
}
