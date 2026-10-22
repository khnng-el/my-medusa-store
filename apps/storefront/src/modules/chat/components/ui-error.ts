export function errorText(code: string): string {
  const messages: Record<string, string> = {
    UI_CONFIGURATION: "Trợ lý chưa được cấu hình cho cửa hàng này.",
    UI_REGION_UNAVAILABLE: "Chưa có vùng bán hàng cho quốc gia này.",
    UI_SESSION_MISSING: "Hãy bắt đầu một phiên trò chuyện.",
    UI_SESSION_INVALID: "Phiên cũ hết hạn hoặc tài khoản/vùng bán hàng đã thay đổi.",
    SESSION_UNAUTHORIZED: "Bạn không còn quyền truy cập phiên này.",
    SESSION_EXPIRED: "Phiên trò chuyện đã hết hạn.",
    UI_NETWORK: "Mất kết nối. Kết quả lượt này có thể đã được lưu; hãy thử lại cùng lượt.",
    TURN_IN_FLIGHT: "Lượt này đang xử lý. Chờ rồi thử lại cùng lượt.",
    TURN_TERMINAL: "Lượt này đã kết thúc với lỗi và không thể chạy lại.",
    TURN_EXPIRED: "Lượt này đã hết thời gian phục hồi.",
    TURN_QUOTA: "Phiên đã đạt giới hạn lượt.",
    SESSION_LIMIT: "Phiên đã đạt giới hạn lượt.",
    TURN_RATE_LIMIT: "Đang có nhiều yêu cầu. Chờ rồi thử lại cùng lượt.",
    SESSION_REVISION_CONFLICT: "Phiên đã đổi ở tab khác. Hãy tải lại phiên.",
    SESSION_REQUEST_CONFLICT: "Mã lượt đã dùng với nội dung khác. Hãy tải lại phiên.",
    MEMORY_CONFLICT: "Sở thích đã thay đổi ở tab khác. Tải lại trước khi lưu.",
    MEMORY_UNAUTHORIZED: "Đăng nhập để quản lý sở thích của bạn.",
    MEMORY_UNAVAILABLE: "Bộ nhớ sở thích chưa bật cho môi trường này.",
    MEMORY_CONSENT_REQUIRED: "Cần đồng ý trước khi lưu sở thích.",
    UI_ORIGIN_DENIED: "Yêu cầu không đến từ địa chỉ cửa hàng đã cấu hình.",
  }
  return messages[code] ?? "Chưa thể hoàn thành yêu cầu. Bạn có thể tải lại để kiểm tra trạng thái."
}
