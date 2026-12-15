## Mục tiêu hôm nay

Hiểu một bước huấn luyện mạng neural diễn ra thế nào: forward → loss → **backpropagation** → update. Backprop ở mức **ý tưởng**: dùng chain rule để biết mỗi tham số góp bao nhiêu vào loss. Sau đó nắm chắc các từ hay bị hỏi: **batch, mini-batch, iteration, epoch**, cách chọn batch size và cách theo dõi quá trình train.

## 1. Một bước huấn luyện gồm 4 việc

1. **Forward:** đưa input qua mạng → dự đoán ŷ (Day 8).
2. **Loss:** so ŷ với nhãn y. Ví dụ MSE = (y − ŷ)², hoặc cross-entropy cho phân loại.
3. **Backward (backpropagation):** tính **gradient của loss theo từng tham số**, đi **ngược** từ đầu ra về đầu vào bằng **quy tắc dây chuyền** (chain rule).
4. **Update:** optimizer chỉnh tham số, ví dụ `w ← w − lr·gradient` (Day 6).

Backpropagation chỉ là **cách tính gradient hiệu quả**; việc cập nhật là của optimizer (SGD, Adam…). Hai khái niệm này hay bị nói lẫn trong phỏng vấn.

## 2. Ví dụ nhỏ: một tham số, một mẫu

Model ŷ = w·x, mẫu x = 2, y = 10, w = 3, lr = 0.05.

- Forward: ŷ = 3·2 = 6
- Loss: (10 − 6)² = 16
- Backward: dLoss/dw = dLoss/dŷ · dŷ/dw = 2·(ŷ − y) · x = 2·(6 − 10)·2 = **−16**
- Update: w = 3 − 0.05·(−16) = **3.8** → ŷ mới = 7.6, loss mới = 5.76 (giảm)

```python
w, x, y, lr = 3.0, 2.0, 10.0, 0.05
y_hat = w * x
grad = 2 * (y_hat - y) * x
w = w - lr * grad
print(grad, w, round((y - w * x) ** 2, 2))   # -16.0 3.8 5.76
```

## 3. Chain rule qua hai tầng — ý tưởng của backprop

Mạng hai "tầng" đơn giản: h = w₁·x, ŷ = w₂·h, loss = (ŷ − y)². Mẫu x = 1, y = 6, w₁ = 2, w₂ = 1.5.

Forward: h = 2, ŷ = 3, loss = 9.

Backward — đi **ngược** từ loss, mỗi bước nhân thêm một đạo hàm cục bộ:

| Bước | Đạo hàm | Giá trị |
|---|---|---|
| loss theo ŷ | 2·(ŷ − y) | 2·(3 − 6) = −6 |
| loss theo w₂ | (loss theo ŷ) · h | −6 · 2 = **−12** |
| loss theo h | (loss theo ŷ) · w₂ | −6 · 1.5 = −9 |
| loss theo w₁ | (loss theo h) · x | −9 · 1 = **−9** |

Điểm mấu chốt: "loss theo ŷ" được tính **một lần** rồi dùng lại cho mọi tham số phía trước. Mạng thật có hàng triệu tham số, nhưng backprop chỉ tốn cỡ một lần forward nữa — nhờ tái sử dụng kết quả trung gian như vậy.

Kiểm tra bằng **numerical gradient** (nhích tham số một chút, xem loss đổi bao nhiêu) — cách người ta kiểm tra code backprop tự viết:

```python
x, y, w1, w2 = 1.0, 6.0, 2.0, 1.5
h = w1 * x
y_hat = w2 * h
d_yhat = 2 * (y_hat - y)
grad_w2 = d_yhat * h
grad_w1 = d_yhat * w2 * x
print(grad_w1, grad_w2)   # -9.0 -12.0

def loss(a, b):
    return (b * a * x - y) ** 2

eps = 1e-6
num_w1 = (loss(w1 + eps, w2) - loss(w1 - eps, w2)) / (2 * eps)
num_w2 = (loss(w1, w2 + eps) - loss(w1, w2 - eps)) / (2 * eps)
print(round(num_w1, 3), round(num_w2, 3))   # -9.0 -12.0
```

Trong thực tế, PyTorch/TensorFlow ghi lại các phép tính ở forward pass (computational graph) và tự chạy backward (**autograd**) — bạn không phải viết đạo hàm tay. Nếu qua nhiều tầng các đạo hàm cục bộ đều nhỏ hơn 1, tích của chúng teo về 0 (**vanishing gradient**); đều lớn hơn 1 thì phình to (**exploding gradient**) — lý do dùng ReLU, khởi tạo trọng số cẩn thận, normalization, residual connection và gradient clipping.

## 4. Batch, mini-batch, iteration, epoch — bằng con số

Dữ liệu 10.000 ví dụ, **batch size = 100**.

