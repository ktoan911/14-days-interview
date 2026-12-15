## Mục tiêu hôm nay

Hiểu bên trong một LLM ở mức đủ để giải thích trong phỏng vấn: **self-attention** (query/key/value, trung bình có trọng số của các value — có ví dụ tính bằng số), **multi-head attention** và **thông tin vị trí**, LLM **decoder-only** sinh văn bản bằng **dự đoán token tiếp theo**, **context window**, cách **sampling** (temperature, top-p), các nguyên tắc **prompting** cơ bản, và **hallucination** cùng cách giảm thiểu.

## 1. Self-attention — mỗi token "hỏi" các token khác

Trong câu *"Con mèo không ăn vì **nó** no"*, để hiểu "nó", model cần nhìn sang "mèo". Self-attention làm việc đó cho **mọi** token cùng lúc. Mỗi token được chiếu (bằng ma trận trọng số học được) thành ba vector: **Query (q)** — "tôi đang tìm thông tin gì?"; **Key (k)** — "tôi chứa loại thông tin gì?", để các query khác so khớp; **Value (v)** — "nếu được chọn, tôi đóng góp nội dung gì?".

Với một token, các bước là:

```text
1. score_i  = (q · k_i) / √d        với mọi token i   (d = số chiều của k; chia √d để score không quá lớn)
2. weight_i = softmax(score)_i                         (các trọng số dương, cộng lại = 1)
3. output   = Σ weight_i · v_i                         (trung bình có trọng số của các value)
```

Ý nghĩa: output của token "nó" là **hỗn hợp** thông tin từ các token khác, lấy nhiều nhất từ token có key khớp nhất với query của nó.

Ví dụ số với 3 token, vector 2 chiều:

```python
import math

def softmax(scores):
    exps = [math.exp(s) for s in scores]
    total = sum(exps)
    return [e / total for e in exps]

def dot(a, b):
    return sum(x * y for x, y in zip(a, b))

q = [1.0, 0.0]                                  # query của token đang xét
keys = [[2.0, 0.0], [1.0, 1.0], [0.0, 2.0]]     # key của 3 token
values = [[1.0, 0.0], [0.0, 1.0], [0.5, 0.5]]   # value của 3 token

d = len(q)
scores = [dot(q, k) / math.sqrt(d) for k in keys]
weights = softmax(scores)
output = [sum(w * v[j] for w, v in zip(weights, values)) for j in range(d)]

print([round(s, 3) for s in scores])    # [1.414, 0.707, 0.0]
print([round(w, 3) for w in weights])   # [0.576, 0.284, 0.14]
print([round(x, 3) for x in output])    # [0.646, 0.354]
```

Token 1 có key giống query nhất nên nhận 57.6% trọng số; output nghiêng về value của token 1. Trong model thật, việc này chạy cho mọi token song song bằng phép nhân ma trận — đây là lý do Transformer train nhanh trên GPU hơn RNN (vốn phải xử lý tuần tự). Đổi lại, chi phí attention tăng theo **bình phương** độ dài chuỗi.

## 2. Multi-head attention và thông tin vị trí

**Multi-head attention:** thay vì một bộ q/k/v, mỗi tầng có nhiều "head" (ví dụ 12 hoặc 32), mỗi head có ma trận chiếu riêng nên học một kiểu quan hệ riêng — head này theo dõi quan hệ ngữ pháp (chủ ngữ–động từ), head kia theo dõi đại từ trỏ về đâu, head khác nhìn các token lân cận. Output của các head được nối lại và chiếu về kích thước ban đầu. Một khối Transformer = multi-head attention + mạng feed-forward, kèm residual connection và normalization; LLM xếp chồng hàng chục khối như vậy.

**Thông tin vị trí:** attention tự nó chỉ là trung bình có trọng số — nó **không biết thứ tự** ("chó cắn người" và "người cắn chó" cho cùng tập token). Vì vậy model phải được bổ sung vị trí: cộng một **positional embedding** vào embedding của mỗi token (bản gốc dùng hàm sin/cos, nhiều model học embedding vị trí), hoặc các cách hiện đại như **RoPE** xoay vector q/k theo vị trí.

## 3. LLM decoder-only và next-token prediction

