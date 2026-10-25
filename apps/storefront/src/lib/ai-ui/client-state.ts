import type { Pending } from "./contracts"

export function readPending(raw: string | null, marker: string): Pending | null {
  try {
    if (!raw || raw.length > 26000) return null
    const v = JSON.parse(raw)
    if (
      !v ||
      !["expectedRevision,marker,message,requestId", "expectedRevision,focusProductId,marker,message,requestId"].includes(
        Object.keys(v).sort().join(),
      ) ||
      (v.focusProductId !== undefined &&
        (typeof v.focusProductId !== "string" || !/^[a-zA-Z0-9_-]{1,128}$/.test(v.focusProductId))) ||
      v.marker !== marker ||
      typeof v.requestId !== "string" ||
      !/^[a-zA-Z0-9_-]{1,128}$/.test(v.requestId) ||
      !Number.isInteger(v.expectedRevision) ||
      v.expectedRevision < 0 ||
      v.expectedRevision > 60 ||
      typeof v.message !== "string" ||
      !v.message.trim() ||
      v.message.length > 4000
    )
      return null
    return v
  } catch {
    return null
  }
}
