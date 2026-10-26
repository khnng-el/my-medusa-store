import { Text, clx } from "@modules/common/components/ui"
import { approxVnd, VND_NOTE } from "@lib/util/vnd"
import { VariantPrice } from "types/global"

export default async function PreviewPrice({ price }: { price: VariantPrice }) {
  if (!price) {
    return null
  }

  const vnd = approxVnd(price.calculated_price_number, price.currency_code)

  return (
    <div className="flex flex-col items-end">
      <div className="flex items-center gap-x-2">
        {price.price_type === "sale" && (
          <Text
            className="line-through text-ui-fg-muted"
            data-testid="original-price"
          >
            {price.original_price}
          </Text>
        )}
        <Text
          className={clx("text-ui-fg-muted", {
            "text-ui-fg-interactive": price.price_type === "sale",
          })}
          data-testid="price"
        >
          {price.calculated_price}
        </Text>
      </div>
      {vnd && (
        <Text className="text-ui-fg-muted txt-compact-small" title={VND_NOTE} data-testid="price-vnd">
          {vnd}
        </Text>
      )}
    </div>
  )
}