| Thuật ngữ | Ý nghĩa | Ở ví dụ này |
|---|---|---|
| **Batch / mini-batch** | nhóm ví dụ dùng cho **một** lần tính gradient và cập nhật | 100 ví dụ |
| **Iteration / step** | một lần cập nhật tham số | 1 batch = 1 step |
| **Epoch** | đi qua **toàn bộ** dữ liệu một lần | 10.000 / 100 = **100 step** |

Huấn luyện 5 epoch = 500 lần cập nhật. Nếu số ví dụ không chia hết, batch cuối nhỏ hơn: 10.050 ví dụ → 101 step, batch cuối có 50 ví dụ.

```python
import math

n, batch_size = 10050, 100
print(math.ceil(n / batch_size), n % batch_size)   # 101 50
```

Gradient của một mini-batch là **trung bình** gradient của các ví dụ trong batch — một ước lượng "ồn" nhưng rẻ của gradient trên toàn bộ dữ liệu. Batch **không liên quan** tới số tầng của mạng. Thông thường dữ liệu được **xáo trộn (shuffle)** lại mỗi epoch để các batch khác nhau giữa các epoch.

Vòng huấn luyện mini-batch hoàn chỉnh, học quy luật y = 2x:

```python
xs = [1.0, 2.0, 3.0, 4.0]
ys = [2.0, 4.0, 6.0, 8.0]
w, lr, batch_size = 0.0, 0.02, 2

for epoch in range(5):
    for start in range(0, len(xs), batch_size):          # 2 step mỗi epoch
        bx, by = xs[start:start + batch_size], ys[start:start + batch_size]
        grad = sum(2 * (w * a - b) * a for a, b in zip(bx, by)) / len(bx)
        w = w - lr * grad
    print(epoch + 1, round(w, 3))   # 1 1.1 / 2 1.595 / 3 1.818 / 4 1.918 / 5 1.963
```

w tiến dần về 2 qua từng epoch — đúng 4 việc ở mục 1, lặp lại.

## 5. Chọn batch size và theo dõi khi huấn luyện

| Batch nhỏ (16–64) | Batch lớn (512+) |
|---|---|
| gradient "ồn" hơn, đôi khi khái quát tốt hơn | gradient ổn định, tận dụng GPU |
| ít bộ nhớ | tốn bộ nhớ GPU |
| nhiều bước mỗi epoch | ít bước mỗi epoch; thường cần tăng lr |

Vẽ **loss train và loss validation theo epoch**:
- cả hai giảm → tiếp tục;
- train giảm, validation bắt đầu **tăng** → overfitting → **early stopping** tại epoch validation tốt nhất (Day 4);
- train không giảm → lr sai, bug trong dữ liệu/nhãn, hoặc model quá nhỏ. Mẹo debug: thử overfit **một batch nhỏ** — nếu không làm được loss về gần 0 thì pipeline có lỗi.

## Câu phỏng vấn thường gặp

**Q1. Explain backpropagation in simple terms.**

> Backpropagation is an efficient way to compute the gradient of the loss with respect to every parameter. After the forward pass, it starts from the loss and moves backwards layer by layer, using the chain rule to multiply local derivatives and reusing intermediate results. The optimizer then uses those gradients to update the weights. Frameworks like PyTorch do this automatically with autograd.

**Q2. What is the difference between an epoch, a batch and an iteration?**

> A batch is the group of examples used to compute one gradient update, and one iteration is one such update. An epoch is one full pass over the training data. With 10,000 examples and a batch size of 100, one epoch is 100 iterations.

**Q3. How do you choose the batch size?**

> It is mostly constrained by GPU memory and is a trade-off. Smaller batches give noisier gradients, which can act as regularization but use the hardware less efficiently. Larger batches are faster per epoch and more stable but may need a larger learning rate and can generalize slightly worse. I usually start with something like 32 to 256 and adjust.

**Q4. What are vanishing and exploding gradients?**

> During backpropagation the gradient is a product of many local derivatives. If they are mostly smaller than one, the gradient shrinks towards zero in early layers and they stop learning. If they are larger than one, it blows up and training becomes unstable. Fixes include ReLU activations, careful initialization, normalization layers, residual connections and gradient clipping.

## Tóm tắt

1. Mỗi bước: forward → loss → backward (gradient) → update.
2. Backprop dùng chain rule, đi ngược từ loss và tái sử dụng kết quả trung gian; optimizer mới cập nhật.
3. Batch = nhóm cho một lần cập nhật; iteration = một lần cập nhật; epoch = hết dữ liệu một lần.
4. Vanishing/exploding gradient: tích nhiều đạo hàm teo về 0 hoặc phình to.
5. Theo dõi loss train/validation để dừng sớm; không giảm được trên một batch nhỏ → có bug.
