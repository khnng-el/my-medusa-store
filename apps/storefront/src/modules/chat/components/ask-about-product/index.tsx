import { Button } from "@modules/common/components/ui"
import { ChatBubble } from "@medusajs/icons"
import LocalizedClientLink from "@modules/common/components/localized-client-link"

/**
 * "Hỏi trợ lý về sản phẩm này": opens the assistant focused on this product (by id, checked by Medusa) with a question
 * filled in but not sent, so "mẫu này" means exactly this product.
 */
export default function AskAboutProduct({ productId }: { productId: string }) {
  const href = `/assistant?product=${encodeURIComponent(productId)}&q=${encodeURIComponent("Mẫu này còn size nào?")}`
  return (
    <LocalizedClientLink href={href} data-testid="ask-assistant-about-product">
      <Button variant="secondary" className="w-full h-10 gap-2">
        <ChatBubble aria-hidden />
        Hỏi trợ lý về sản phẩm này
      </Button>
    </LocalizedClientLink>
  )
}
