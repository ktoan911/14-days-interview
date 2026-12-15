## Mục tiêu hôm nay

Hiểu "training" thực chất là gì: dùng **gradient** để biết nên chỉnh tham số theo hướng nào, lặp lại **gradient descent** từng bước nhỏ, chọn **learning rate** hợp lý và đọc đường loss để chẩn đoán. Cuối bài là các **optimizer** phổ biến (SGD, momentum, Adam) ở mức trực giác — đủ để giải thích trong phỏng vấn.

## 1. Training = giảm loss bằng cách chỉnh tham số

- **Loss**: một con số đo model sai bao nhiêu (càng nhỏ càng tốt), ví dụ MSE (Day 5).
- **Gradient**: vector đạo hàm của loss theo từng tham số — cho biết **hướng làm loss tăng nhanh nhất** và độ dốc ở đó.
- **Gradient descent**: đi **ngược** gradient một bước nhỏ, lặp lại cho tới khi loss không giảm nữa.

```text
w_mới = w_cũ − learning_rate × gradient
```

Hình dung: đứng trên sườn đồi trong sương mù, chỉ cảm nhận được độ dốc dưới chân; mỗi bước đi xuống dốc một đoạn. Gradient âm (dốc đi xuống khi w tăng) → tăng w; gradient dương → giảm w. Dấu trừ trong công thức lo việc đó.

Với model thật có hàng triệu tham số, gradient là một vector hàng triệu phần tử, mỗi phần tử nói "chỉnh tham số này lên hay xuống, mạnh hay nhẹ". Thư viện tính nó tự động bằng backpropagation (Day 9).

## 2. Ví dụ tính tay với 1 tham số

Giả sử loss(w) = (w − 3)². Đáp án tốt nhất là w = 3. Gradient = 2·(w − 3).

Bắt đầu w = 0, learning rate **0.1**:

| bước | w trước | gradient = 2(w−3) | w sau = w − 0.1·grad | loss sau |
|---|---|---|---|---|
| 0 | 0.00 | −6.00 | 0.60 | 5.76 |
| 1 | 0.60 | −4.80 | 1.08 | 3.69 |
| 2 | 1.08 | −3.84 | 1.46 | 2.36 |
| 3 | 1.46 | −3.07 | 1.77 | 1.51 |

w tiến dần về 3, loss giảm đều. Để ý bước càng về sau càng ngắn: gần đáy, dốc thoải hơn nên gradient nhỏ hơn.

```python
w, lr = 0.0, 0.1
for step in range(4):
    grad = 2 * (w - 3)
    w = w - lr * grad
    print(step, round(w, 2), round((w - 3) ** 2, 2))   # 0 0.6 5.76 / 1 1.08 3.69 / 2 1.46 2.36 / 3 1.77 1.51
```

## 3. Learning rate quá lớn hoặc quá nhỏ

Cùng bài trên:

- **lr = 1.1 (quá lớn):** w: 0 → 6.6 → −1.32 → 8.18 … nhảy qua đáy và **càng lúc càng xa** → loss tăng vọt (**diverge**), trong mạng thật có thể ra NaN.
- **lr = 0.001 (quá nhỏ):** w: 0 → 0.006 → 0.012 … loss giảm **rất chậm**, cần hàng nghìn bước.
- **lr vừa (khoảng 0.1–0.5 cho bài này):** giảm nhanh và ổn định.

```python
w = 0.0
history = []
for step in range(3):
    w = w - 1.1 * 2 * (w - 3)
    history.append(round(w, 2))
print(history)   # [6.6, -1.32, 8.18]
```

| Đường loss theo thời gian | Chẩn đoán |
|---|---|
| giảm đều rồi phẳng | ổn |
| dao động lên xuống, không giảm | lr hơi lớn |
| tăng vọt / NaN | lr quá lớn |
| giảm cực chậm | lr quá nhỏ |

Cách xử lý: thử vài giá trị theo thang log (0.1, 0.01, 0.001), dùng **learning rate schedule** (giảm dần theo thời gian, hoặc warmup rồi giảm), theo dõi cả loss validation.

Với loss phức tạp (mạng neural), bề mặt loss có nhiều thung lũng, vùng phẳng và điểm yên ngựa (saddle point); gradient descent không đảm bảo tìm được đáy tốt nhất toàn cục, nhưng trong thực tế các đáy tìm được thường đủ tốt.

## 4. Biến thể theo lượng dữ liệu mỗi bước

