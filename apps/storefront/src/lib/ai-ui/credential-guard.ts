import "server-only"
import * as React from "react"

// Protect ordinary Flight props. Development IO debug serialization bypasses
// React taint; request-context.ts separately avoids awaiting its private IO.
const taint = React as unknown as {
  experimental_taintObjectReference: (message: string, object: object) => void
  experimental_taintUniqueValue: (message: string, lifetime: object, value: string) => void
}
export function guardCredentials(container: object, values: (string | undefined)[]): void {
  if (
    typeof taint.experimental_taintObjectReference !== "function" ||
    typeof taint.experimental_taintUniqueValue !== "function"
  )
    throw new Error("UI_CONFIGURATION")
  taint.experimental_taintObjectReference("Server credentials are excluded from UI output", container)
  for (const value of values) {
    if (value) taint.experimental_taintUniqueValue("Server credentials are excluded from UI output", container, value)
  }
}
