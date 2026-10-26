import { Metadata } from "next"
import { Suspense } from "react"

import VerifyAccount from "@modules/account/components/verify-account"

export const metadata: Metadata = {
  title: "Xác minh email",
  description: "Xác minh địa chỉ email để hoàn tất đăng ký.",
}

export default function VerifyAccountPage() {
  return (
    <div className="w-full flex justify-center px-8 py-12">
      <Suspense
        fallback={
          <p className="text-base-regular text-ui-fg-base">
            Đang xác minh email của bạn...
          </p>
        }
      >
        <VerifyAccount />
      </Suspense>
    </div>
  )
}
