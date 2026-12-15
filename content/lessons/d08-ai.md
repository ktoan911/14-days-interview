## Mục tiêu hôm nay

Hiểu một mạng neural từ viên gạch nhỏ nhất: **neuron** với **weights** và **bias**, cách ghép neuron thành **tầng (layer)**, cách tính **forward pass** từ input tới dự đoán, các **activation function** phổ biến và vì sao bắt buộc phải có activation **phi tuyến**. Có thể tự tính tay một mạng nhỏ là đủ để trả lời tự tin trong phỏng vấn.

## 1. Một neuron làm gì?

```text
z = w₁·x₁ + w₂·x₂ + b        (tổng có trọng số + bias)
a = activation(z)            (hàm kích hoạt)
```

- **Weights (w)**: mức độ ảnh hưởng của mỗi input; dương là "đẩy lên", âm là "kéo xuống".
- **Bias (b)**: dịch ngưỡng kích hoạt — cho phép neuron "bật" ngay cả khi input nhỏ, hoặc khó bật hơn.
- Weights và bias là **tham số** được học (Day 6, Day 9). Nhìn kỹ: phần z chính là linear regression (Day 5); thêm sigmoid làm activation thì neuron chính là logistic regression.

Ví dụ: x = (2, 1), w = (0.5, −1), b = 0.2
→ z = 0.5·2 + (−1)·1 + 0.2 = **0.2**
→ với ReLU: a = max(0, 0.2) = **0.2**.

## 2. Các activation hay gặp

| Hàm | Công thức | Đầu ra | Dùng ở đâu |
|---|---|---|---|
| ReLU | max(0, z) | [0, ∞) | tầng ẩn (phổ biến nhất) |
| Sigmoid | 1/(1+e^(−z)) | (0, 1) | đầu ra xác suất nhị phân |
| Tanh | (e^z − e^(−z))/(e^z + e^(−z)) | (−1, 1) | tầng ẩn (cũ hơn), RNN |
| Softmax | e^(zᵢ)/Σe^(zⱼ) | các xác suất cộng lại = 1 | đầu ra nhiều lớp |
| GELU | biến thể "mềm" của ReLU | ≈ [−0.17, ∞) | Transformer (Day 13) |

Vì sao ReLU phổ biến ở tầng ẩn? Tính rất rẻ, và với z > 0 đạo hàm luôn bằng 1 nên gradient không bị "teo" dần qua nhiều tầng như sigmoid/tanh (đạo hàm sigmoid tối đa chỉ 0.25 — vấn đề **vanishing gradient**). Nhược điểm: neuron có z luôn âm thì gradient bằng 0 mãi ("dead ReLU"); Leaky ReLU khắc phục bằng độ dốc nhỏ cho z < 0.

**Softmax** biến một vector điểm (gọi là **logits**) thành phân phối xác suất. Điểm cao hơn → xác suất cao hơn, nhưng không phải "thắng tuyệt đối":

```python
import math

def softmax(scores):
    exps = [math.exp(s) for s in scores]
    total = sum(exps)
    return [e / total for e in exps]

probs = softmax([2.0, 1.0, 0.1])     # logits cho 3 lớp: mèo, chó, chim
print([round(p, 3) for p in probs])  # [0.659, 0.242, 0.099]
print(round(sum(probs), 3))          # 1.0
```

## 3. Mạng nhiều tầng và forward pass

```text
input (x)  →  tầng ẩn 1  →  tầng ẩn 2  →  tầng ra  →  dự đoán
```

- Mỗi tầng **dense / fully connected**: mỗi neuron nhận **tất cả** đầu ra của tầng trước.
- **Forward pass** = tính lần lượt từ input qua từng tầng tới đầu ra. Đây là việc model làm khi **inference**, và là bước đầu tiên của mỗi bước **training**.
- Tầng ra chọn theo bài toán: regression → 1 neuron không activation; nhị phân → 1 neuron + sigmoid; nhiều lớp → k neuron + softmax.

### Ví dụ tính tay: 2 input → 2 neuron ẩn (ReLU) → 1 đầu ra

x = (1, 2)

Tầng ẩn:
- h₁ = ReLU(0.5·1 + 0.5·2 − 1) = ReLU(0.5) = **0.5**
- h₂ = ReLU(−1·1 + 0.5·2 + 0) = ReLU(0) = **0**

Tầng ra (không activation, regression):
- ŷ = 2·h₁ + 3·h₂ + 0.1 = 2·0.5 + 0 + 0.1 = **1.1**

