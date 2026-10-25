import { loadAssistant } from "@lib/ai-ui/server"
import { listProducts } from "@lib/data/products"
import AiChat from "@modules/chat/components/ai-chat"
import AiPreferences from "@modules/chat/components/ai-preferences"

export const dynamic = "force-dynamic"
export const metadata = { title: "Trợ lý mua sắm" }
export default async function AssistantPage({
  params,
  searchParams,
}: {
  params: Promise<{ countryCode: string }>
  searchParams: Promise<{ q?: string | string[]; product?: string | string[] }>
}) {
  const { countryCode } = await params
  const { q, product } = await searchParams
  // A question handed over by the "Hỏi trợ lý" button; it only fills the box, the shopper still presses Gửi.
  const prefill = typeof q === "string" ? q.slice(0, 300) : ""
  // The product asked about from its page: only its id comes from the URL; the name shown is read from the store.
  const focusId = typeof product === "string" && /^[a-zA-Z0-9_-]{1,128}$/.test(product) ? product : null
  const focusProduct = focusId
    ? (await listProducts({ countryCode, queryParams: { id: [focusId], limit: 1, fields: "id,title" } })
        .catch(() => null))?.response.products[0] ?? null
    : null
  const focus = focusProduct ? { id: focusProduct.id, title: focusProduct.title } : null
  const initial = await loadAssistant(countryCode)
  const authenticated = initial.ok && initial.data.authenticated
  const chat = (
    <AiChat
      country={countryCode}
      prefill={prefill}
      focus={focus}
      initial={initial.ok ? { ok: true, data: initial.data.session } : initial}
    />
  )
  return (
    <div className="bg-slate-50 text-slate-900">
      <div className="content-container py-8">
        <h1 className="text-2xl font-semibold">Trợ lý mua sắm</h1>
        <p className="text-slate-600 mt-2 mb-6 max-w-2xl text-sm">
          Hỏi bằng tiếng Việt (có dấu hay không dấu đều được): loại hàng, nam/nữ, màu, size, ngân sách hoặc chính sách
          đổi trả. Giá và tồn kho luôn được kiểm tra lại với cửa hàng.
        </p>
        {authenticated ? (
          <div className="grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(300px,1fr)] items-start">
            {chat}
            <AiPreferences country={countryCode} authenticated initial={initial.ok ? initial.data.settings : initial} />
          </div>
        ) : (
          <div className="max-w-4xl space-y-3">
            {chat}
            {/* Guests cannot save preferences, so a hint replaces the panel and the chat gets the width. */}
            <p className="text-sm text-slate-500">
              Đăng nhập để quản lý sở thích. Trợ lý sẽ nhớ size, màu bạn hay chọn (chỉ khi bạn đồng ý).{" "}
              <a className="underline" href={`/${countryCode}/account`}>
                Đăng nhập
              </a>
            </p>
          </div>
        )}
      </div>
    </div>
  )
}
