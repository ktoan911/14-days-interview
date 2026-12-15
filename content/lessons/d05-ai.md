## Mục tiêu hôm nay

Hiểu hai model nền tảng nhất: **linear regression** (dự đoán một con số) và **logistic regression** (dự đoán xác suất để phân loại). Biết đọc ý nghĩa đầu ra và trọng số của chúng, và vì sao mỗi model đi với một hàm loss riêng: **MSE** cho linear, **log loss (cross-entropy)** cho logistic.

## 1. Linear regression — dự đoán một con số

Model là một **tổng có trọng số** của các feature, cộng thêm bias:

```text
ŷ = w₁·x₁ + w₂·x₂ + … + b
```

Ví dụ giá thuê căn hộ (triệu đồng/tháng) với x₁ = diện tích (m²), x₂ = số phòng ngủ:

```text
ŷ = 0.12·diện_tích + 1.5·số_phòng + 2
```

Căn 50 m², 2 phòng: ŷ = 0.12·50 + 1.5·2 + 2 = 6 + 3 + 2 = **11 triệu**.

```python
def predict_rent(area, rooms):
    return 0.12 * area + 1.5 * rooms + 2

print(round(predict_rent(50, 2), 2))   # 11.0
print(round(predict_rent(60, 2), 2))   # 12.2
```

Đọc kết quả:
- **w (weight)**: mỗi m² thêm 0.12 triệu, **khi các feature khác giữ nguyên** (60 m² so với 50 m²: thêm 1.2 triệu).
- **b (bias / intercept)**: giá trị nền khi mọi feature bằng 0 (thường không có ý nghĩa thực tế, chỉ để dịch đường thẳng).
- Đầu ra ŷ là **một số thực bất kỳ**, cùng đơn vị với nhãn.

Cẩn thận khi diễn giải trọng số: độ lớn phụ thuộc **đơn vị/thang đo** của feature (đổi m² sang cm² thì w nhỏ đi 10.000 lần), và khi hai feature tương quan mạnh (diện tích và số phòng) thì trọng số của từng cái không còn ổn định.

### Loss: MSE

Model học bằng cách chọn w, b làm **MSE** (mean squared error) nhỏ nhất:

```text
MSE = trung bình của (y − ŷ)²
```

```python
def mse(y_true, y_pred):
    return sum((y - p) ** 2 for y, p in zip(y_true, y_pred)) / len(y_true)

print(round(mse([11, 9, 14], [12, 9, 12]), 2))   # 1.67
```

Bình phương làm lỗi lớn bị phạt nặng (sai 2 tốn 4, sai 10 tốn 100) → MSE nhạy với outlier. Nếu muốn ít nhạy hơn thì dùng MAE. Linear regression với MSE có thể giải trực tiếp bằng công thức (normal equation) hoặc bằng gradient descent (Day 6).

## 2. Logistic regression — dự đoán xác suất để phân loại

Bước 1: tính **điểm tuyến tính** giống hệt linear regression: `z = w·x + b`. z có thể là bất kỳ số thực nào.
Bước 2: đưa z qua hàm **sigmoid** để ép về khoảng (0, 1):

```text
σ(z) = 1 / (1 + e^(−z))
```

| z | σ(z) |
|---|---|
| −4 | 0.018 |
| −1 | 0.269 |
| 0 | 0.5 |
| 1 | 0.731 |
| 4 | 0.982 |

Bước 3: so với **ngưỡng** (mặc định 0.5, nhưng nên chọn theo chi phí lỗi — Day 3) để ra lớp.

### Ví dụ tính tay: email spam

Feature: x₁ = số link, x₂ = có chữ "free" (1/0). Model đã học: w₁ = 0.8, w₂ = 1.5, b = −3.

- Email A: 3 link, có "free" → z = 0.8·3 + 1.5·1 − 3 = 0.9 → σ ≈ **0.71** → ≥ 0.5 → **spam**.
- Email B: 1 link, không "free" → z = 0.8 − 3 = −2.2 → σ ≈ **0.10** → **không spam**.

```python
import math

def sigmoid(z):
    return 1 / (1 + math.exp(-z))

print(round(sigmoid(0.9), 2), round(sigmoid(-2.2), 2))   # 0.71 0.1
print(round(sigmoid(0), 2))                                # 0.5
```

### Đầu ra có nghĩa là gì?

