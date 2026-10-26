/**
 * Reads the assistant's product reply, which the server renders in a fixed format (grounding.py render_advisor):
 * a header line, numbered blocks ("1. Title", "Thuộc tính từ nguồn: ...", "Báo giá: ...", "Tồn kho: ..."), a closing
 * note and optionally policy text. Returns a compact view for the chat bubble, or null for any other reply, which is
 * then shown as is. Plain text only: the chat history never renders links or images.
 */
export type ReplyItem = { title: string; price: string | null; size: string | null; stock: "in" | "out" | "unknown" }
export type ReplySummary = { compare: boolean; lead: string | null; items: ReplyItem[]; note: string | null; rest: string | null }

const HEADERS = ["Các lựa chọn có thể cân nhắc từ nguồn sản phẩm:", "So sánh từ nguồn sản phẩm:"]
const NOTE = "Mỗi lựa chọn có báo giá riêng; chưa là tổng giỏ hàng hoặc giá thanh toán cuối."

/** The server's reply when no quoted product meets every condition (grounding.py render_advisor, status no-match). */
export const NO_MATCH = "Chưa tìm thấy lựa chọn có báo giá đáp ứng điều kiện hiện tại."

/** The server's reply when the search found nothing to choose from (grounding.py render_advisor, status insufficient). */
export const INSUFFICIENT = "Chưa có đủ bằng chứng để chọn sản phẩm tư vấn."
/** The searched conditions before an empty answer (compare.py searched_line), one part per condition. */
const SEARCHED = /^Đang tìm: (.+)\.$/m
const RELAX: Array<[RegExp, string]> = [
  [/^màu /, "Bỏ điều kiện màu"], [/^size /, "Bỏ điều kiện size"], [/^họa tiết /, "Bỏ điều kiện họa tiết"],
  [/^tay áo /, "Bỏ điều kiện tay áo"], [/^(dưới|không quá) /, "Bỏ giới hạn giá"],
]

/** The server's question for a request that names nothing specific (shopping_help.py CLARIFY_TEXT). */
export const ASK_BACK = "Bạn muốn tìm đồ cho nam hay nữ, và loại nào"
/** The server's answer for something the store does not sell (shopping_help.py out_of_scope). */
export const NOT_SOLD = "Cửa hàng hiện chưa bán"
/** Size advice from height/weight starts like this (shopping_help.py size_advice). */
const SIZE_ADVICE = /^Với ((?:cao \d{3} cm)?(?: và )?(?:nặng \d{2,3} kg)?), size gợi ý/

/** Quick replies for the latest assistant message; each only fills the input box. */
export function quickReplies(text: string): string[] {
  // A server notice (budget conversion, size advice) may come first, one paragraph before the answer.
  const empty = [NO_MATCH, INSUFFICIENT].some((t) => text.startsWith(t) || text.includes("\n\n" + t))
  if (empty) {
    // One button per condition that was searched; without that line, the usual three.
    const searched = SEARCHED.exec(text)?.[1].split("; ")
    if (!searched) return ["Bỏ điều kiện màu", "Bỏ giới hạn giá", "Bỏ điều kiện size"]
    return RELAX.filter(([pattern]) => searched.some((part) => pattern.test(part))).map(([, label]) => label)
  }
  if (text.startsWith(ASK_BACK) || text.startsWith(NOT_SOLD)) return ["Áo nữ", "Váy & đầm nữ", "Áo nam", "Quần nam"]
  const measured = SIZE_ADVICE.exec(text)?.[1]?.replace(" và ", " ")
  if (measured && !summarizeReply(text)) {
    return ["Áo nam", "Quần nam", "Áo nữ", "Váy & đầm nữ"].map((kind) => `${kind} ${measured}`)
  }
  const summary = summarizeReply(text)
  if (!summary || summary.compare) return []
  return [
    ...(summary.items.length > 1 ? ["So sánh cái 1 và 2"] : []),
    ...(summary.items.some((i) => i.price) ? ["Có mẫu nào rẻ hơn không?"] : []),
    "Mẫu tương tự cái 1",
    "Phối đồ với cái 1",
  ]
}

export function summarizeReply(text: string): ReplySummary | null {
  // The product list may follow server paragraphs (size advice, budget conversion, "So sánh nhanh"): the lead.
  const split = Math.min(...HEADERS.map((h) => text.indexOf("\n\n" + h + "\n")).filter((i) => i > 0), Infinity)
  const leadText = Number.isFinite(split) ? text.slice(0, split) : null
  const body = leadText === null ? text : text.slice(split + 2)
  const header = HEADERS.find((h) => body.startsWith(h + "\n"))
  if (!header) return null
  const blocks = body.slice(header.length + 1).split("\n\n")
  const items: ReplyItem[] = []
  let index = 0
  for (; index < blocks.length; index++) {
    const lines = blocks[index].split("\n")
    const head = /^(\d+)\. (.+)$/.exec(lines[0] ?? "")
    if (!head || Number(head[1]) !== items.length + 1) break
    const field = (prefix: string) => lines.find((l) => l.startsWith(prefix))?.slice(prefix.length).trim() ?? null
    const price = /^([\d.]+ [A-Z]{3})/.exec(field("Báo giá:") ?? "")?.[1] ?? null
    const size = /(?:^|; )size: ([^;]+)/.exec(field("Thuộc tính từ nguồn:") ?? "")?.[1]?.trim() ?? null
    const stock = field("Tồn kho:")
    items.push({
      title: head[2].replace(/ \(dữ liệu demo\)$/, ""),
      price,
      size: size && size !== "chưa có dữ liệu" ? size : null,
      stock: stock?.startsWith("đủ") ? "in" : stock?.startsWith("không đủ") ? "out" : "unknown",
    })
  }
  if (!items.length) return null
  const after = blocks.slice(index)
  const note = after[0] === NOTE ? NOTE : null
  const rest = after.slice(note ? 1 : 0).join("\n\n").trim()
  return { compare: header.startsWith("So sánh"), lead: leadText, items, note, rest: rest || null }
}
