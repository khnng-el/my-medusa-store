import { Heading, Text } from "@modules/common/components/ui"

import InteractiveLink from "@modules/common/components/interactive-link"

const EmptyCartMessage = () => {
  return (
    <div className="py-48 px-2 flex flex-col justify-center items-start" data-testid="empty-cart-message">
      <Heading
        level="h1"
        className="flex flex-row text-3xl-regular gap-x-2 items-baseline"
      >
        Giỏ hàng
      </Heading>
      <Text className="text-base-regular mt-4 mb-6 max-w-[32rem]">
        Giỏ hàng đang trống. Xem sản phẩm hoặc hỏi trợ lý để được gợi ý đúng size và ngân sách.
      </Text>
      <div className="flex gap-x-6">
        <InteractiveLink href="/store">Xem sản phẩm</InteractiveLink>
        <InteractiveLink href="/assistant">Hỏi trợ lý</InteractiveLink>
      </div>
    </div>
  )
}

export default EmptyCartMessage