- Đầu ra trực tiếp là **xác suất** P(spam | email), không phải nhãn. Nhãn chỉ xuất hiện sau khi so ngưỡng.
- z chính là **log-odds**: `z = log(p / (1 − p))`. Vì vậy tên là "regression": model hồi quy **tuyến tính** một đại lượng liên tục (log-odds), rồi mới chuyển thành xác suất.
- Trọng số w₂ = 1.5 nghĩa là có chữ "free" làm log-odds tăng 1.5, tức **odds** spam nhân lên e^1.5 ≈ 4.5 lần.
- Xác suất chỉ đáng tin nếu model được **calibrated** (trong các email model nói 0.7, khoảng 70% là spam thật). Logistic regression thường khá calibrated; nhiều model khác thì không.

Nhiều lớp (chó/mèo/chim): dùng **softmax regression** — một điểm z cho mỗi lớp, softmax biến thành các xác suất cộng lại bằng 1 (Day 8).

## 3. Log loss — vì sao không dùng MSE cho logistic?

Loss của logistic regression là **log loss / binary cross-entropy**:

```text
loss = −[ y·log(p) + (1 − y)·log(1 − p) ]
```

Nó phạt **rất nặng** khi model tự tin mà sai:

```python
def log_loss(y, p):
    return -(y * math.log(p) + (1 - y) * math.log(1 - p))

print(round(log_loss(1, 0.9), 2))    # 0.11
print(round(log_loss(1, 0.5), 2))    # 0.69
print(round(log_loss(1, 0.01), 2))   # 4.61
```

| Nhãn thật | Model nói p(spam) | Log loss |
|---|---|---|
| spam | 0.9 (đúng, tự tin) | 0.11 |
| spam | 0.5 (lưỡng lự) | 0.69 |
| spam | 0.01 (sai, rất tự tin) | 4.61 |

Lý do không dùng MSE: với sigmoid, MSE tạo ra bề mặt loss **không lồi** và gradient rất nhỏ khi model sai nặng (học chậm). Log loss với logistic regression là **lồi** — có một đáy duy nhất — và chính là việc tối đa hóa likelihood của dữ liệu.

## 4. So sánh nhanh

| | Linear regression | Logistic regression |
|---|---|---|
| Bài toán | regression | classification (nhị phân) |
| Đầu ra | số thực bất kỳ | xác suất trong (0, 1) |
| Hàm cuối | không có | sigmoid |
| Loss | MSE | log loss (cross-entropy) |
| Quyết định | dùng trực tiếp | so ngưỡng |
| Regularization | L1/L2 (Day 4) | L1/L2 (Day 4) |

Cả hai đều là baseline tuyệt vời: nhanh, dễ giải thích, khó overfit nặng.

## Câu phỏng vấn thường gặp

**Q1. How does linear regression work?**

> Linear regression predicts a number as a weighted sum of the features plus a bias. It learns the weights by minimizing the mean squared error between predictions and true values, either with a closed-form solution or gradient descent. Each weight is the expected change in the output for a one-unit change in that feature, holding the others fixed.

**Q2. Why is logistic regression called regression if it is used for classification?**

> Because it fits a linear model to the log-odds of the positive class, which is a continuous quantity. The sigmoid then turns the log-odds into a probability between 0 and 1, and only when we apply a threshold do we get a class label. So the regression part is the linear model, and classification is a decision made on top of it.

**Q3. What does the output of logistic regression mean?**

> It is the estimated probability that the example belongs to the positive class, given its features. For example 0.71 means the model thinks there is about a 71% chance the email is spam. I then choose a threshold based on the cost of false positives versus false negatives instead of always using 0.5.

**Q4. Why use log loss instead of MSE for logistic regression?**

> Log loss heavily penalizes confident wrong predictions, for example predicting 0.01 for a true positive costs about 4.6, while a correct confident prediction costs almost nothing. Combined with the sigmoid it gives a convex loss with useful gradients, whereas MSE with a sigmoid is non-convex and learns slowly when the model is badly wrong. Minimizing log loss is also equivalent to maximum likelihood estimation.

## Tóm tắt

1. Linear: ŷ = w·x + b, dự đoán số, học bằng MSE.
2. Logistic: σ(w·x + b) = xác suất; ngưỡng → lớp; z là log-odds.
3. Trọng số đọc "khi các feature khác giữ nguyên", nhưng cẩn thận với thang đo và feature tương quan.
4. Log loss phạt nặng dự đoán tự tin mà sai; lồi với logistic regression.
5. Ngưỡng điều chỉnh theo chi phí lỗi (Day 3).
