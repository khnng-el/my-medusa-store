"use client"

import { useEffect, useRef, useState } from "react"
import { deleteChat, forgetUnavailableChat, reloadChat, sendChat, startChat } from "@lib/data/ai-chat"
import type { Outcome, Pending, Presentation, Session, TurnStep, TurnUsage, UiError } from "@lib/ai-ui/contracts"
import { readPending } from "@lib/ai-ui/client-state"
import { quickReplies, summarizeReply } from "@lib/ai-ui/reply"
import { errorText } from "@lib/ai-ui/error-text"
import { approxVndOf } from "@lib/util/vnd"
import ProductCards from "../product-cards"
import TurnTrace from "../turn-trace"

const STORAGE = "ai-ui-pending-v1"
const button =
  "rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium hover:bg-slate-100 disabled:opacity-50 disabled:cursor-not-allowed"
const SUGGESTIONS = [
  "Áo sơ mi nam kẻ caro size M dưới 30 đô",
  "Đầm nữ màu đen đi tiệc",
  "Quần jeans nữ size 28",
  "Chính sách đổi trả thế nào?",
]
const STOCK = { in: "còn hàng", out: "hết hàng", unknown: "chưa rõ tồn kho" }
// While waiting there is no live progress from the server; the stage shown is estimated from elapsed time.
const STAGES = ["Hiểu yêu cầu", "Tìm sản phẩm", "Kiểm tra giá, tồn kho"]

/** Assistant text: product replies in the server's fixed format become a short list; the full text stays one click away. */
function AssistantText({ content }: { content: string }) {
  const summary = summarizeReply(content)
  if (!summary) return <p className="whitespace-pre-wrap break-words text-sm leading-6">{content}</p>
  return (
    <div className="text-sm leading-6 space-y-2">
      {summary.lead && <p className="whitespace-pre-wrap rounded-lg bg-white/70 p-2">{summary.lead}</p>}
      <p>
        {summary.compare
          ? `So sánh ${summary.items.length} sản phẩm:`
          : `Mình tìm được ${summary.items.length} lựa chọn phù hợp:`}
      </p>
      <ol className="space-y-1">
        {summary.items.map((item, i) => (
          <li key={i}>
            <span className="font-medium">
              {i + 1}. {item.title}
            </span>
            <span className="block text-xs text-slate-600">
              {[item.price && [item.price, approxVndOf(item.price)].filter(Boolean).join(" "), item.size && `size ${item.size}`,
                STOCK[item.stock]].filter(Boolean).join(" · ")}
            </span>
          </li>
        ))}
      </ol>
      {summary.rest && <p className="whitespace-pre-wrap break-words">{summary.rest}</p>}
      {summary.note && <p className="text-xs text-slate-500">Giá theo từng sản phẩm, chưa phải tổng giỏ hàng.</p>}
      <details className="text-xs text-slate-500">
        <summary className="cursor-pointer">Xem chi tiết từ nguồn</summary>
        <p className="whitespace-pre-wrap break-words mt-1">{content}</p>
      </details>
    </div>
  )
}

