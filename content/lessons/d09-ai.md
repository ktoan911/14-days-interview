## Một bước huấn luyện mạng neural gồm 4 việc

1. **Forward:** đưa input qua mạng → dự đoán ŷ (Day 8).
2. **Loss:** so ŷ với nhãn y. Ví dụ MSE = (y − ŷ)².
3. **Backward (backpropagation):** tính **gradient của loss theo từng tham số**, đi **ngược** từ đầu ra về đầu vào bằng **quy tắc dây chuyền** (chain rule).
4. **Update:** optimizer chỉnh tham số: `w ← w − lr·gradient` (Day 6).

Backpropagation chỉ là cách **tính gradient hiệu quả**; việc cập nhật là của optimizer.

## Ví dụ nhỏ: một tham số, một mẫu

Model ŷ = w·x, mẫu x = 2, y = 10, w = 3, lr = 0.05.

- Forward: ŷ = 3·2 = 6
- Loss: (10 − 6)² = 16
- Backward: dLoss/dw = 2·(ŷ − y)·x = 2·(6 − 10)·2 = **−16** (chain rule: loss phụ thuộc ŷ, ŷ phụ thuộc w)
- Update: w = 3 − 0.05·(−16) = **3.8** → ŷ mới = 7.6, loss mới = 5.76 (giảm)

```python
w, x, y, lr = 3.0, 2.0, 10.0, 0.05
y_hat = w * x
grad = 2 * (y_hat - y) * x
w = w - lr * grad
print(grad, w, (y - w * x) ** 2)   # -16.0 3.8 5.76 (có thể in 5.760000000000002)
```

Trong mạng nhiều tầng, chain rule nối các đạo hàm qua từng tầng; thư viện (PyTorch, TensorFlow) tính tự động.

## Batch, epoch, iteration — bằng con số

Dữ liệu 10.000 ví dụ, **batch size = 100**.

| Thuật ngữ | Ý nghĩa | Ở ví dụ này |
|---|---|---|
| **Batch** | nhóm ví dụ dùng cho **một** lần tính gradient và cập nhật | 100 ví dụ |
| **Iteration / step** | một lần cập nhật tham số | 1 batch = 1 step |
| **Epoch** | đi qua **toàn bộ** dữ liệu một lần | 10.000 / 100 = **100 step** |

Huấn luyện 5 epoch = 500 lần cập nhật.

Batch **không liên quan** tới số tầng của mạng.

## Chọn batch size

| Batch nhỏ (16–64) | Batch lớn (512+) |
|---|---|
| gradient "ồn" hơn, đôi khi khái quát tốt | gradient ổn định, tận dụng GPU |
| ít bộ nhớ | tốn bộ nhớ |
| nhiều bước mỗi epoch | ít bước mỗi epoch |

## Theo dõi khi huấn luyện

Vẽ **loss train và loss validation theo epoch**:
- cả hai giảm → tiếp tục;
- train giảm, validation bắt đầu **tăng** → overfitting → dừng sớm (early stopping) tại epoch validation tốt nhất.


## Tóm tắt

1. Forward → loss → backward (gradient) → update.
2. Backprop dùng chain rule để tính gradient; optimizer mới cập nhật.
3. Batch = một lần cập nhật; epoch = hết dữ liệu một lần.
4. Theo dõi loss validation để dừng sớm.
