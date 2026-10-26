"use client"

import { useState } from "react"
import { addToCart } from "@lib/data/cart"
import type { Presentation } from "@lib/ai-ui/contracts"
import { approxVnd } from "@lib/util/vnd"

type Card = Presentation["cards"][number]
type Quote = Card["quotes"][number]

const AVAILABILITY: Record<Quote["availability"], string> = {
  available: "Đủ hàng cho số lượng này",
  unavailable: "Không đủ hàng",
  unknown: "Chưa xác định tình trạng hàng",
}

function lowestPrice(quotes: Quote[]): string | null {
  const priced = quotes.filter((q) => q.amount !== null)
  if (!priced.length) return null
  const low = priced.reduce((a, b) =>
    Number(b.amount) < Number(a.amount) ? b : a
  )
  return withVnd(low)
}

/** "19.99 USD (≈ 500.000 đ)" */
function withVnd(quote: Quote): string {
  const vnd = approxVnd(quote.amount, quote.currency)
  return `${quote.amount} ${quote.currency}${vnd ? ` (${vnd})` : ""}`
}

/** One product as a shop card: image, link to the product page, price, sizes re-read from Medusa and add to cart. */
function ProductCard({ card, country }: { card: Card; country: string }) {
  const first =
    card.quotes.find((q) => q.availability === "available") ?? card.quotes[0]
  const [selected, setSelected] = useState<string | undefined>(first?.variantId)
  const [state, setState] = useState<"idle" | "adding" | "added" | "failed">(
    "idle"
  )
  const quote = card.quotes.find((q) => q.variantId === selected)
  const href = card.handle ? `/${country}/products/${card.handle}` : null
  const price = lowestPrice(card.quotes)
  const add = async () => {
    if (!quote || quote.availability !== "available") return
    setState("adding")
    try {
      await addToCart({
        variantId: quote.variantId,
        quantity: quote.quantity,
        countryCode: country,
      })
      setState("added")
    } catch {
      setState("failed")
    }
  }
  const title = (
    <h4 className="font-medium text-sm leading-5 break-words">{card.title}</h4>
  )
  return (
    <article
      className="rounded-xl border border-slate-200 bg-white overflow-hidden flex flex-col"
      data-testid="product-card"
    >
      {card.thumbnail && (
        <div className="aspect-[3/4] bg-slate-50">
          {/* Medusa-served product photo; the URL was validated as http(s) by projectPresentation. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={card.thumbnail}
            alt={card.title}
            loading="lazy"
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover"
          />
        </div>
      )}
      <div className="p-3 flex flex-col gap-2 flex-1">
        {href ? (
          <a href={href} className="hover:underline">
            {title}
          </a>
        ) : (
          title
        )}
        {card.demo && (
          <p className="text-xs text-amber-800">Dữ liệu minh họa</p>
        )}
        {card.matches.length > 0 && (
          <ul className="flex flex-wrap gap-1" aria-label="Khớp với yêu cầu">
            {card.matches.map((m) => (
              <li
                key={m}
                className="rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] text-emerald-800"
              >
                {m}
              </li>
            ))}
          </ul>
        )}
        {price && (
          <p className="text-sm font-semibold">
            {card.quotes.length > 1 ? "Từ " : ""}
            {price}
          </p>
        )}
        {card.quotes.length === 0 && (
          <p className="text-sm">Chưa có báo giá hiện tại.</p>
        )}
        {card.quotes.some((q) => q.label) && (
          <div
            className="flex flex-wrap gap-1"
            role="group"
            aria-label={`Chọn size cho ${card.title}`}
          >
            {card.quotes.map((q) => (
              <button
                key={q.variantId}
                type="button"
                onClick={() => {
                  setSelected(q.variantId)
                  setState("idle")
                }}
                aria-pressed={q.variantId === selected}
                className={
                  "min-w-[2.25rem] rounded-md border px-2 py-1 text-xs " +
                  (q.variantId === selected
                    ? "border-slate-900 bg-slate-900 text-white "
                    : "border-slate-300 ") +
                  (q.availability === "available"
                    ? ""
                    : "line-through text-slate-400")
                }
              >
                {q.label ?? "?"}
              </button>
            ))}
          </div>
        )}
        {quote && (
          <div className="text-xs text-slate-600 space-y-0.5">
            <p>{`Tổng cho ${quote.quantity}: ${
              quote.amount === null
                ? "Chưa có giá"
                : withVnd(quote)
            }`}</p>
            <p>{AVAILABILITY[quote.availability]}</p>
          </div>
        )}
        <div className="mt-auto pt-1 space-y-1">
          <button
            type="button"
            onClick={add}
            disabled={
              !quote ||
              quote.availability !== "available" ||
              quote.amount === null ||
              state === "adding"
            }
            className="w-full rounded-lg bg-slate-900 px-3 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed"
          >
            {state === "adding" ? "Đang thêm…" : "Thêm vào giỏ"}
          </button>
          {state === "added" && (
            <p role="status" className="text-xs text-emerald-700">
              Đã thêm vào giỏ.{" "}
              <a href={`/${country}/cart`} className="underline">
                Xem giỏ hàng
              </a>
            </p>
          )}
          {state === "failed" && (
            <p role="alert" className="text-xs text-red-700">
              Chưa thêm được vào giỏ. Bạn thử lại nhé.
            </p>
          )}
        </div>
      </div>
    </article>
  )
}

/** Side-by-side facts for a comparison answer, from the same re-read data as the cards. */
function CompareTable({ cards }: { cards: Card[] }) {
  const rows: Array<[string, (card: Card) => string]> = [
    ["Giá từ", (c) => lowestPrice(c.quotes) ?? "Chưa có giá"],
    [
      "Size còn hàng",
      (c) =>
        c.quotes
          .filter((q) => q.availability === "available")
          .map((q) => q.label ?? "?")
          .join(", ") || "Hết hàng",
    ],
    ["Khớp yêu cầu", (c) => c.matches.join(" · ") || "-"],
  ]
  return (
    <div className="overflow-x-auto rounded-xl border border-slate-200">
      <table className="w-full text-xs" aria-label="Bảng so sánh">
        <thead className="bg-slate-50">
          <tr>
            <th className="p-2 text-left font-medium text-slate-500" />
            {cards.map((c) => (
              <th key={c.productId} className="p-2 text-left font-medium">
                {c.title}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map(([label, value]) => (
            <tr key={label} className="border-t border-slate-100">
              <td className="p-2 text-slate-500 whitespace-nowrap">{label}</td>
              {cards.map((c) => (
                <td key={c.productId} className="p-2">
                  {value(c)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export default function ProductCards({
  cards,
  country,
  compare = false,
}: {
  cards: Card[]
  country: string
  compare?: boolean
}) {
  return (
    <div className="space-y-3">
      {compare && cards.length > 1 && <CompareTable cards={cards} />}
      <div className="grid gap-3 grid-cols-2 lg:grid-cols-3">
        {cards.map((card) => (
          <ProductCard key={card.productId} card={card} country={country} />
        ))}
      </div>
    </div>
  )
}
