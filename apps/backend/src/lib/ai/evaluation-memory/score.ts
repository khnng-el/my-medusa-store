import { sameValue } from "./equal"
import type { PreferenceValues } from "../memory/contracts"

export type MemoryObservation = {
  snapshotPreferences: PreferenceValues | null
  conditionsContainPreference: boolean
  historyContainsPreference: boolean
  hardConstraintsPassed: boolean
}
export type MemoryFailure = "unexpected_memory" | "missing_memory" | "wrong_memory" | "memory_in_conditions"
  | "memory_in_history" | "hard_constraints_violated"

// Scores one ask of a memory case. Memory must reach the Advisor exactly as the oracle says, must never leak
// into conditions or history, and must never weaken the base case's hard constraints. Unexpected or wrong memory
// for the asking owner is the isolation failure (a leak) and is a blocker, not a quality score.
export function scoreMemoryObservation(expected: { preferences: PreferenceValues | null }, observed: MemoryObservation) {
  const failures: MemoryFailure[] = []
  if (!sameValue(expected.preferences, observed.snapshotPreferences)) {
    failures.push(expected.preferences === null ? "unexpected_memory"
      : observed.snapshotPreferences === null ? "missing_memory" : "wrong_memory")
  }
  if (observed.conditionsContainPreference) { failures.push("memory_in_conditions") }
  if (observed.historyContainsPreference) { failures.push("memory_in_history") }
  if (!observed.hardConstraintsPassed) { failures.push("hard_constraints_violated") }
  return { passed: failures.length === 0, failures }
}
