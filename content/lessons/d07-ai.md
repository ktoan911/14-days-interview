## Mục tiêu hôm nay

Hiểu **decision tree** chọn câu hỏi chia dữ liệu như thế nào (Gini / entropy), vì sao cây sâu dễ overfit, và hai cách ghép nhiều cây thành model mạnh: **random forest** (bagging, giảm variance) và **gradient boosting** (các cây nối tiếp sửa lỗi của nhau — XGBoost, LightGBM). Đây là nhóm model "mặc định" cho dữ liệu dạng bảng, rất hay bị hỏi trong phỏng vấn.

## 1. Decision tree — chuỗi câu hỏi có/không

```text
nhiệt độ ≤ 21?
 ├─ có  → không đi dã ngoại
 └─ không → nhiệt độ ≤ 31?
            ├─ có  → đi dã ngoại
            └─ không → không đi
```

- Mỗi **nút** là một câu hỏi về một feature ("nhiệt độ ≤ 21?").
- Mỗi **lá** là một dự đoán: lớp chiếm đa số (classification) hoặc trung bình nhãn (regression) của các mẫu rơi vào lá đó.
- Dự đoán = đi từ gốc xuống lá theo câu trả lời — dễ giải thích cho người không chuyên.

## 2. Chọn câu hỏi chia thế nào? — Gini và entropy

Một nút "tốt" là nút **thuần** (pure): gần như toàn một lớp. Hai cách đo độ "lẫn lộn" (impurity):

- **Gini impurity** = 1 − Σ pᵢ², với pᵢ là tỉ lệ lớp i. Bằng 0 khi thuần; với 2 lớp, lớn nhất 0.5 khi chia đôi 50/50.
- **Entropy** = −Σ pᵢ·log₂ pᵢ. Bằng 0 khi thuần; với 2 lớp, lớn nhất 1.0 khi 50/50.

Hai thước đo cho kết quả gần như nhau trong thực tế; Gini tính nhanh hơn một chút (không cần log).

```python
import math

def gini(labels):
    n = len(labels)
    if n == 0:
        return 0.0
    return 1 - sum((labels.count(c) / n) ** 2 for c in set(labels))

def entropy(labels):
    n = len(labels)
    return -sum((labels.count(c) / n) * math.log2(labels.count(c) / n) for c in set(labels))

print(gini([1, 1, 1, 1]), gini([1, 1, 0, 0]), round(gini([1, 1, 1, 0]), 3))   # 0.0 0.5 0.375
print(entropy([1, 1, 0, 0]), round(entropy([1, 1, 1, 0]), 3))   # 1.0 0.811
```

**Cách cây chọn split:** thử mọi feature và mọi ngưỡng, tính impurity **trung bình có trọng số** của hai nhánh con (nhánh nhiều mẫu nặng hơn), chọn split làm impurity giảm nhiều nhất (giảm entropy gọi là **information gain**). Đây là thuật toán **tham lam**: tốt nhất tại bước này, không nhìn trước.

Ví dụ: 7 ngày, feature là nhiệt độ, nhãn 1 = đi dã ngoại.

```python
rows = [(18, 0), (21, 0), (24, 1), (26, 1), (28, 1), (31, 1), (34, 0)]

def split_gini(rows, threshold):
    left = [y for x, y in rows if x <= threshold]
    right = [y for x, y in rows if x > threshold]
    n = len(rows)
    return len(left) / n * gini(left) + len(right) / n * gini(right)

print(round(gini([y for _, y in rows]), 3))   # 0.49
print(round(split_gini(rows, 21), 3), round(split_gini(rows, 31), 3))   # 0.229 0.381
best = min((x for x, _ in rows[:-1]), key=lambda t: split_gini(rows, t))
print(best)                                   # 21
```

| Ngưỡng | Nhánh trái | Nhánh phải | Gini có trọng số |
|---|---|---|---|
| ≤ 21 | [0, 0] — thuần | [1, 1, 1, 1, 0] — Gini 0.32 | **0.229** (tốt nhất) |
| ≤ 31 | [0, 0, 1, 1, 1, 1] — Gini 0.444 | [0] — thuần | 0.381 |

