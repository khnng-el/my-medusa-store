import { loadAssistant } from "@lib/ai-ui/server"
import AiChat from "@modules/chat/components/ai-chat"
import AiPreferences from "@modules/chat/components/ai-preferences"

export const dynamic = "force-dynamic"
export const metadata = { title: "Trợ lý mua sắm" }
export default async function AssistantPage({
  params,
  searchParams,
}: {
  params: Promise<{ countryCode: string }>
  searchParams: Promise<{ q?: string | string[] }>
}) {
  const { countryCode } = await params
  const { q } = await searchParams
  // A question handed over by the "Hỏi trợ lý" button; it only fills the box, the shopper still presses Gửi.
  const prefill = typeof q === "string" ? q.slice(0, 300) : ""
  const initial = await loadAssistant(countryCode)
  return (
    <div className="bg-slate-50 text-slate-900">
      <div className="content-container py-8">
        <h1 className="text-2xl font-semibold">Trợ lý mua sắm</h1>
        <p className="text-slate-600 mt-2 mb-6 max-w-2xl text-sm">
          Hỏi bằng tiếng Việt (có dấu hay không dấu đều được): loại hàng, nam/nữ, màu, size, ngân sách hoặc chính sách
          đổi trả. Giá và tồn kho luôn được kiểm tra lại với cửa hàng.
        </p>
        <div className="grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(300px,1fr)] items-start">
          <AiChat
            country={countryCode}
            prefill={prefill}
            initial={initial.ok ? { ok: true, data: initial.data.session } : initial}
          />
          <AiPreferences
            country={countryCode}
            authenticated={initial.ok && initial.data.authenticated}
            initial={initial.ok ? initial.data.settings : initial}
          />
        </div>
      </div>
    </div>
  )
}
