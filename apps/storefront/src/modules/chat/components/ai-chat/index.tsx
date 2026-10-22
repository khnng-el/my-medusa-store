"use client"

import { useEffect, useState } from "react"
import { deleteChat, forgetUnavailableChat, reloadChat, sendChat, startChat } from "@lib/data/ai-chat"
import type { Outcome, Pending, Presentation, Session, UiError } from "@lib/ai-ui/contracts"
import { readPending } from "@lib/ai-ui/client-state"
import { errorText } from "../ui-error"

const STORAGE = "ai-ui-pending-v1"
const button =
  "rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium hover:bg-slate-100 disabled:opacity-50 disabled:cursor-not-allowed"

export default function AiChat({ country, initial }: { country: string; initial: Outcome<Session | null> }) {
  const [session, setSession] = useState<Session | null>(initial.ok ? initial.data : null)
  const [error, setError] = useState<UiError | null>(initial.ok ? null : initial)
  const [pending, setPending] = useState<Pending | null>(null)
  const [message, setMessage] = useState("")
  const [busy, setBusy] = useState(false)
  const [hydrated, setHydrated] = useState(false)
  const [needsReload, setNeedsReload] = useState(false)
  const [notice, setNotice] = useState("")
  const [presentation, setPresentation] = useState<Outcome<Presentation> | null>(null)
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
    store(null)
    setMessage("")
    setNotice(result.data.replayed ? "Đã lấy lại kết quả đã lưu; không tạo lượt mới." : "Đã lưu lượt trò chuyện.")
  }
  const invalid = error && ["SESSION_UNAUTHORIZED", "SESSION_EXPIRED", "UI_SESSION_INVALID"].includes(error.code)
  const expired = Boolean(session && session.expiresAt <= now)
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
          <div className="py-10 text-center">
            <p className="text-slate-600 mb-4">Chưa có cuộc trò chuyện. Bạn muốn tìm sản phẩm nào?</p>
            <button
              className={button + " bg-slate-900 text-white hover:bg-slate-800"}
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
        {session?.history.length === 0 && (
          <p className="text-sm text-slate-500">
            Phiên mới sẵn sàng. Hãy mô tả nhu cầu, kích cỡ hoặc ngân sách của bạn.
          </p>
        )}
        <ol aria-label="Lịch sử trò chuyện" className="space-y-4">
          {session?.history.map((row, i) => (
            <li
              key={i}
              className={row.role === "user" ? "ml-8 rounded-xl bg-slate-100 p-4" : "mr-8 rounded-xl bg-emerald-50 p-4"}
            >
              <p className="text-xs font-semibold text-slate-500 mb-2">{row.role === "user" ? "Bạn" : "Trợ lý"}</p>
              <p className="whitespace-pre-wrap break-words text-sm leading-6">{row.content}</p>
            </li>
          ))}
        </ol>
        {pending && (
          <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm">
            <p className="font-medium">Lượt chưa xác nhận kết quả</p>
            <p className="whitespace-pre-wrap break-words mt-2">{pending.message}</p>
          </div>
        )}
        {busy && (
          <p role="status" className="text-sm text-slate-600">
            Đang xử lý…
          </p>
        )}
        {notice && (
          <p role="status" className="text-sm text-emerald-800">
            {notice}
          </p>
        )}
        {error && (
          <div role="alert" className="rounded-lg bg-red-50 p-4 text-sm text-red-800">
            <p>{errorText(error.code)}</p>
            <p className="text-xs mt-1">{error.code}</p>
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
        {presentation && (
          <div aria-label="Dữ liệu đã đọc lại từ Medusa" className="border-t pt-4 space-y-3">
            <h3 className="font-medium text-sm">Sản phẩm và nguồn hiện tại</h3>
            <p className="text-xs text-slate-500">
              Thẻ được đọc lại theo vùng bán hàng và điều kiện của phiên. Câu tư vấn ở trên không chứng nhận mọi diễn
              giải của mô hình.
            </p>
            {!presentation.ok ? (
              <p className="text-sm">Chưa đọc được thẻ/nguồn. Lượt trò chuyện đã lưu; bạn có thể tải lại phiên.</p>
            ) : (
              <>
                {presentation.data.cards.length === 0 && (
                  <p className="text-sm text-slate-500">Không có sản phẩm để hiển thị cho lượt này.</p>
                )}
                <div className="grid gap-3 sm:grid-cols-2">
                  {presentation.data.cards.map((card) => (
                    <article key={card.productId} className="rounded-xl border p-4" data-testid="product-card">
                      <h4 className="font-semibold break-words">{card.title}</h4>
                      {card.demo && <p className="text-xs text-amber-800 mt-1">Dữ liệu minh họa</p>}
                      {card.quotes.length === 0 && <p className="text-sm">Chưa có báo giá hiện tại.</p>}
                      {card.quotes.map((q) => (
                        <div key={q.variantId} className="text-sm mt-3 space-y-1">
                          <p>
                            Tổng cho {q.quantity}: {q.amount === null ? "Chưa có giá" : `${q.amount} ${q.currency}`}
                          </p>
                          <p>
                            {q.availability === "available"
                              ? "Đủ hàng cho số lượng này"
                              : q.availability === "unavailable"
                                ? "Không đủ hàng"
                                : "Chưa xác định tình trạng hàng"}
                          </p>
                          <p className="text-xs text-slate-500">
                            Đọc lúc {new Date(q.observedAt).toLocaleTimeString("vi-VN")}
                          </p>
                        </div>
                      ))}
                    </article>
                  ))}
                </div>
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
                  <p className="text-sm text-amber-800">Một số sản phẩm hoặc nguồn không còn khớp dữ liệu hiện tại.</p>
                )}
                {presentation.data.truncated && <p className="text-xs">Chỉ hiển thị tối đa20 báo giá biến thể.</p>}
              </>
            )}
          </div>
        )}
      </div>
      {session && (
        <form
          className="p-6 border-t space-y-3"
          onSubmit={(event) => {
            event.preventDefault()
            if (!message.trim() || busy || pending || needsReload || invalid || expired || session.revision >= 60)
              return
            const v: Pending = {
              marker: session.marker,
              requestId: crypto.randomUUID(),
              expectedRevision: session.revision,
              message: message.trim(),
            }
            store(v)
            perform(() => send(v))
          }}
        >
          <label htmlFor="chat-message" className="text-sm font-medium">
            Nhu cầu của bạn
          </label>
          <textarea
            id="chat-message"
            rows={3}
            maxLength={4000}
            value={message}
            onChange={(event) => setMessage(event.target.value)}
            disabled={busy || Boolean(pending) || needsReload || Boolean(invalid) || expired || session.revision >= 60}
            className="w-full border rounded-xl p-3 text-sm disabled:bg-slate-50"
            placeholder="Ví dụ: tìm áo cotton size M…"
          />
          <div className="flex items-center justify-between gap-3">
            <p className="text-xs text-slate-500">
              Lượt {session.revision}/60 · Hết hạn {new Date(session.expiresAt).toLocaleDateString("vi-VN")}
            </p>
            <button
              className={button + " bg-slate-900 text-white hover:bg-slate-800"}
              disabled={
                busy ||
                !hydrated ||
                !message.trim() ||
                Boolean(pending) ||
                needsReload ||
                Boolean(invalid) ||
                expired ||
                session.revision >= 60
              }
            >
              Gửi
            </button>
          </div>
        </form>
      )}
    </section>
  )
}
