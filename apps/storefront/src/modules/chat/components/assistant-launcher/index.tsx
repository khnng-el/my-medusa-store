"use client"

import { useParams, usePathname } from "next/navigation"

/** Floating "Hỏi trợ lý" button on every store page; hidden on the assistant page itself and during checkout. */
export default function AssistantLauncher() {
  const pathname = usePathname() ?? ""
  const { countryCode } = useParams<{ countryCode: string }>()
  if (!countryCode || /\/(assistant|checkout)(\/|$)/.test(pathname)) return null
  return (
    <a
      href={`/${countryCode}/assistant`}
      className="fixed bottom-6 right-6 z-50 flex items-center gap-2 rounded-full bg-slate-900 px-5 py-3 text-sm font-medium text-white shadow-lg hover:bg-slate-800"
    >
      <svg aria-hidden viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z" strokeLinejoin="round" />
      </svg>
      Hỏi trợ lý
    </a>
  )
}