| Biến thể | Mỗi bước dùng | Ưu | Nhược |
|---|---|---|---|
| **Batch gradient descent** | toàn bộ dữ liệu | gradient chính xác | mỗi bước rất chậm với dữ liệu lớn |
| **Stochastic GD (SGD)** | 1 ví dụ | bước rất rẻ | gradient rất "ồn" |
| **Mini-batch GD** | một nhóm nhỏ (32–512) | cân bằng, tận dụng GPU | — (mặc định trong thực tế) |

Ngày nay khi người ta nói "SGD" thường là **mini-batch SGD** (chi tiết batch/epoch ở Day 9).

## 5. Optimizer: SGD, Momentum, Adam

**Optimizer** là quy tắc dùng gradient để cập nhật tham số.

- **SGD**: đúng công thức `w ← w − lr·gradient` trên từng mini-batch.
- **Momentum**: giữ một "vận tốc" là trung bình chạy của các gradient trước đó: `v ← β·v + gradient`, `w ← w − lr·v` (β thường 0.9). Giống hòn bi lăn xuống dốc: đi nhanh hơn ở đoạn dốc đều, ít bị giật qua lại ở thung lũng hẹp.
- **Adam**: kết hợp momentum với việc **tự điều chỉnh bước cho từng tham số** — tham số có gradient thường xuyên lớn thì bước nhỏ lại, tham số có gradient nhỏ thì bước lớn hơn. Ít phải chỉnh lr; lr mặc định hay dùng là 0.001. Là lựa chọn mặc định phổ biến cho mạng neural (biến thể AdamW thêm weight decay đúng cách).

Momentum giúp rõ nhất khi bước nhỏ: cùng bài (w − 3)², lr = 0.01, đếm số bước tới khi |w − 3| < 0.01:

```python
def steps_to_converge(lr, beta, tol=0.01):
    w, v = 0.0, 0.0
    for i in range(1, 10001):
        grad = 2 * (w - 3)
        v = beta * v + grad
        w = w - lr * v
        if abs(w - 3) < tol:
            return i
    return None

print(steps_to_converge(0.01, 0.0))   # 283
print(steps_to_converge(0.01, 0.9))   # 37
```

β = 0 là SGD thường; β = 0.9 là momentum — nhanh hơn khoảng 7 lần ở ví dụ này.

| Optimizer | Ý tưởng một câu | Khi nào hay dùng |
|---|---|---|
| SGD | đi ngược gradient với bước cố định | model đơn giản; đôi khi cho khái quát tốt nếu chỉnh kỹ |
| SGD + momentum | cộng dồn hướng đi trước để đi mượt và nhanh hơn | thị giác máy tính (CNN) |
| Adam / AdamW | momentum + bước riêng cho từng tham số | mặc định cho đa số mạng, Transformer |

## Câu phỏng vấn thường gặp

**Q1. What is gradient descent?**

> Gradient descent is an iterative optimization method that minimizes a loss function. At each step I compute the gradient of the loss with respect to the parameters, which points in the direction of steepest increase, and move the parameters a small step in the opposite direction. The step size is controlled by the learning rate, and I repeat until the loss stops improving.

**Q2. What happens if the learning rate is too high or too low?**

> If it is too high, the updates overshoot the minimum, so the loss oscillates or even diverges to infinity or NaN. If it is too low, training is very slow and may get stuck on a plateau. I usually search over a log scale, like 0.1, 0.01 and 0.001, watch the loss curves, and often use a schedule that decreases the learning rate over time.

**Q3. What is the difference between batch, stochastic and mini-batch gradient descent?**

> Batch gradient descent computes the gradient on the whole dataset per update, which is accurate but slow. Stochastic gradient descent uses a single example, which is cheap but noisy. Mini-batch uses a small group like 64 examples, which balances noise and speed and uses GPUs efficiently, so it is what we use in practice.

**Q4. How do momentum and Adam improve on plain SGD?**

> Momentum keeps a running average of past gradients, so the updates build up speed in consistent directions and dampen oscillations. Adam combines momentum with a per-parameter adaptive step size based on the recent magnitude of each parameter's gradients. In practice Adam converges quickly with little tuning, which is why it is the default for most deep learning models.

## Tóm tắt

1. Training = giảm loss; gradient chỉ hướng loss tăng nhanh nhất, ta đi ngược lại.
2. `w ← w − lr·gradient`, lặp nhiều lần.
3. lr lớn → dao động/diverge; lr nhỏ → chậm; đọc đường loss để chẩn đoán.
4. Thực tế dùng mini-batch; "SGD" thường nghĩa là mini-batch SGD.
5. Momentum cộng dồn hướng đi; Adam thêm bước riêng cho từng tham số và là mặc định phổ biến.
