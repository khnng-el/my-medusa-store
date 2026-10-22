# Ghi bằng chứng thực hiện

Tạo một file Markdown cho mỗi task hoặc nhóm kiểm tra: `YYYY-MM-DD-Pxx-Tn.md`. Không tạo file giả báo thành công trước khi chạy. Báo cáo này chỉ dẫn tới kết quả kiểm tra, không chứa `.env`, API key, database URL có credential, cookie hoặc raw PII.

Mẫu nội dung khi thực hiện:

```markdown
# Evidence Pxx-Tn

Ngày/giờ: thời điểm thực hiện theo Asia/Ho_Chi_Minh
Commit/source: SHA và dirty diff có liên quan
Mục tiêu: hành vi được kiểm tra
Môi trường: Node, package manager, OS, adapter, DB dev/test; không ghi credential

## Các kiểm tra đã chạy

| Loại | Lệnh/hành động không có secret | Exit/kết quả quan sát | Kết luận |
|---|---|---|---|

## Phân biệt bằng chứng

Unit/mock: kết quả thực tế
DB integration: kết quả thực tế hoặc chưa chạy
Provider thật: kết quả thực tế hoặc chưa chạy
E2E UI → provider → tools: kết quả thực tế hoặc chưa chạy

## Cổng nghiệm thu

Checklist đã đạt và lý do; checklist chưa đạt và cách xử lý.

## Thay đổi và giới hạn

File sửa, tác động, lỗi còn lại, cách quay lại nếu cần.

## Bước tiếp theo

Task ID và đầu vào đã sẵn sàng.
```

Với eval, raw results nằm ngoài thư mục này theo cấu trúc quy định ở P05. Evidence chỉ ghi run ID, manifest/hash và đường dẫn. Trước khi commit raw result, kiểm tra chỉ chứa fixture hoặc dữ liệu đã được phép; loại token/cookie/header nhạy cảm.