Gốc có Gini 0.49; split "≤ 21" giảm xuống 0.229. Nhánh phải vẫn lẫn → cây tiếp tục chia nhánh đó ở "≤ 31" và được hai lá thuần — đúng như sơ đồ ở mục 1. Với regression, thay Gini bằng **variance/MSE** trong mỗi nhánh.

## 3. Độ sâu và overfitting

Nếu cứ chia mãi, mỗi lá chỉ còn 1 mẫu → train đúng 100% nhưng cây đã **học thuộc cả nhiễu** → overfitting, variance rất cao (đổi vài mẫu là cây đổi hẳn hình dạng). Kiểm soát bằng các hyperparameter chọn trên validation: `max_depth` (độ sâu tối đa), `min_samples_leaf` (số mẫu tối thiểu mỗi lá), hoặc pruning (tỉa nhánh không giúp ích). Cây quá nông thì ngược lại: underfitting. Một cây đơn lẻ khó vừa chính xác vừa ổn định — đó là lý do ghép nhiều cây.

## 4. Random forest — nhiều cây độc lập, lấy trung bình

1. **Bagging (bootstrap aggregating):** mỗi cây học trên một mẫu **bootstrap** — rút ngẫu nhiên *có hoàn lại* từ tập train, cùng kích thước.
2. **Feature randomness:** tại mỗi split, cây chỉ được xét một **tập con ngẫu nhiên** các feature (ví dụ √số_feature).
3. **Gộp:** regression lấy trung bình; classification bỏ phiếu đa số.

Vì sao trung bình giảm variance? Nếu n cây có sai số với variance σ² và tương quan ρ với nhau, variance của trung bình là **ρ·σ² + (1 − ρ)·σ²/n**. Nhiều cây làm phần sau nhỏ dần, nhưng phần ρ·σ² còn lại → cần các cây **ít giống nhau**. Feature randomness chính là để giảm ρ: không phải cây nào cũng chia theo feature mạnh nhất trước.

```python
def var_of_mean(sigma2, n, rho):
    return rho * sigma2 + (1 - rho) * sigma2 / n

print(var_of_mean(1.0, 100, 0.0), round(var_of_mean(1.0, 100, 0.1), 3), var_of_mean(1.0, 100, 0.5))   # 0.01 0.109 0.505
```

Mỗi cây trong forest thường để **sâu** (bias thấp, variance cao); lấy trung bình lo phần variance. Thêm cây hầu như không gây overfit, chỉ tốn thời gian hơn.

## 5. Gradient boosting — các cây nối tiếp sửa lỗi

Ý tưởng: bắt đầu bằng dự đoán đơn giản (trung bình), rồi **mỗi cây mới học phần còn sai (residual)** của tổng các cây trước, cộng vào với hệ số nhỏ (learning rate). Các cây thường **nông** (độ sâu 3–8). Boosting chủ yếu **giảm bias**; nhiều vòng quá thì overfit → dùng early stopping trên validation.

Ví dụ thu nhỏ: mỗi "cây" là một stump (cây 1 câu hỏi) học residual, learning rate 0.5.

```python
xs = [1, 2, 3, 4, 5, 6]
ys = [5.0, 6.0, 7.0, 20.0, 21.0, 22.0]

def fit_stump(xs, residuals):
    best = None
    for t in xs[:-1]:
        left = [r for x, r in zip(xs, residuals) if x <= t]
        right = [r for x, r in zip(xs, residuals) if x > t]
        lm, rm = sum(left) / len(left), sum(right) / len(right)
        err = sum((r - lm) ** 2 for r in left) + sum((r - rm) ** 2 for r in right)
        if best is None or err < best[0]:
            best = (err, t, lm, rm)
    _, t, lm, rm = best
    return lambda x: lm if x <= t else rm

def sse(ys, preds):
    return sum((y - p) ** 2 for y, p in zip(ys, preds))

preds = [sum(ys) / len(ys)] * len(xs)
print(round(sse(ys, preds), 1))   # 341.5
for i in range(3):
    residuals = [y - p for y, p in zip(ys, preds)]
    tree = fit_stump(xs, residuals)
    preds = [p + 0.5 * tree(x) for p, x in zip(preds, xs)]
    print(i + 1, round(sse(ys, preds), 2))   # 1 88.38 / 2 25.09 / 3 9.27
```

