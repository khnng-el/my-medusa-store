import { HttpTypes } from "@medusajs/types"
import { Text } from "@modules/common/components/ui"

type OrderDetailsProps = {
  order: HttpTypes.StoreOrder
  showStatus?: boolean
}

// Medusa's order and payment statuses as a shopper reads them; an unknown value is shown as it comes.
const STATUS: Record<string, string> = {
  not_fulfilled: "Chưa xử lý giao hàng", partially_fulfilled: "Đã xử lý một phần", fulfilled: "Đã xử lý giao hàng",
  partially_shipped: "Đã gửi một phần", shipped: "Đã gửi hàng", partially_delivered: "Đã giao một phần",
  delivered: "Đã giao hàng", not_paid: "Chưa thanh toán", awaiting: "Chờ thanh toán", authorized: "Đã xác nhận thanh toán",
  partially_authorized: "Đã xác nhận một phần", captured: "Đã thanh toán", partially_captured: "Đã thanh toán một phần",
  partially_refunded: "Đã hoàn tiền một phần", refunded: "Đã hoàn tiền", requires_action: "Cần thao tác thêm",
  canceled: "Đã hủy",
}

const OrderDetails = ({ order, showStatus }: OrderDetailsProps) => {
  const formatStatus = (str: string) => {
    if (STATUS[str]) return STATUS[str]
    const formatted = str.split("_").join(" ")

    return formatted.slice(0, 1).toUpperCase() + formatted.slice(1)
  }

  return (
    <div>
      <Text>
        Chúng tôi đã gửi thông tin xác nhận đơn hàng đến{" "}
        <span
          className="text-ui-fg-medium-plus font-semibold"
          data-testid="order-email"
        >
          {order.email}
        </span>
        .
      </Text>
      <Text className="mt-2">
        Ngày đặt:{" "}
        <span data-testid="order-date">
          {new Date(order.created_at).toLocaleDateString("vi-VN")}
        </span>
      </Text>
      <Text className="mt-2 text-ui-fg-interactive">
        Mã đơn hàng: <span data-testid="order-id">{order.display_id}</span>
      </Text>

      <div className="flex items-center text-compact-small gap-x-4 mt-4">
        {showStatus && (
          <>
            <Text>
              Trạng thái đơn hàng:{" "}
              <span className="text-ui-fg-subtle " data-testid="order-status">
                {formatStatus(order.fulfillment_status)}
              </span>
            </Text>
            <Text>
              Trạng thái thanh toán:{" "}
              <span
                className="text-ui-fg-subtle "
                sata-testid="order-payment-status"
              >
                {formatStatus(order.payment_status)}
              </span>
            </Text>
          </>
        )}
      </div>
    </div>
  )
}

export default OrderDetails
