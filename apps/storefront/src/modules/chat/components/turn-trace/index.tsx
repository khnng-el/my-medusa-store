import type { TurnStep, TurnUsage } from "@lib/ai-ui/contracts"

const AGENT: Record<TurnStep["agent"], string> = {
  coordinator: "Coordinator",
  product: "Product",
  support: "Support",
  advisor: "Advisor",
  compose: "Compose",
  medusa: "Medusa",
}
const TOOL: Record<string, string> = {
  catalog_search: "tìm trong catalog (RAG lai + bộ lọc Medusa)",
  catalog_get: "đọc sản phẩm theo mã",
  commerce_quote: "báo giá và tồn kho từng size",
  knowledge_retrieve: "truy xuất đoạn chính sách",
}
const RULE: Record<string, string> = {
  fast_path: "luật đọc trọn câu hỏi: không cần gọi LLM",
  keep_words: "giữ lại nam/nữ, loại hàng khách đã nói",
  clean_category: "sửa giá trị danh mục không hợp lệ",
  new_kind: "đổi loại hàng: bỏ bộ lọc của loại cũ",
  followup: "hỏi tiếp trên sản phẩm vừa gợi ý",
  size_advice: "tư vấn size theo chiều cao, cân nặng",
  ask_back: "hỏi lại vì câu còn quá chung",
  similar: "tìm mẫu tương tự (cùng loại, cùng nam/nữ)",
  outfit: "phối đồ cơ bản (áo với quần/chân váy, đầm với áo khoác)",
  out_of_scope: "cửa hàng không bán loại này: trả lời ngay, không gọi LLM",
  vnd_budget: "quy đổi ngân sách VND sang USD (tỷ giá demo)",
  cheapest: "sắp xếp theo giá thấp nhất",
  traits: "họa tiết, tay áo thành điều kiện lọc; dịp mặc thành từ tìm",
  compare: "so sánh nhanh: giá chênh, giống và khác nhau (từ dữ liệu)",
}
const ROUTE: Record<string, string> = {
  product: "tìm sản phẩm",
  policy: "chính sách",
  combined: "sản phẩm + chính sách",
  clarify: "hỏi lại khách",
}
const COMPOSE: Record<string, string> = {
  selected: "chọn sản phẩm đủ điều kiện, viết câu trả lời",
  no_match: "không có sản phẩm đủ điều kiện",
  insufficient: "chưa đủ dữ liệu để chọn",
}

function describe(step: TurnStep): string {
  if (step.kind === "model") {
    return {
      coordinator: "LLM hiểu yêu cầu, trả điều kiện tìm có cấu trúc",
      product: "LLM chọn công cụ",
      support: "LLM trả lời có trích nguồn",
      advisor: "LLM tư vấn",
    }[step.agent as "coordinator"] ?? "LLM"
  }
  if (step.kind === "tool") return TOOL[step.name ?? ""] ?? `công cụ ${step.name ?? ""}`
  if (step.kind === "rule") return `luật: ${RULE[step.name ?? ""] ?? step.name ?? ""}`
  if (step.kind === "route") return `phân luồng: ${ROUTE[step.name ?? ""] ?? step.name ?? ""}`
  if (step.kind === "compose") return COMPOSE[step.name ?? ""] ?? "viết câu trả lời"
  return "kiểm chứng sản phẩm, giá, trích dẫn rồi lưu"
}

/** How the last turn was handled, agent by agent: LLM calls, server rules, tools and Medusa's verification. */
export default function TurnTrace({ steps, usage }: { steps: TurnStep[]; usage: TurnUsage | null }) {
  if (!steps.length) return null
  return (
    <details className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs" aria-label="Hành trình xử lý">
      <summary className="cursor-pointer font-medium text-slate-700">Hành trình xử lý lượt vừa rồi</summary>
      <ol className="mt-2 space-y-1">
        {steps.map((step, i) => (
          <li key={i} className="flex items-baseline gap-2">
            <span
              className={
                "w-24 shrink-0 rounded px-1.5 py-0.5 text-center font-medium " +
                (step.kind === "model"
                  ? "bg-violet-100 text-violet-800"
                  : step.agent === "medusa"
                    ? "bg-emerald-100 text-emerald-800"
                    : "bg-slate-200 text-slate-700")
              }
            >
              {AGENT[step.agent]}
            </span>
            <span className={step.status === "error" ? "text-red-700" : "text-slate-700"}>
              {describe(step)}
              {step.status === "error" ? " (lỗi)" : ""}
            </span>
            {step.ms > 0 && <span className="ml-auto shrink-0 text-slate-400">{(step.ms / 1000).toFixed(1)} s</span>}
          </li>
        ))}
      </ol>
      {usage && (
        <p className="mt-2 text-slate-500">
          {usage.modelCalls} lần gọi LLM · {usage.toolCalls} lần gọi công cụ · tổng {(usage.totalMs / 1000).toFixed(1)} s.
          Màu tím: bước dùng LLM; còn lại là code và luật cố định.
        </p>
      )}
    </details>
  )
}
