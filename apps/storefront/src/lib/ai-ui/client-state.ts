import type { Pending } from "./contracts"

export function readPending(raw: string | null, marker: string): Pending | null {
  try {
    if (!raw || raw.length > 26000) return null
    const v = JSON.parse(raw)
    if (
      !v ||
      Object.keys(v).sort().join() !== "expectedRevision,marker,message,requestId" ||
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
