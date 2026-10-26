import { Badge } from "@modules/common/components/ui"

const PaymentTest = ({ className }: { className?: string }) => {
  return (
    <Badge color="orange" className={className}>
      <span className="font-semibold">Chú ý:</span> Chỉ dùng cho thử nghiệm.
    </Badge>
  )
}

export default PaymentTest