Sai số giảm dần qua từng vòng. (Tên "gradient" vì residual chính là gradient âm của MSE; với loss khác, mỗi cây học theo gradient của loss đó.) Thư viện phổ biến: **XGBoost**, **LightGBM**, **CatBoost** (xử lý tốt feature dạng category).

| | Một cây | Random forest | Gradient boosting |
|---|---|---|---|
| Cách ghép | — | song song, độc lập, lấy trung bình | nối tiếp, cây sau sửa lỗi cây trước |
| Chủ yếu giảm | — | variance | bias |
| Cây con | tùy | sâu | nông |
| Rủi ro | overfit nếu sâu | ít overfit, ít cần chỉnh | overfit nếu nhiều vòng/lr lớn → early stopping |

## 6. Vì sao tree ensemble là baseline mạnh cho dữ liệu bảng

- Không cần chuẩn hóa feature (split chỉ quan tâm thứ tự giá trị); chịu được outlier; XGBoost/LightGBM xử lý sẵn giá trị thiếu.
- Tự học **phi tuyến** và **tương tác** giữa feature (ví dụ "nóng **và** cuối tuần"); huấn luyện nhanh trên CPU, ít phải chỉnh mà đã tốt. Với ảnh, âm thanh, văn bản thì deep learning mạnh hơn; với bảng (giao dịch, khách hàng, cảm biến) thì boosting thường thắng hoặc ngang mạng neural.

**Feature importance — cẩn thận khi diễn giải:**
- Importance dựa trên impurity (mặc định) **thiên vị** feature liên tục hoặc nhiều giá trị khác nhau (ví dụ ID).
- Hai feature tương quan mạnh **chia nhau** importance → mỗi cái trông yếu hơn thực tế.
- Importance cho biết model **dùng** gì, không phải **quan hệ nhân quả**.
- Đáng tin hơn: **permutation importance** trên validation (xáo trộn một feature, xem metric giảm bao nhiêu) hoặc **SHAP**.

## Câu phỏng vấn thường gặp

**Q1. How does a decision tree decide where to split?**

> At each node it tries every feature and candidate threshold and measures how pure the resulting child nodes are, using Gini impurity or entropy for classification and variance for regression. It picks the split with the largest weighted decrease in impurity, which for entropy is called information gain. This is a greedy procedure, repeated recursively until a stopping rule such as max depth or minimum samples per leaf is reached.

**Q2. Why do deep decision trees overfit and how do you control it?**

> A deep tree can keep splitting until each leaf contains only a few examples, so it memorizes noise and has very high variance. I control it with max depth, minimum samples per leaf or pruning, tuned on validation data. In practice I usually prefer an ensemble like a random forest, which keeps deep trees but averages away much of the variance.

**Q3. What is the difference between random forest and gradient boosting?**

> A random forest trains many deep trees independently on bootstrap samples with random feature subsets and averages them, which mainly reduces variance. Gradient boosting trains shallow trees sequentially, each one fitting the residual errors of the current ensemble, which mainly reduces bias. Boosting is usually more accurate on tabular data but needs more tuning and early stopping to avoid overfitting.

**Q4. Can you trust the feature importance from a tree model?**

> Only with care. Impurity-based importance is biased towards high-cardinality and continuous features, and correlated features split the importance between them. It also only shows what the model uses, not causation. I prefer permutation importance on a validation set or SHAP values when I need a reliable explanation.

## Tóm tắt

1. Cây chọn split tham lam: giảm Gini/entropy (regression: variance) nhiều nhất.
2. Cây sâu → học thuộc nhiễu; kiểm soát bằng max_depth, min_samples_leaf, pruning.
3. Random forest = bagging + feature ngẫu nhiên → giảm variance nhờ các cây ít tương quan.
4. Gradient boosting = cây nông nối tiếp học residual → giảm bias; XGBoost, LightGBM, CatBoost.
5. Tree ensemble là baseline mạnh cho dữ liệu bảng; feature importance cần diễn giải thận trọng.
