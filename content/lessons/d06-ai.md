## Training là gì? — giảm loss bằng cách chỉnh tham số

- **Loss**: một con số đo model sai bao nhiêu (càng nhỏ càng tốt).
- **Gradient**: đạo hàm của loss theo tham số — cho biết **hướng** làm loss tăng nhanh nhất.
- **Gradient descent**: đi **ngược** gradient một bước nhỏ, lặp lại.

```text
w_mới = w_cũ − learning_rate × gradient
```

Hình dung: đứng trên sườn đồi trong sương mù, chỉ cảm nhận được độ dốc dưới chân; mỗi bước đi xuống dốc một đoạn.

## Ví dụ tính tay với 1 tham số

Giả sử loss(w) = (w − 3)². Đáp án tốt nhất là w = 3. Gradient = 2·(w − 3).

Bắt đầu w = 0, learning rate **0.1**:

| bước | w | gradient = 2(w−3) | w mới = w − 0.1·grad | loss |
|---|---|---|---|---|
| 0 | 0.00 | −6.00 | 0.60 | 9.00 |
| 1 | 0.60 | −4.80 | 1.08 | 5.76 |
| 2 | 1.08 | −3.84 | 1.46 | 3.69 |
| 3 | 1.46 | −3.07 | 1.77 | 2.36 |

w tiến dần về 3, loss giảm đều.

```python
w, lr = 0.0, 0.1
for step in range(4):
    grad = 2 * (w - 3)
    w = w - lr * grad
    print(step, round(w, 2), round((w - 3) ** 2, 2))
```

## Learning rate quá lớn hoặc quá nhỏ

Cùng bài trên:

- **lr = 1.1 (quá lớn):** w: 0 → 6.6 → −1.32 → 8.18 … nhảy qua đáy và **càng lúc càng xa** → loss tăng vọt (**diverge**), có thể ra NaN.
- **lr = 0.001 (quá nhỏ):** w: 0 → 0.006 → 0.012 … loss giảm **rất chậm**, cần hàng nghìn bước.
- **lr vừa (0.1–0.5):** giảm nhanh và ổn định.

| Đường loss theo thời gian | Chẩn đoán |
|---|---|
| giảm đều rồi phẳng | ổn |
| dao động lên xuống, không giảm | lr hơi lớn |
| tăng vọt / NaN | lr quá lớn |
| giảm cực chậm | lr quá nhỏ |

Cách xử lý: thử vài giá trị theo thang log (0.1, 0.01, 0.001), dùng **learning rate schedule** (giảm dần theo thời gian), theo dõi cả loss validation.

## Optimizer

Quy tắc cập nhật tham số:
- **SGD**: gradient descent trên từng batch nhỏ (Day 9).
- **Momentum**: nhớ hướng đi trước để đi mượt hơn.
- **Adam**: tự điều chỉnh bước cho từng tham số; mặc định phổ biến. (Chỉ cần biết tên và vai trò.)


## Tóm tắt

1. Training = giảm loss bằng gradient descent.
2. `w ← w − lr·gradient`.
3. lr lớn → dao động/diverge; lr nhỏ → chậm.
4. Đọc đường loss để chẩn đoán; Adam là optimizer phổ biến.
