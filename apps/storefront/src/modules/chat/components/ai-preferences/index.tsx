"use client"

import { useState } from "react"
import { changeSettings, readSettings } from "@lib/data/ai-chat"
import { SIZE_OPTIONS, COLOR_OPTIONS, CATEGORY_OPTIONS } from "@lib/ai-ui/contracts"
import type { Outcome, Settings, Preferences } from "@lib/ai-ui/contracts"
import { errorText } from "@lib/ai-ui/error-text"

const labels: Record<string, string> = {
  black: "Đen",
  white: "Trắng",
  blue: "Xanh dương",
  red: "Đỏ",
  green: "Xanh lá",
  yellow: "Vàng",
  pink: "Hồng",
  purple: "Tím",
  brown: "Nâu",
  gray: "Xám",
  beige: "Be",
  shirt: "Áo sơ mi",
  "t-shirt": "Áo thun",
  trousers: "Quần dài",
  jeans: "Jeans",
  dress: "Váy liền",
  skirt: "Chân váy",
  jacket: "Áo khoác",
  shoes: "Giày",
  accessories: "Phụ kiện",
}
const button = "rounded-lg border px-3 py-2 text-sm hover:bg-slate-50 disabled:opacity-50"

export default function AiPreferences({
  country,
  initial,
  authenticated,
}: {
  country: string
  initial: Outcome<Settings>
  authenticated: boolean
}) {
  const [state, setState] = useState(initial),
    [busy, setBusy] = useState(false),
    [notice, setNotice] = useState("")
  const [error, setError] = useState<string | null>(null)
  const run = async (action: () => Promise<Outcome<Settings>>) => {
    setBusy(true)
    setNotice("")
    setError(null)
    try {
      const r = await action()
      if (!r.ok) setError(r.code)
      else {
        setState(r)
        setNotice("Đã cập nhật sở thích.")
      }
    } catch {
      setError("UI_NETWORK")
    } finally {
      setBusy(false)
    }
  }
  return (
    <aside className="rounded-2xl border bg-white p-6 shadow-sm" aria-labelledby="preferences-title">
      <h2 id="preferences-title" className="text-lg font-semibold">
        Sở thích tự nguyện
      </h2>
      <p className="text-sm text-slate-500 mt-2">
        Chỉ lưu khi bạn đồng ý. Điều kiện bạn nêu trong lượt chat được ưu tiên. Không lưu toàn bộ hội thoại vào sở
        thích.
      </p>
      {!authenticated && (
        <p className="text-sm mt-4">
          Đăng nhập để quản lý sở thích.{" "}
          <a className="underline" href={`/${country}/account`}>
            Đến tài khoản
          </a>
        </p>
      )}
      {authenticated && !state.ok && (
        <p role="alert" className="text-sm mt-4">
          {errorText(state.code)}
        </p>
      )}
      {authenticated && state.ok && (
        <>
          <p className="text-sm mt-4" data-testid="preference-state">
            {state.data.enabled ? "Đang bật" : "Đang tắt"} · Phiên bản {state.data.revision}
          </p>
          {state.data.expiresAt && (
            <p className="text-xs text-slate-500">
              Hết hạn {new Date(state.data.expiresAt).toLocaleDateString("vi-VN")}
            </p>
          )}
          <PreferenceForm
            key={state.data.revision}
            settings={state.data}
            busy={busy}
            save={(value) => run(() => changeSettings(country, value))}
          />
          <div className="flex flex-wrap gap-2 mt-4">
            <button
              className={button}
              disabled={busy || !state.data.enabled}
              onClick={() =>
                run(() => changeSettings(country, { operation: "disable", expectedVersion: state.data.revision }))
              }
            >
              Tắt ghi nhớ
            </button>
            <button
              className={button}
              disabled={busy}
              onClick={() => {
                if (window.confirm("Xóa toàn bộ sở thích đã lưu?"))
                  run(() => changeSettings(country, { operation: "delete", expectedVersion: state.data.revision }))
              }}
            >
              Xóa sở thích
            </button>
          </div>
        </>
      )}
      {authenticated && (
        <button className={button + " mt-4"} disabled={busy} onClick={() => run(() => readSettings(country))}>
          Tải lại sở thích
        </button>
      )}
      {busy && (
        <p role="status" className="text-sm mt-3">
          Đang lưu…
        </p>
      )}
      {notice && (
        <p role="status" className="text-sm text-emerald-800 mt-3">
          {notice}
        </p>
      )}
      {error && (
        <p role="alert" className="text-sm text-red-800 mt-3">
          {errorText(error)} ({error})
        </p>
      )}
    </aside>
  )
}
function PreferenceForm({ settings, busy, save }: { settings: Settings; busy: boolean; save: (v: unknown) => void }) {
  const [values, setValues] = useState<Preferences>(settings.preferences ?? {}),
    [consent, setConsent] = useState(false),
    [days, setDays] = useState(7)
  const [amount, setAmount] = useState(settings.preferences?.budget?.amount ?? ""),
    [currency, setCurrency] = useState(settings.preferences?.budget?.currency ?? "VND")
  return (
    <form
      className="mt-4 space-y-4"
      onSubmit={(e) => {
        e.preventDefault()
        save({
          operation: settings.enabled ? "replace" : "enable",
          expectedVersion: settings.revision,
          preferences: { ...values, ...(amount ? { budget: { amount, currency } } : {}) },
          ttlDays: days,
          ...(settings.enabled ? {} : { consent: true }),
        })
      }}
    >
      {(
        [
          ["sizes", "Kích cỡ", SIZE_OPTIONS],
          ["colors", "Màu sắc", COLOR_OPTIONS],
          ["categories", "Loại sản phẩm", CATEGORY_OPTIONS],
        ] as const
      ).map(([field, title, options]) => (
        <fieldset key={field} disabled={busy}>
          <legend className="text-sm font-medium mb-2">{title}</legend>
          <div className="flex flex-wrap gap-2">
            {options.map((option) => (
              <label key={option} className="text-xs border rounded-md px-2 py-2 flex gap-1 items-center">
                <input
                  type="checkbox"
                  checked={values[field]?.includes(option) ?? false}
                  onChange={(e) => {
                    const next = e.target.checked
                      ? [...(values[field] ?? []), option]
                      : (values[field] ?? []).filter((x) => x !== option)
                    if (next.length > 6) return
                    const copy = { ...values }
                    if (next.length) copy[field] = next
                    else delete copy[field]
                    setValues(copy)
                  }}
                />
                {labels[option] ?? option}
              </label>
            ))}
          </div>
        </fieldset>
      ))}
      <div className="flex flex-wrap gap-2">
        <label className="text-sm">
          Ngân sách
          <input
            aria-label="Ngân sách"
            className="border rounded-md p-2 mt-1 w-full"
            inputMode="decimal"
            maxLength={17}
            pattern="(0|[1-9][0-9]{0,11})(\.[0-9]{1,4})?"
            value={amount}
            disabled={busy}
            onChange={(e) => {
              setAmount(e.target.value)
              const copy = { ...values }
              delete copy.budget
              setValues(copy)
            }}
          />
        </label>
        <label className="text-sm">
          Tiền tệ
          <select
            className="border p-2 rounded-md block mt-1"
            value={currency}
            disabled={busy}
            onChange={(e) => setCurrency(e.target.value)}
          >
            {["VND", "USD", "EUR", "GBP"].map((v) => (
              <option key={v}>{v}</option>
            ))}
          </select>
        </label>
      </div>
      <label className="text-sm block">
        Thời hạn lưu (ngày)
        <input
          className="border rounded-md p-2 block mt-1 w-20"
          type="number"
          min={1}
          max={30}
          value={days}
          disabled={busy}
          onChange={(e) => setDays(Number(e.target.value))}
        />
      </label>
      {!settings.enabled && (
        <label className="text-sm flex gap-2">
          <input type="checkbox" checked={consent} disabled={busy} onChange={(e) => setConsent(e.target.checked)} />
          Tôi đồng ý lưu sở thích để cá nhân hóa tư vấn.
        </label>
      )}
      <button className={button + " w-full"} disabled={busy || (!settings.enabled && !consent)}>
        {settings.enabled ? "Lưu thay đổi" : "Bật và lưu sở thích"}
      </button>
    </form>
  )
}
