## Linear regression — dự đoán một con số

Model là một **tổng có trọng số** của các feature, cộng thêm bias:

```text
ŷ = w₁·x₁ + w₂·x₂ + … + b
```

Ví dụ giá thuê căn hộ (triệu đồng/tháng) với x₁ = diện tích (m²), x₂ = số phòng ngủ:

```text
ŷ = 0.12·diện_tích + 1.5·số_phòng + 2
```

Căn 50 m², 2 phòng: ŷ = 0.12·50 + 1.5·2 + 2 = 6 + 3 + 2 = **11 triệu**.

- **w (weight)**: mỗi m² thêm 0.12 triệu (nếu các yếu tố khác giữ nguyên).
- **b (bias)**: giá trị nền.
- Học bằng cách giảm **loss**, thường là MSE = trung bình (y − ŷ)².

## Logistic regression — dự đoán xác suất để phân loại

Bước 1: tính **điểm tuyến tính** giống hệt linear regression: `z = w·x + b`. z có thể là bất kỳ số thực nào.
Bước 2: đưa z qua hàm **sigmoid** để ép về khoảng (0, 1):

```text
σ(z) = 1 / (1 + e^(−z))
```

| z | σ(z) |
|---|---|
| −4 | 0.018 |
| −1 | 0.27 |
| 0 | 0.5 |
| 1 | 0.73 |
| 4 | 0.982 |

Bước 3: so với **ngưỡng** (thường 0.5) để ra lớp.

### Ví dụ tính tay: email spam

Feature: x₁ = số link, x₂ = có chữ "free" (1/0). Model đã học: w₁ = 0.8, w₂ = 1.5, b = −3.

- Email A: 3 link, có "free" → z = 0.8·3 + 1.5·1 − 3 = 0.9 → σ ≈ **0.71** → ≥ 0.5 → **spam**.
- Email B: 1 link, không "free" → z = 0.8 − 3 = −2.2 → σ ≈ **0.10** → **không spam**.

```python
import math
def sigmoid(z):
    return 1 / (1 + math.exp(-z))
print(round(sigmoid(0.9), 2), round(sigmoid(-2.2), 2))   # 0.71 0.1
```

## Vì sao tên là "regression" mà dùng cho classification?

Vì model vẫn **hồi quy tuyến tính** một đại lượng liên tục — chính là **log-odds** `log(p / (1 − p)) = z` — rồi mới chuyển thành xác suất và quyết định lớp. Đầu ra trực tiếp là **xác suất**, không phải nhãn.

Loss của logistic regression là **log loss / cross-entropy**: phạt nặng khi model rất tự tin mà sai (ví dụ nói 0.99 spam nhưng thật ra không).

## Regularization (nối với Day 4)

Cả hai model đều có thể thêm L1/L2 để trọng số không quá lớn. Mức phạt chọn bằng validation.

## So sánh nhanh

| | Linear regression | Logistic regression |
|---|---|---|
| Bài toán | regression | classification (nhị phân) |
| Đầu ra | số thực bất kỳ | xác suất 0–1 |
| Hàm cuối | không có | sigmoid |
| Loss | MSE | log loss |
| Quyết định | dùng trực tiếp | so ngưỡng |


## Tóm tắt

1. Linear: ŷ = w·x + b, dự đoán số.
2. Logistic: σ(w·x + b) = xác suất; ngưỡng → lớp.
3. Tên "regression" vì hồi quy log-odds.
4. Ngưỡng điều chỉnh theo chi phí lỗi (Day 3).
