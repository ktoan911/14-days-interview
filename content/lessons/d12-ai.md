## Đánh giá một hệ thống AI — từ dữ liệu tới vận hành

Một quy trình xuyên suốt cho mọi hệ thống: **dữ liệu → baseline → model → metric → phân tích lỗi → theo dõi khi chạy thật**.

## 1. Bộ đánh giá cho trợ lý tài liệu (RAG)

Tạo **50–200 câu hỏi thật**, mỗi câu có:

| Cột | Ví dụ |
|---|---|
| câu hỏi | "Thời hạn nộp hồ sơ hoàn tiền công tác?" |
| đáp án chuẩn | "30 ngày sau chuyến đi" |
| đoạn nguồn | Sổ tay tài chính, mục 4.2 |
| loại | có đáp án / **không có đáp án** / cần ghép 2 đoạn |

Nhớ thêm **câu hỏi mà tài liệu không trả lời được** để kiểm tra model có biết nói "không tìm thấy".

## 2. Đo riêng từng tầng

| Tầng | Câu hỏi | Metric đơn giản |
|---|---|---|
| Retrieval | đoạn nguồn đúng có trong top-k không? | **recall@k** = tỉ lệ câu có đoạn đúng trong top-k |
| Generation – đúng | câu trả lời có khớp đáp án chuẩn? | tỉ lệ đúng (chấm tay hoặc theo rubric) |
| Generation – bám nguồn | mọi khẳng định có nằm trong đoạn được trích? | **faithfulness** (tỉ lệ câu không bịa) |
| Từ chối | với câu không có đáp án, có nói "không tìm thấy"? | tỉ lệ từ chối đúng |

### Ví dụ đọc kết quả

100 câu: recall@5 = 0.92; đúng = 0.70; faithfulness = 0.95.
→ Retrieval khá tốt (92% có đoạn đúng) nhưng chỉ 70% trả lời đúng → nút thắt nằm ở **generation**: xem lại prompt, cách ghép đoạn, tài liệu mâu thuẫn. Nếu recall@5 chỉ 0.60 thì sửa retrieval trước.

## 3. Phân tích lỗi theo bằng chứng

Lấy các câu sai, gom nhóm nguyên nhân:

| Nhóm lỗi | Số câu | Ví dụ |
|---|---|---|
| thiếu đoạn đúng | 12 | bảng phí bị cắt đôi khi chunk |
| tài liệu cũ/mới mâu thuẫn | 7 | chính sách 2024 và 2026 |
| diễn giải sai | 5 | lấy nhầm điều kiện "thử việc" |
| không từ chối khi thiếu thông tin | 6 | bịa con số |

Sửa nhóm lớn nhất trước, rồi đo lại trên **cùng** bộ đánh giá.

## 4. Baseline cho trợ lý

Ví dụ baseline: tìm theo từ khóa và trả về nguyên đoạn khớp nhất (không có LLM). Nếu hệ thống RAG không tốt hơn rõ rệt → chưa đáng độ phức tạp.

## 5. Monitoring khi chạy thật

- **Dịch vụ:** lỗi, latency, chi phí token.
- **Đầu vào:** chủ đề câu hỏi mới, tài liệu mới chưa được index.
- **Chất lượng:** phản hồi người dùng (👍/👎), tỉ lệ "không tìm thấy", chấm mẫu định kỳ.
- **Phiên bản:** ghi lại phiên bản prompt, model, index để biết thay đổi nào gây giảm chất lượng.


## Tóm tắt

1. Bộ câu hỏi có đáp án + nguồn + câu không có đáp án.
2. Đo riêng retrieval (recall@k) và generation (đúng, bám nguồn, từ chối).
3. Gom lỗi theo nguyên nhân; sửa nhóm lớn nhất; đo lại cùng bộ.
4. Theo dõi dịch vụ, đầu vào, chất lượng và phiên bản.
