## Vì sao accuracy chưa đủ?

Hệ thống cảnh báo máy bơm sắp hỏng. Trong 1.000 máy chỉ 10 máy hỏng thật. Một model **luôn nói "không hỏng"** đạt accuracy 990/1000 = **99%** nhưng vô dụng — nó bỏ sót cả 10 máy. Khi lớp dương hiếm, cần metric khác.

## Confusion matrix

Quy ước: **positive (dương) = "hỏng"** — thứ ta muốn phát hiện.

| | Thật: hỏng | Thật: bình thường |
|---|---|---|
| **Dự đoán: hỏng** | **TP** (true positive) — bắt đúng | **FP** (false positive) — báo động nhầm |
| **Dự đoán: bình thường** | **FN** (false negative) — bỏ sót | **TN** (true negative) — đúng là bình thường |

Mẹo nhớ: chữ thứ hai (P/N) là **dự đoán**; chữ đầu (T/F) là dự đoán **đúng hay sai**.

## Ví dụ tính đầy đủ

100 máy, 10 máy hỏng thật. Model cảnh báo 12 máy, trong đó 8 máy hỏng thật.

- TP = 8 (cảnh báo và hỏng thật)
- FP = 12 − 8 = 4 (cảnh báo nhưng bình thường)
- FN = 10 − 8 = 2 (hỏng mà không cảnh báo)
- TN = 100 − 8 − 4 − 2 = 86

| Metric | Công thức | Tính | Ý nghĩa |
|---|---|---|---|
| Accuracy | (TP+TN)/tổng | 94/100 = 0.94 | tỉ lệ đúng chung |
| **Precision** | TP/(TP+FP) | 8/12 ≈ 0.67 | trong các **cảnh báo**, bao nhiêu là thật? |
| **Recall** | TP/(TP+FN) | 8/10 = 0.80 | trong các **máy hỏng thật**, bắt được bao nhiêu? |
| **F1** | 2·P·R/(P+R) | 2·0.67·0.8/1.47 ≈ 0.73 | cân bằng P và R |

## Precision hay recall? — Hỏi về **chi phí lỗi**

| Tình huống | Lỗi tốn kém hơn | Ưu tiên |
|---|---|---|
| Phát hiện hỏng hóc thiết bị an toàn | **FN** (bỏ sót → tai nạn) | **Recall** |
| Sàng lọc ung thư bước đầu | FN | Recall |
| Lọc spam vào thư mục rác | **FP** (email quan trọng bị giấu) | **Precision** |
| Gợi ý "mua thêm" trên trang | FP làm khó chịu, chi phí thấp | thường cân bằng (F1) |

Không có câu trả lời tuyệt đối: nêu **giả định chi phí**, rồi chọn.

## Ngưỡng quyết định (threshold)

Nhiều model trả ra **xác suất** (Day 5). Cảnh báo khi xác suất ≥ ngưỡng:
- Hạ ngưỡng 0.5 → 0.3: cảnh báo nhiều hơn → **recall tăng, precision giảm**.
- Tăng ngưỡng → ngược lại.

Vì vậy precision và recall thường **đánh đổi** nhau; chọn ngưỡng theo chi phí lỗi.


## Tóm tắt

1. Lớp hiếm → accuracy dễ đánh lừa.
2. TP, FP, FN, TN: chữ sau là dự đoán, chữ trước là đúng/sai.
3. Precision = độ tin của cảnh báo; Recall = độ phủ của lỗi thật.
4. Chọn theo chi phí FN vs FP; chỉnh threshold.
