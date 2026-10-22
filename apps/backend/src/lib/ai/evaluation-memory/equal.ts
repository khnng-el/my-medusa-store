// Structural equality by canonical JSON (sorted keys). Parsed zod objects and cloned plain objects can differ in
// prototype, which makes node:util isDeepStrictEqual report false differences.
function canonical(value: unknown): string {
  if (Array.isArray(value)) { return `[${value.map(canonical).join(",")}]` }
  if (value && typeof value === "object") {
    return `{${Object.keys(value).sort().map((key) => `${JSON.stringify(key)}:${canonical((value as Record<string, unknown>)[key])}`).join(",")}}`
  }
  return JSON.stringify(value) ?? "undefined"
}
export const sameValue = (a: unknown, b: unknown) => canonical(a) === canonical(b)
