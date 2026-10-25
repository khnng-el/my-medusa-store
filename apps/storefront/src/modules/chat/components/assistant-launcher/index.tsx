"use client"

import { useParams, usePathname } from "next/navigation"
import ChatBubble from "@modules/common/icons/chat-bubble"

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
      <ChatBubble aria-hidden />
      Hỏi trợ lý
    </a>
  )
}
