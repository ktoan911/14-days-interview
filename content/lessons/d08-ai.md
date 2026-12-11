## Một neuron làm gì?

```text
z = w₁·x₁ + w₂·x₂ + b        (tổng có trọng số + bias)
a = activation(z)            (hàm kích hoạt)
```

Ví dụ: x = (2, 1), w = (0.5, −1), b = 0.2
→ z = 0.5·2 + (−1)·1 + 0.2 = **0.2**
→ với ReLU: a = max(0, 0.2) = **0.2**.

## Các activation hay gặp

| Hàm | Công thức | Đầu ra | Dùng ở đâu |
|---|---|---|---|
| ReLU | max(0, z) | [0, ∞) | tầng ẩn (phổ biến nhất) |
| Sigmoid | 1/(1+e^(−z)) | (0, 1) | đầu ra xác suất nhị phân |
| Tanh | (e^z − e^(−z))/(e^z + e^(−z)) | (−1, 1) | tầng ẩn (cũ hơn) |
| Softmax | e^(zᵢ)/Σe^(zⱼ) | xác suất cộng lại = 1 | đầu ra nhiều lớp |

## Mạng nhiều tầng và forward pass

```text
input (x)  →  tầng ẩn (nhiều neuron)  →  tầng ra  →  dự đoán
```

**Forward pass** = tính lần lượt từ input qua từng tầng tới đầu ra.

### Ví dụ tính tay: mạng 2 input → 2 neuron ẩn (ReLU) → 1 đầu ra

x = (1, 2)

Tầng ẩn:
- h₁ = ReLU(0.5·1 + 0.5·2 − 1) = ReLU(0.5) = **0.5**
- h₂ = ReLU(−1·1 + 0.5·2 + 0) = ReLU(0) = **0**

Tầng ra (không activation, regression):
- ŷ = 2·h₁ + 3·h₂ + 0.1 = 2·0.5 + 0 + 0.1 = **1.1**

```python
def relu(z):
    return max(0.0, z)
x1, x2 = 1, 2
h1 = relu(0.5 * x1 + 0.5 * x2 - 1)
h2 = relu(-1 * x1 + 0.5 * x2 + 0)
y = 2 * h1 + 3 * h2 + 0.1
print(h1, h2, round(y, 2))   # 0.5 0.0 1.1
```

## Vì sao cần activation **phi tuyến**?

Nếu bỏ activation, mỗi tầng chỉ là phép biến đổi tuyến tính. Ghép hai phép tuyến tính vẫn là **một** phép tuyến tính:

```text
tầng 1: h = W₁x + b₁
tầng 2: y = W₂h + b₂ = W₂W₁x + (W₂b₁ + b₂) = W'x + b'
```

→ mạng 100 tầng tuyến tính **không mạnh hơn** 1 tầng. Activation phi tuyến (ReLU, sigmoid…) cho phép mạng ghép nhiều "mảnh" đơn giản thành đường cong, ngưỡng, tương tác giữa các feature — ví dụ bài XOR mà một đường thẳng không tách được.


## Tóm tắt

1. Neuron: z = w·x + b, rồi activation.
2. Forward pass: tính tầng này qua tầng khác tới dự đoán.
3. ReLU cho tầng ẩn; sigmoid/softmax cho xác suất đầu ra.
4. Không có phi tuyến → cả mạng sụp về một phép tuyến tính.
