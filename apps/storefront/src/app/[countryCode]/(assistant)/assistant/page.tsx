import { loadAssistant } from "@lib/ai-ui/server"
import AiChat from "@modules/chat/components/ai-chat"
import AiPreferences from "@modules/chat/components/ai-preferences"

export const dynamic = "force-dynamic"
export const metadata = { title: "Trợ lý mua sắm" }
export default async function AssistantPage({ params }: { params: Promise<{ countryCode: string }> }) {
  const { countryCode } = await params
  const initial = await loadAssistant(countryCode)
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="bg-white border-b">
        <div className="max-w-7xl mx-auto px-6 py-5 flex justify-between gap-4">
          <a href={`/${countryCode}`} className="font-semibold">
            Medusa Store
          </a>
          <a className="text-sm underline" href={`/${countryCode}/account`}>
            Tài khoản
          </a>
        </div>
      </header>
      <div className="max-w-7xl mx-auto px-6 py-10">
        <p className="text-xs uppercase tracking-widest text-emerald-700 mb-3">Mua sắm có thông tin</p>
        <h1 className="text-3xl font-semibold">Trợ lý mua sắm</h1>
        <p className="text-slate-600 mt-3 mb-8 max-w-2xl">
          Tìm sản phẩm, trao đổi thêm nhu cầu, so sánh lựa chọn và xem nguồn chính sách ngay trong cuộc trò chuyện.
        </p>
        <div className="grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(320px,1fr)] items-start">
          <AiChat country={countryCode} initial={initial.ok ? { ok: true, data: initial.data.session } : initial} />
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
