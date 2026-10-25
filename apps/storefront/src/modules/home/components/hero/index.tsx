import { Button } from "@modules/common/components/ui"
import LocalizedClientLink from "@modules/common/components/localized-client-link"
import { ChatBubble } from "@medusajs/icons"

// Questions the assistant answers well on this catalog; each opens the assistant with it filled in.
const SAMPLE_QUESTIONS = ["Áo sơ mi nam kẻ caro size M dưới 30 đô", "Đầm đen đi tiệc", "Cao 1m6 nặng 50kg mặc size gì?"]

const Hero = () => {
  return (
    <div className="w-full border-b border-ui-border-base bg-ui-bg-subtle">
      <div className="content-container flex flex-col items-start gap-6 py-16 small:py-24">
        <p className="txt-compact-small-plus uppercase tracking-widest text-ui-fg-muted">Medusa Store</p>
        <h1 className="text-3xl small:text-5xl leading-tight font-normal text-ui-fg-base max-w-2xl">
          Thời trang nam nữ, có trợ lý AI tư vấn size, màu và giá.
        </h1>
        <p className="text-ui-fg-subtle max-w-xl">
          Hỏi bằng tiếng Việt như nói chuyện với người bán: trợ lý tìm đúng loại, đúng size, kiểm tra giá và tồn kho
          trước khi gợi ý.
        </p>
        <div className="flex flex-wrap gap-3">
          <LocalizedClientLink href="/store">
            <Button className="h-11 px-6">Mua sắm ngay</Button>
          </LocalizedClientLink>
          <LocalizedClientLink href="/assistant">
            <Button variant="secondary" className="h-11 px-6 gap-2">
              <ChatBubble aria-hidden />
              Hỏi trợ lý
            </Button>
          </LocalizedClientLink>
        </div>
        <ul className="flex flex-wrap gap-2" aria-label="Câu hỏi mẫu cho trợ lý">
          {SAMPLE_QUESTIONS.map((q) => (
            <li key={q}>
              <LocalizedClientLink
                href={`/assistant?q=${encodeURIComponent(q)}`}
                className="block rounded-full border border-ui-border-base bg-white px-3 py-1 text-small-regular text-ui-fg-subtle hover:text-ui-fg-base"
              >
                “{q}”
              </LocalizedClientLink>
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}

export default Hero