Các LLM phổ biến (GPT, Claude, Llama) là **decoder-only Transformer**: chỉ dùng **causal (masked) attention** — mỗi token chỉ được nhìn các token **đứng trước** nó, không nhìn tương lai. Khi pretraining, model học đoán token tiếp theo tại mọi vị trí (Day 10).

Sinh văn bản là một vòng lặp **autoregressive**: đoán phân phối token tiếp theo → chọn một token → nối vào chuỗi → lặp lại tới khi gặp token kết thúc hoặc đủ độ dài. "Model" đồ chơi dưới đây chỉ nhìn token cuối; LLM thật dựa vào toàn bộ ngữ cảnh phía trước.

```python
next_probs = {
    "<s>": {"Tôi": 0.6, "Bạn": 0.4},
    "Tôi": {"thích": 0.7, "là": 0.3},
    "thích": {"AI": 0.8, "mèo": 0.2},
    "AI": {"</s>": 1.0},
}

def generate_greedy(start="<s>", max_tokens=10):
    tokens = [start]
    for _ in range(max_tokens):
        probs = next_probs[tokens[-1]]
        best = max(probs, key=probs.get)        # greedy: luôn lấy token xác suất cao nhất
        if best == "</s>":
            break
        tokens.append(best)
    return tokens[1:]

print(generate_greedy())   # ['Tôi', 'thích', 'AI']
```

**Context window** = số token tối đa model xử lý trong một lần gọi, tính **cả prompt lẫn câu trả lời** (ví dụ 8K, 128K, 200K token). Vượt quá thì phải cắt bớt, tóm tắt, hoặc dùng RAG để chỉ đưa vào phần liên quan. Ngữ cảnh dài hơn cũng nghĩa là chậm hơn và tốn tiền hơn, và model có thể bỏ sót thông tin nằm giữa ngữ cảnh rất dài.

## 4. Sampling: temperature và top-p

Model trả ra **logits** cho mọi token trong từ vựng; softmax biến chúng thành xác suất. Cách chọn token:

- **Greedy**: luôn lấy token cao nhất — ổn định nhưng dễ lặp, nhàm.
- **Temperature T**: chia logits cho T trước softmax. T < 1 → phân phối "nhọn" hơn (chắc chắn, ít sáng tạo); T > 1 → "phẳng" hơn (đa dạng, dễ lạc đề). T → 0 gần như greedy.
- **Top-p (nucleus sampling)**: chỉ giữ nhóm token có xác suất cao nhất sao cho tổng ≥ p (ví dụ 0.9), bỏ phần đuôi hiếm, rồi lấy mẫu trong nhóm đó. (**Top-k** tương tự nhưng giữ cố định k token.)

```python
logits = [2.0, 1.0, 0.1]
for t in [0.5, 1.0, 2.0]:
    print(t, [round(p, 3) for p in softmax([x / t for x in logits])])   # 0.5 [0.864, 0.117, 0.019] / 1.0 [0.659, 0.242, 0.099] / 2.0 [0.502, 0.304, 0.194]

def top_p_keep(probs, p):
    order = sorted(range(len(probs)), key=lambda i: probs[i], reverse=True)
    kept, total = [], 0.0
    for i in order:
        kept.append(i)
        total += probs[i]
        if total >= p:
            break
    return kept

probs = softmax(logits)
print(top_p_keep(probs, 0.9), top_p_keep(probs, 0.5))   # [0, 1] [0]
```

Thực tế: trích xuất dữ liệu, phân loại, code → temperature thấp (0–0.3); viết sáng tạo, brainstorm → cao hơn (0.7–1.0).

## 5. Prompting cơ bản

- **Hướng dẫn rõ ràng, cụ thể:** nói rõ vai trò, nhiệm vụ, đối tượng người đọc, độ dài; nói điều **cần làm** thay vì chỉ điều cấm.
- **Cung cấp ngữ cảnh** cần thiết (tài liệu, dữ liệu) và tách bạch nó khỏi hướng dẫn (ví dụ bằng tiêu đề hoặc thẻ).
- **Few-shot:** đưa 2–5 ví dụ input → output mẫu; model bắt chước định dạng và cách xử lý trường hợp khó.
- **Định dạng đầu ra:** yêu cầu JSON với các trường cụ thể nếu chương trình sẽ đọc kết quả; vẫn phải **validate** đầu ra trong code. Cho phép nói **"không biết"**; với bài cần lập luận, yêu cầu suy nghĩ từng bước.

