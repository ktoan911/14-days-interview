## Mục tiêu hôm nay

Hiểu vì sao **accuracy** đánh lừa khi dữ liệu mất cân bằng, đọc được **confusion matrix** (TP, FP, FN, TN), tính và giải thích **precision, recall, F1**, biết chọn metric theo **chi phí của từng loại lỗi**, và hiểu vì sao đổi **ngưỡng (threshold)** làm precision và recall đánh đổi nhau.

## 1. Vì sao accuracy chưa đủ?

Hệ thống cảnh báo máy bơm sắp hỏng. Trong 1.000 máy chỉ 10 máy hỏng thật. Một model **luôn nói "không hỏng"** đạt accuracy 990/1000 = **99%** nhưng vô dụng — nó bỏ sót cả 10 máy. Khi lớp dương hiếm (gian lận, bệnh hiếm, hỏng hóc), cần metric nhìn riêng vào lớp đó.

## 2. Confusion matrix

Quy ước: **positive (dương) = "hỏng"** — thứ ta muốn phát hiện.

| | Thật: hỏng | Thật: bình thường |
|---|---|---|
| **Dự đoán: hỏng** | **TP** (true positive) — bắt đúng | **FP** (false positive) — báo động nhầm |
| **Dự đoán: bình thường** | **FN** (false negative) — bỏ sót | **TN** (true negative) — đúng là bình thường |

Mẹo nhớ: chữ thứ hai (P/N) là **dự đoán**; chữ đầu (T/F) là dự đoán **đúng hay sai**. FP còn gọi là lỗi loại I (báo động giả), FN là lỗi loại II (bỏ sót).

## 3. Precision, Recall, F1 — ví dụ tính đầy đủ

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
| **F1** | 2·P·R/(P+R) | ≈ 0.73 | trung bình điều hòa của P và R |

F1 dùng **trung bình điều hòa** nên bị kéo về phía số nhỏ hơn: P = 1.0, R = 0.1 cho F1 ≈ 0.18 chứ không phải 0.55. Muốn F1 cao thì cả hai đều phải khá.

Cùng phép tính bằng code, kèm model "luôn nói không hỏng":

```python
def confusion(y_true, y_pred):
    tp = sum(1 for t, p in zip(y_true, y_pred) if t == 1 and p == 1)
    fp = sum(1 for t, p in zip(y_true, y_pred) if t == 0 and p == 1)
    fn = sum(1 for t, p in zip(y_true, y_pred) if t == 1 and p == 0)
    tn = sum(1 for t, p in zip(y_true, y_pred) if t == 0 and p == 0)
    return tp, fp, fn, tn

def report(y_true, y_pred):
    tp, fp, fn, tn = confusion(y_true, y_pred)
    acc = (tp + tn) / len(y_true)
    precision = tp / (tp + fp) if tp + fp else 0.0
    recall = tp / (tp + fn) if tp + fn else 0.0
    f1 = 2 * precision * recall / (precision + recall) if precision + recall else 0.0
    return [round(acc, 2), round(precision, 2), round(recall, 2), round(f1, 2)]

y_true = [1] * 10 + [0] * 90
y_pred = [1] * 8 + [0] * 2 + [1] * 4 + [0] * 86
print(list(confusion(y_true, y_pred)))   # [8, 4, 2, 86]
print(report(y_true, y_pred))        # [0.94, 0.67, 0.8, 0.73]
print(report(y_true, [0] * 100))     # [0.9, 0.0, 0.0, 0.0]
```

Model "luôn nói không" vẫn có accuracy 0.9 nhưng recall = 0 — đúng cái bẫy ở mục 1.

## 4. Precision hay recall? — Hỏi về **chi phí lỗi**

| Tình huống | Lỗi tốn kém hơn | Ưu tiên |
|---|---|---|
| Phát hiện hỏng hóc thiết bị an toàn | **FN** (bỏ sót → tai nạn) | **Recall** |
| Sàng lọc ung thư bước đầu | FN (bệnh nhân không được khám thêm) | Recall |
| Lọc spam vào thư mục rác | **FP** (email quan trọng bị giấu) | **Precision** |
| Gợi ý "mua thêm" trên trang | FP làm khó chịu, chi phí thấp | thường cân bằng (F1) |

