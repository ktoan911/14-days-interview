## Ôn tập AI tuần 1 — ba ý hay nhầm nhất

### 1. Leakage

Câu hỏi kiểm tra cho **từng feature**: *"Vào đúng thời điểm cần dự đoán, giá trị này đã tồn tại chưa?"*

| Feature (dự đoán khách hàng có rời bỏ dịch vụ tháng sau) | Có sẵn lúc dự đoán? | Kết luận |
|---|---|---|
| số lần đăng nhập 30 ngày qua | có | dùng được |
| "đã gửi yêu cầu hủy" | **không** (xảy ra khi đã quyết định rời) | leakage |
| tổng tiền chi tiêu cả năm (gồm tháng sau) | **không** | leakage |

### 2. Overfitting và cách chẩn đoán bằng con số

| Train | Validation | Chẩn đoán | Thử gì |
|---|---|---|---|
| 0.99 | 0.70 | overfitting | regularization, model đơn giản hơn, thêm dữ liệu |
| 0.65 | 0.63 | underfitting | feature tốt hơn, model mạnh hơn |
| 0.90 | 0.60, nhưng validation là **mùa khác** | có thể **distribution shift** | so sánh phân phối, chia lại theo thời gian |
| 0.99 | 0.98, triển khai thật 0.70 | nghi **leakage** | kiểm tra từng feature |

Đừng khẳng định **một** nguyên nhân khi chưa có bằng chứng — nêu vài giả thuyết và **cách kiểm tra** từng cái.

### 3. Chọn metric theo mục tiêu

- Regression: **MAE** (dễ giải thích theo đơn vị), **RMSE** (phạt nặng lỗi lớn).
- Classification lớp hiếm: **precision / recall / F1**, không chỉ accuracy.
- Luôn so với **baseline**.

## Decision tree (nếu còn thời gian)

Cây quyết định là chuỗi câu hỏi có/không chia dữ liệu:

```text
nhiệt độ > 30?
 ├─ có → cuối tuần?
 │        ├─ có → dự đoán: 180 khách
 │        └─ không → 140 khách
 └─ không → 90 khách
```

- Mỗi nút chọn câu hỏi giúp **tách dữ liệu tốt nhất** (các nhóm con đồng nhất hơn).
- Lá = dự đoán (trung bình với regression, lớp chiếm đa số với classification).
- **Cây quá sâu** → mỗi lá chỉ còn vài mẫu → học thuộc nhiễu → overfitting. Giới hạn độ sâu là một dạng regularization.
- Nhiều cây kết hợp: **random forest**, **gradient boosting** — thường là baseline mạnh cho dữ liệu dạng bảng.


## Tóm tắt

1. Leakage: hỏi "giá trị này có sẵn lúc dự đoán không?".
2. Đọc cặp số train/validation để đưa giả thuyết.
3. Metric theo mục tiêu, luôn so với baseline.
4. Decision tree: chuỗi câu hỏi chia dữ liệu; sâu quá thì overfit.
