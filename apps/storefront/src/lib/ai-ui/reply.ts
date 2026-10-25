/**
 * Reads the assistant's product reply, which the server renders in a fixed format (grounding.py render_advisor):
 * a header line, numbered blocks ("1. Title", "Thuộc tính từ nguồn: ...", "Báo giá: ...", "Tồn kho: ..."), a closing
 * note and optionally policy text. Returns a compact view for the chat bubble, or null for any other reply, which is
 * then shown as is. Plain text only: the chat history never renders links or images.
 */
export type ReplyItem = { title: string; price: string | null; size: string | null; stock: "in" | "out" | "unknown" }
export type ReplySummary = { compare: boolean; items: ReplyItem[]; note: string | null; rest: string | null }

const HEADERS = ["Các lựa chọn có thể cân nhắc từ nguồn sản phẩm:", "So sánh từ nguồn sản phẩm:"]
const NOTE = "Mỗi lựa chọn có báo giá riêng; chưa là tổng giỏ hàng hoặc giá thanh toán cuối."

/** The server's reply when no quoted product meets every condition (grounding.py render_advisor, status no-match). */
export const NO_MATCH = "Chưa tìm thấy lựa chọn có báo giá đáp ứng điều kiện hiện tại."

/** Quick replies for the latest assistant message; each only fills the input box. */
export function quickReplies(text: string): string[] {
  if (text.startsWith(NO_MATCH)) return ["Bỏ điều kiện màu", "Bỏ giới hạn giá", "Bỏ điều kiện size"]
  const summary = summarizeReply(text)
  if (!summary || summary.compare) return []
  return [
    ...(summary.items.length > 1 ? ["So sánh cái 1 và 2"] : []),
    ...(summary.items.some((i) => i.price) ? ["Có mẫu nào rẻ hơn không?"] : []),
    "Cái thứ 1 còn size khác không?",
  ]
}

export function summarizeReply(text: string): ReplySummary | null {
  const header = HEADERS.find((h) => text.startsWith(h + "\n"))
  if (!header) return null
  const blocks = text.slice(header.length + 1).split("\n\n")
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
  return { compare: header.startsWith("So sánh"), items, note, rest: rest || null }
}