Không có câu trả lời tuyệt đối: nêu **giả định chi phí**, rồi chọn. Khi một bên quan trọng hơn nhưng vẫn muốn một con số, có thể dùng **F-beta** (F2 coi recall nặng hơn, F0.5 coi precision nặng hơn).

## 5. Ngưỡng quyết định (threshold)

Nhiều model trả ra **xác suất** (Day 5). Cảnh báo khi xác suất ≥ ngưỡng. Ví dụ 10 máy với điểm model và nhãn thật:

```python
scores = [0.95, 0.85, 0.7, 0.6, 0.45, 0.4, 0.35, 0.2, 0.1, 0.05]
labels = [1, 1, 0, 1, 1, 0, 1, 0, 0, 0]

def at_threshold(th):
    preds = [1 if s >= th else 0 for s in scores]
    _, p, r, f1 = report(labels, preds)
    return [p, r, f1]

print(at_threshold(0.8))   # [1.0, 0.4, 0.57]
print(at_threshold(0.5))   # [0.75, 0.6, 0.67]
print(at_threshold(0.3))   # [0.71, 1.0, 0.83]
```

| Ngưỡng | Precision | Recall | Nhận xét |
|---|---|---|---|
| 0.8 | 1.00 | 0.40 | cảnh báo ít, chắc chắn, bỏ sót nhiều |
| 0.5 | 0.75 | 0.60 | mặc định |
| 0.3 | 0.71 | 1.00 | bắt hết máy hỏng, thêm báo động nhầm |

Hạ ngưỡng → cảnh báo nhiều hơn → **recall tăng, precision thường giảm**. Vì vậy chọn ngưỡng trên **validation** theo chi phí lỗi, không mặc định 0.5. Để so sánh model **không phụ thuộc ngưỡng**, người ta dùng **ROC-AUC** hoặc **PR-AUC** (PR-AUC hợp hơn khi lớp dương rất hiếm).

Với nhiều lớp: tính precision/recall cho từng lớp rồi lấy trung bình — **macro** (mỗi lớp nặng như nhau) hoặc **weighted/micro** (theo số mẫu).

## Câu phỏng vấn thường gặp

**Q1. Why can accuracy be misleading?**

> On imbalanced data a trivial model can get high accuracy by always predicting the majority class. If only 1% of transactions are fraud, predicting "not fraud" every time gives 99% accuracy while catching zero fraud. That is why I look at the confusion matrix, precision and recall for the minority class.

**Q2. Explain precision and recall.**

> Precision is TP divided by all predicted positives: of the alerts I raised, how many were real. Recall is TP divided by all actual positives: of the real cases, how many I caught. Precision is hurt by false positives, recall is hurt by false negatives.

**Q3. When would you prioritize recall over precision?**

> When a false negative is much more expensive than a false positive, for example in cancer screening or detecting failures in safety equipment, where missing a case can be dangerous. A false alarm there only costs an extra check. For a spam filter it is the opposite: hiding an important email is worse, so I would favor precision.

**Q4. What is the F1 score and why use the harmonic mean?**

> F1 is the harmonic mean of precision and recall, 2PR divided by P plus R. The harmonic mean is dominated by the smaller value, so a model cannot get a high F1 by being great at one and terrible at the other. It is a useful single number when both error types matter and the classes are imbalanced.

**Q5. How does changing the decision threshold affect the metrics?**

> Lowering the threshold makes the model predict positive more often, which usually increases recall and decreases precision; raising it does the opposite. I pick the threshold on the validation set based on the business cost of false positives versus false negatives. To compare models independently of the threshold I use ROC-AUC or PR-AUC.

## Tóm tắt

1. Lớp hiếm → accuracy dễ đánh lừa; nhìn confusion matrix.
2. TP, FP, FN, TN: chữ sau là dự đoán, chữ trước là đúng/sai.
3. Precision = độ tin của cảnh báo; Recall = độ phủ của ca thật; F1 cân bằng hai cái.
4. Chọn metric theo chi phí FN vs FP.
5. Ngưỡng điều khiển đánh đổi precision–recall; chọn ngưỡng trên validation.