export default function AiChat({
  country,
  initial,
  prefill = "",
  focus = null,
}: {
  country: string
  initial: Outcome<Session | null>
  prefill?: string
  focus?: { id: string; title: string } | null
}) {
  const [session, setSession] = useState<Session | null>(initial.ok ? initial.data : null)
  const [error, setError] = useState<UiError | null>(initial.ok ? null : initial)
  const [pending, setPending] = useState<Pending | null>(null)
  const [message, setMessage] = useState(prefill.slice(0, 4000))
  // The product asked about from its page; sent with the next question, then the conversation carries it on.
  const [focused, setFocused] = useState(focus)
  const [busy, setBusy] = useState(false)
  const [hydrated, setHydrated] = useState(false)
  const [needsReload, setNeedsReload] = useState(false)
  const [notice, setNotice] = useState("")
  const [presentation, setPresentation] = useState<Outcome<Presentation> | null>(null)
  const [lastTurn, setLastTurn] = useState<{ steps: TurnStep[]; usage: TurnUsage | null } | null>(null)
  const [elapsed, setElapsed] = useState(0)
  // Scroll to the newest message when the conversation grows (not on first load).
  const latest = useRef<HTMLLIElement | null>(null)
  const seen = useRef<number | null>(null)
  const count = session?.history.length ?? 0
  useEffect(() => {
    if (seen.current !== null && count > seen.current) latest.current?.scrollIntoView({ behavior: "smooth", block: "start" })
    seen.current = count
  }, [count])
  useEffect(() => {
    if (!busy) return
    const started = Date.now()
    setElapsed(0)
    const timer = setInterval(() => setElapsed(Date.now() - started), 500)
    return () => clearInterval(timer)
  }, [busy])
  const [now, setNow] = useState(Date.now())
  useEffect(() => {
    try {
      setPending(session ? readPending(sessionStorage.getItem(STORAGE), session.marker) : null)
    } catch {
      setNotice("Trình duyệt không lưu được lượt chờ; hãy giữ tab mở khi thử lại.")
    }
    setHydrated(true)
    const timer = setInterval(() => setNow(Date.now()), 15000)
    return () => clearInterval(timer)
  }, [session])
  const store = (v: Pending | null) => {
    setPending(v)
    try {
      if (v) sessionStorage.setItem(STORAGE, JSON.stringify(v))
      else sessionStorage.removeItem(STORAGE)
    } catch {
      setNotice("Trình duyệt không lưu được lượt chờ; hãy giữ tab mở khi thử lại.")
    }
  }
  const perform = async (run: () => Promise<void>) => {
    setBusy(true)
    setError(null)
    setNotice("")
    try {
      await run()
    } catch {
      setError({ ok: false, code: "UI_NETWORK", retryable: true })
    } finally {
      setBusy(false)
    }
  }
  const send = async (value: Pending) => {
    const result = await sendChat(country, value)
    if (!result.ok) {
      setError(result)
      return
    }
    setSession(result.data.session)
    setPresentation(result.data.presentation)
    setFocused(null)
    setLastTurn({ steps: result.data.steps, usage: result.data.usage })
    store(null)
    setMessage("")
    setNotice(result.data.replayed ? "Đã lấy lại kết quả đã lưu; không tạo lượt mới." : "Đã lưu lượt trò chuyện.")
  }
  const invalid = error && ["SESSION_UNAUTHORIZED", "SESSION_EXPIRED", "UI_SESSION_INVALID"].includes(error.code)
  const expired = Boolean(session && session.expiresAt <= now)
  const canType = !busy && !pending && !needsReload && !invalid && !expired && (!session || session.revision < 60)
  return (
    <section
      aria-labelledby="chat-title"
      className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden"
    >
      <div className="p-6 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 id="chat-title" className="text-lg font-semibold">
            Cuộc trò chuyện
          </h2>
          <p className="text-sm text-slate-500">Tư vấn mua sắm và tra cứu chính sách</p>
        </div>
        {session && (
          <div className="flex gap-2">
            <button
              className={button}
              disabled={busy}
              onClick={() =>
                perform(async () => {
                  const r = await reloadChat(country)
                  if (!r.ok) setError(r)
                  else {
                    setSession(r.data)
                    setNeedsReload(false)
                    setPresentation(null)
                    setLastTurn(null)
                    setNotice("Đã tải lại lịch sử phiên.")
                  }
                })
              }
            >
              Tải lại phiên
            </button>
            <button
              className={button}
              disabled={busy}
              onClick={() => {
                if (!window.confirm("Xóa phiên và lịch sử trò chuyện này?")) return
                perform(async () => {
                  const r = await deleteChat(country)
                  if (!r.ok) setError(r)
                  else {
                    setSession(null)
                    setPresentation(null)
                    setLastTurn(null)
                    store(null)
                    setNotice("Đã xóa phiên.")
                  }
                })
              }}
            >
              Xóa phiên
            </button>
          </div>
        )}
      </div>
      <div className="p-6 min-h-[280px] space-y-4" aria-busy={busy}>
        {!session && !error && (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-slate-600">Bạn muốn tìm sản phẩm nào? Gõ câu hỏi bên dưới hoặc chọn một gợi ý.</p>
            <button
              className={button}
              disabled={busy || !hydrated}
              onClick={() =>
                perform(async () => {
                  const r = await startChat(country)
                  if (!r.ok) setError(r)
                  else {
                    setSession(r.data)
                    store(null)
                  }
                })
              }
            >
              Bắt đầu trò chuyện
            </button>
          </div>
        )}
        {(session ? session.history.length === 0 : !error) && (
          <div className="space-y-3">
            {session && (
              <p className="text-sm text-slate-500">
                Phiên mới sẵn sàng. Hãy mô tả nhu cầu, kích cỡ hoặc ngân sách của bạn.
              </p>
            )}
            <div className="flex flex-wrap gap-2" aria-label="Gợi ý câu hỏi">
              {SUGGESTIONS.map((text) => (
                <button
                  key={text}
                  type="button"
                  className="rounded-full border border-slate-300 px-3 py-1 text-xs hover:bg-slate-100"
                  onClick={() => setMessage(text)}
                >
                  {text}
                </button>
              ))}
            </div>
          </div>
        )}
        <ol aria-label="Lịch sử trò chuyện" className="space-y-4">
          {session?.history.map((row, i, rows) => (
            <li
              key={i}
              ref={i === rows.length - 1 ? latest : undefined}
              className={row.role === "user" ? "ml-8 rounded-xl bg-slate-100 p-4" : "mr-8 rounded-xl bg-emerald-50 p-4"}
            >
              <p className="text-xs font-semibold text-slate-500 mb-2">{row.role === "user" ? "Bạn" : "Trợ lý"}</p>
              {row.role === "assistant" ? (
                <>
                  <AssistantText content={row.content} />
                  {i === rows.length - 1 && !pending && quickReplies(row.content).length > 0 && (
                    <div className="flex flex-wrap gap-2 mt-3" aria-label="Gợi ý hỏi tiếp">
                      {quickReplies(row.content).map((text) => (
                        <button
                          key={text}
                          type="button"
                          className="rounded-full border border-emerald-300 bg-white px-3 py-1 text-xs hover:bg-emerald-100"
                          onClick={() => setMessage(text)}
                        >
                          {text}
                        </button>
                      ))}
                    </div>
                  )}
                </>
              ) : (
                <p className="whitespace-pre-wrap break-words text-sm leading-6">{row.content}</p>
              )}
            </li>
          ))}
        </ol>
        {presentation && (
          <div aria-label="Dữ liệu đã đọc lại từ Medusa" className="space-y-3">
            <h3 className="font-medium text-sm">Sản phẩm gợi ý</h3>
            <p className="text-xs text-slate-500">Giá, size và tồn kho vừa được kiểm tra lại với cửa hàng.</p>
            {!presentation.ok ? (
              <p className="text-sm">Chưa đọc được thẻ/nguồn. Lượt trò chuyện đã lưu; bạn có thể tải lại phiên.</p>
            ) : (
              <>
                {presentation.data.cards.length === 0 && (
                  <p className="text-sm text-slate-500">Không có sản phẩm để hiển thị cho lượt này.</p>
                )}
                <ProductCards
                  cards={presentation.data.cards}
                  country={country}
                  compare={Boolean(summarizeReply(session?.history.at(-1)?.content ?? "")?.compare)}
                />
                {presentation.data.sources.map((source) => (
                  <details key={source.passageId} className="rounded-lg border p-3" open>
                    <summary className="text-sm font-medium">
                      Nguồn {source.sourceId} · {source.version}
                      {source.demo ? " · Minh họa" : ""}
                    </summary>
                    <p className="text-sm whitespace-pre-wrap break-words mt-2">{source.text}</p>
                  </details>
                ))}
                {(presentation.data.missingProducts > 0 || presentation.data.missingSources > 0) && (
                  <p className="text-sm text-amber-800">
                    Một vài sản phẩm hoặc nguồn vừa thay đổi (giá, tồn kho) nên không còn hiển thị.
                  </p>
                )}
                {presentation.data.truncated && (
                  <p className="text-xs text-slate-500">Một số size khác không hiển thị ở đây; xem đủ trên trang sản phẩm.</p>
                )}
              </>
            )}
          </div>
        )}
        {!busy && lastTurn && <TurnTrace steps={lastTurn.steps} usage={lastTurn.usage} />}
        {pending && (
          <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm">
            <p className="font-medium">Lượt chưa xác nhận kết quả</p>
            <p className="whitespace-pre-wrap break-words mt-2">{pending.message}</p>
          </div>
        )}
        {busy && (
          <div className="rounded-xl border border-slate-200 p-3 space-y-2">
            <div className="flex items-center gap-2 text-sm text-slate-600">
              <span className="h-3 w-3 animate-spin rounded-full border-2 border-slate-300 border-t-slate-700" aria-hidden />
              <p role="status">Đang xử lý…</p>
              <span className="ml-auto text-xs text-slate-400">{Math.floor(elapsed / 1000)} s</span>
            </div>
            <ol className="flex flex-wrap items-center gap-2 text-xs" aria-label="Tiến trình ước lượng">
              {STAGES.map((stage, i) => {
                const current = Math.min(STAGES.length - 1, Math.floor(elapsed / 2500))
                return (
                  <li
                    key={stage}
                    className={
                      "rounded-full px-2 py-0.5 " +
                      (i < current
                        ? "bg-emerald-100 text-emerald-800"
                        : i === current
                          ? "bg-slate-900 text-white"
                          : "bg-slate-100 text-slate-400")
                    }
                  >
                    {stage}
                  </li>
                )
              })}
              <li className="text-slate-400">(ước lượng theo thời gian)</li>
            </ol>
          </div>
        )}
        {notice && (
          <p role="status" className="text-sm text-emerald-800">
            {notice}
          </p>
        )}
        {error && (
          <div role="alert" className="rounded-lg bg-red-50 p-4 text-sm text-red-800">
            <p>{errorText(error.code)}</p>
            <p className="text-[11px] mt-1 text-red-400">{error.code}</p>
          </div>
        )}
        {!session && error && !invalid && (
          <button className={button} disabled={busy} onClick={() => window.location.reload()}>
            Tải lại trang
          </button>
        )}
        {(invalid || expired) && (
          <button
            className={button}
            disabled={busy}
            onClick={() => {
              if (
                !window.confirm(
                  "Bỏ liên kết tới phiên cũ trên trình duyệt? Đây không phải yêu cầu xóa lịch sử trên server.",
                )
              )
                return
              perform(async () => {
                const r = await forgetUnavailableChat(country)
                if (!r.ok) setError(r)
                else {
                  setSession(null)
                  setPresentation(null)
                  store(null)
                }
              })
            }}
          >
            Bỏ liên kết phiên cũ
          </button>
        )}
        {pending && !busy && !invalid && !expired && (
          <div className="flex flex-wrap gap-2">
            <button
              className={button}
              disabled={Boolean(error && !error.retryable)}
              onClick={() => perform(() => send(pending))}
            >
              Thử lại cùng lượt
            </button>
            {error && !error.retryable && (
              <button
                className={button}
                onClick={() => {
                  if (window.confirm("Bỏ lượt đã báo lỗi? Hãy tải lại phiên để kiểm tra trước khi gửi nội dung mới.")) {
                    // The question goes back into the box, so it can be sent again after the reload.
                    setMessage(pending.message)
                    store(null)
                    setNeedsReload(true)
                    setError(null)
                    setNotice("Đã bỏ lượt lỗi. Hãy tải lại phiên trước khi gửi tiếp.")
                  }
                }}
              >
                Bỏ lượt lỗi
              </button>
            )}
          </div>
        )}
      </div>
      {(session || !error) && (
        <form
          className="p-6 border-t space-y-3"
          onSubmit={(event) => {
            event.preventDefault()
            if (!message.trim() || !canType) return
            const text = message.trim()
            const ask = (current: Session) => {
              const v: Pending = { marker: current.marker, requestId: crypto.randomUUID(), expectedRevision: current.revision,
                message: text, ...(focused ? { focusProductId: focused.id } : {}) }
              store(v)
              return send(v)
            }
            perform(async () => {
              if (session) return ask(session)
              // No session yet: the first question starts one, so there is no separate start step.
              const r = await startChat(country)
              if (!r.ok) return setError(r)
              setSession(r.data)
              await ask(r.data)
            })
          }}
        >
          {focused && (
            <p className="flex flex-wrap items-center gap-2 rounded-lg bg-slate-100 px-3 py-2 text-xs text-slate-700">
              <span>
                Đang hỏi về: <span className="font-medium">{focused.title}</span>
              </span>
              <button type="button" className="ml-auto underline" onClick={() => setFocused(null)}>
                Bỏ chọn
              </button>
            </p>
          )}
          <label htmlFor="chat-message" className="text-sm font-medium">
            Nhu cầu của bạn
          </label>
          <textarea
            id="chat-message"
            rows={3}
            maxLength={4000}
            value={message}
            onChange={(event) => setMessage(event.target.value)}
            disabled={!canType}
            className="w-full border rounded-xl p-3 text-sm disabled:bg-slate-50"
            placeholder="Ví dụ: tìm áo cotton size M…"
          />
          <div className="flex items-center justify-between gap-3">
            <p className="text-xs text-slate-500">
              {session
                ? `Lượt ${session.revision}/60 · Hết hạn ${new Date(session.expiresAt).toLocaleDateString("vi-VN")}`
                : "Phiên trò chuyện được tạo khi bạn gửi câu đầu tiên."}
            </p>
            <button
              className={button + " bg-slate-900 text-white hover:bg-slate-800"}
              disabled={!hydrated || !message.trim() || !canType}
            >
              Gửi
            </button>
          </div>
        </form>
      )}
    </section>
  )
}
