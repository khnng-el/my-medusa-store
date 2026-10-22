# 9. Kết luận

Trên 60 kịch bản held-out (fixture demo, một model, một lần chạy mỗi cấu hình, xem [kết quả](results.md)), kiến trúc multi-agent đầy đủ (B1) **không** vượt baseline một agent (B0): tỷ lệ đạt ràng buộc cứng 31,7% so với 61,7%. Phần lớn thất bại của B1 là timeout 20 s, nghĩa là chi phí độ trễ của thêm một agent (Advisor) trong ngân sách thời gian này. Cấu hình bỏ Advisor riêng (B2) đạt 70,0%, cao hơn B1 rõ rệt (+38,3 điểm, khoảng 95% [21,7; 53,3]) và chưa phân biệt được với B0 (+8,3, [-15,0; 33,3]).

Các kết luận chỉ áp dụng cho thiết lập này: dữ liệu giả lập nhỏ, một model, thời hạn cố định, oracle ràng buộc cứng, chưa đánh giá chất lượng tư vấn trên held-out, và chỉ một lần chạy nên chưa biết biến thiên giữa các lần (sai khác so với protocol, do giới hạn chi phí). Hướng tiếp theo cho đồ án tốt nghiệp: chạy lặp theo protocol, nới hoặc đo riêng độ trễ, review người trên held-out, dùng dữ liệu và model thật, và thử Advisor nhẹ hơn.