```text
Bạn phân loại ticket hỗ trợ khách hàng. Nhãn hợp lệ: billing, bug, account, other.
Trả về JSON đúng dạng: {"label": "...", "reason": "<tối đa 15 từ>"}. Ví dụ:
Ticket: "Tôi bị trừ tiền hai lần tháng này"
{"label": "billing", "reason": "khách bị trừ tiền trùng"}

Ticket: "Không đăng nhập được sau khi đổi mật khẩu"
```

## 6. Hallucination và cách giảm thiểu

**Hallucination** = model tạo ra nội dung nghe hợp lý nhưng sai hoặc không có căn cứ. Nguyên nhân gốc: model được huấn luyện để sinh văn bản **có khả năng cao**, không phải văn bản **đúng**; nó không có cơ chế sẵn để biết mình không biết, và kiến thức dừng ở knowledge cutoff.

| Biện pháp | Tác dụng |
|---|---|
| **RAG / grounding** (Day 11) | đưa tài liệu đúng vào ngữ cảnh, yêu cầu chỉ trả lời từ đó |
| **Trích dẫn** | mỗi khẳng định gắn nguồn → người dùng và hệ thống kiểm tra được |
| **Cho phép từ chối** | "nếu không có trong tài liệu, nói không tìm thấy" |
| **Kiểm chứng (verification)** | kiểm tra đầu ra bằng code/quy tắc (schema, số liệu khớp nguồn), hoặc một lượt LLM kiểm tra độ bám nguồn |
| **Con người duyệt** | bắt buộc với quyết định rủi ro cao (y tế, pháp lý, tài chính) |

## Câu phỏng vấn thường gặp

**Q1. Explain self-attention in simple terms.**

> Each token is projected into a query, a key and a value vector. For a given token, we compare its query with every key using a scaled dot product, apply softmax to get weights that sum to one, and take the weighted average of the values. So each token's new representation is a mix of information from the other tokens it finds most relevant, and this is computed for all tokens in parallel.

**Q2. Why do Transformers need positional information?**

> Attention is just a weighted average over a set of tokens, so on its own it ignores word order: "dog bites man" and "man bites dog" would look the same. Positional information is added either by adding positional embeddings to the token embeddings or with methods like rotary embeddings that encode position inside the attention computation.

**Q3. How does an LLM generate text?**

> A decoder-only LLM uses causal attention, so each position only sees earlier tokens, and it is trained to predict the next token. At inference it generates autoregressively: it computes a probability distribution over the vocabulary for the next token, picks one using greedy decoding or sampling, appends it and repeats until an end token or a length limit.

**Q4. What do temperature and top-p do?**

> Temperature divides the logits before the softmax: low values make the distribution sharper and the output more deterministic, high values make it flatter and more diverse. Top-p keeps only the smallest set of most likely tokens whose cumulative probability reaches p and samples from them, cutting off the long tail of unlikely tokens. For extraction or code I use a low temperature, for creative writing a higher one.

**Q5. What is hallucination and how do you reduce it?**

> Hallucination is when the model produces fluent but false or unsupported content, because it is trained to generate likely text, not verified facts. I reduce it by grounding the model with retrieved documents, requiring citations, allowing it to say it does not know, using a low temperature, and verifying outputs with automatic checks or human review for high-stakes decisions.

## Tóm tắt

1. Self-attention: score = q·k/√d → softmax → trung bình có trọng số của các value.
2. Multi-head học nhiều kiểu quan hệ song song; positional embedding/RoPE bổ sung thứ tự.
3. LLM decoder-only: causal attention, sinh từng token một (autoregressive); context window tính cả prompt lẫn output.
4. Temperature làm phân phối nhọn/phẳng; top-p cắt bỏ đuôi xác suất thấp.
5. Prompt tốt: rõ ràng, có ngữ cảnh, few-shot, định dạng đầu ra cụ thể.
6. Hallucination giảm bằng RAG, trích dẫn, cho phép từ chối, kiểm chứng — không loại bỏ hoàn toàn.