Viết thành hàm `dense` dùng lại được — mỗi hàng của W là trọng số của một neuron:

```python
def relu(z):
    return max(0.0, z)

def identity(z):
    return z

def dense(x, W, b, activation):
    return [activation(sum(w * xi for w, xi in zip(row, x)) + bias) for row, bias in zip(W, b)]

x = [1, 2]
h = dense(x, W=[[0.5, 0.5], [-1, 0.5]], b=[-1, 0], activation=relu)
y = dense(h, W=[[2, 3]], b=[0.1], activation=identity)
print(h)                          # [0.5, 0.0]
print([round(v, 2) for v in y])   # [1.1]
```

Trong thư viện thật (PyTorch, NumPy), một tầng là một phép **nhân ma trận** `W·x + b` rồi activation, chạy cho cả batch cùng lúc trên GPU.

**Đếm tham số** — câu hỏi hay gặp. Tầng dense từ n input ra m neuron có n·m weights + m bias. Mạng phân loại ảnh 28×28 = 784 pixel → 128 neuron ẩn → 10 lớp:

```python
def dense_params(n_in, n_out):
    return n_in * n_out + n_out

print(dense_params(784, 128))                           # 100480
print(dense_params(784, 128) + dense_params(128, 10))   # 101770
```

## 4. Vì sao cần activation **phi tuyến**?

Nếu bỏ activation, mỗi tầng chỉ là phép biến đổi tuyến tính. Ghép hai phép tuyến tính vẫn là **một** phép tuyến tính:

```text
tầng 1: h = W₁x + b₁
tầng 2: y = W₂h + b₂ = W₂W₁x + (W₂b₁ + b₂) = W'x + b'
```

→ mạng 100 tầng tuyến tính **không mạnh hơn** 1 tầng. Activation phi tuyến cho phép mạng ghép nhiều "mảnh" đơn giản thành đường cong, ngưỡng, tương tác giữa feature.

Ví dụ kinh điển **XOR**: đầu ra 1 khi đúng một trong hai input bằng 1. Không đường thẳng nào tách được 4 điểm này, nhưng 2 neuron ReLU làm được:

```python
def xor_net(a, b):
    h1 = max(0, a + b)        # đếm số input bằng 1
    h2 = max(0, a + b - 1)    # chỉ bật khi cả hai bằng 1
    return h1 - 2 * h2

print([xor_net(a, b) for a, b in [(0, 0), (0, 1), (1, 0), (1, 1)]])   # [0, 1, 1, 0]
```

Ở đây trọng số được chọn tay; mạng thật **tự học** những trọng số như vậy bằng backpropagation (Day 9).

## Câu phỏng vấn thường gặp

**Q1. What does a single neuron compute?**

> A neuron takes a weighted sum of its inputs, adds a bias, and passes the result through an activation function. The weights control how much each input matters and the bias shifts the activation threshold. With a sigmoid activation, a single neuron is exactly logistic regression.

**Q2. Why do neural networks need non-linear activation functions?**

> Without them, every layer is a linear transformation, and a composition of linear transformations is still linear, so a deep network would be no more expressive than a single linear model. Non-linear activations like ReLU let the network combine simple pieces into complex functions, for example to solve XOR, which no linear model can separate.

**Q3. Why is ReLU so popular for hidden layers?**

> It is very cheap to compute, and its gradient is 1 for positive inputs, so gradients do not shrink layer after layer the way they do with sigmoid or tanh, which reduces the vanishing gradient problem. Its weakness is that neurons stuck in the negative region get zero gradient, which variants like Leaky ReLU or GELU address.

**Q4. What is a forward pass?**

> The forward pass computes the network's output from an input by applying each layer in order: multiply by the weights, add the bias, apply the activation, and feed the result to the next layer. It is all that happens at inference time. During training, it is followed by computing the loss and a backward pass to get gradients.

**Q5. When would you use softmax versus sigmoid at the output?**

> I use sigmoid for binary classification or multi-label problems, where each output is an independent yes or no probability. I use softmax for multi-class problems where exactly one class is correct, because it turns the logits into probabilities that sum to one.

## Tóm tắt

1. Neuron: z = w·x + b, rồi activation; weights và bias là tham số được học.
2. Forward pass: tính tầng này qua tầng khác tới dự đoán; một tầng là W·x + b rồi activation.
3. ReLU cho tầng ẩn; sigmoid cho xác suất nhị phân; softmax cho nhiều lớp.
4. Tầng dense n → m có n·m + m tham số.
5. Không có phi tuyến → cả mạng sụp về một phép tuyến tính (không giải được XOR).
