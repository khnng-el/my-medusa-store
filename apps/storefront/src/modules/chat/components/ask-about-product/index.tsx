import { Button } from "@modules/common/components/ui"
import ChatBubble from "@modules/common/icons/chat-bubble"
import LocalizedClientLink from "@modules/common/components/localized-client-link"

/** "Hỏi trợ lý về sản phẩm này": opens the assistant with a question about this product filled in (not sent). */
export default function AskAboutProduct({ title }: { title: string }) {
  const question = `Mẫu ${title.slice(0, 200)} còn size nào? Mình cao bao nhiêu thì mặc size nào hợp?`
  return (
    <LocalizedClientLink href={`/assistant?q=${encodeURIComponent(question)}`} data-testid="ask-assistant-about-product">
      <Button variant="secondary" className="w-full h-10 gap-2">
        <ChatBubble aria-hidden />
        Hỏi trợ lý về sản phẩm này
      </Button>
    </LocalizedClientLink>
  )
}
