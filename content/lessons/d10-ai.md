## Mục tiêu hôm nay

Hiểu cách một mô hình ngôn ngữ "nhìn" văn bản: **token** và **token ID**, **embedding** (vector biểu diễn nghĩa, đo độ gần bằng cosine similarity), rồi vòng đời của một LLM: **pretraining** → **fine-tuning** (và instruction tuning) → **prompting/RAG**. Mục tiêu thực tế: biết chọn giữa prompt, RAG và fine-tuning cho một bài toán cụ thể.

## 1. Từ văn bản đến con số

Model chỉ làm việc với số. Quy trình:

```text
"Unbelievable results!" → tokens → token IDs → embeddings (vector) → model
```

### Token

Token là mảnh văn bản model xử lý — có thể là **một từ, một phần từ, hoặc dấu câu**:

```text
"Unbelievable results!" → ["Un", "believ", "able", " results", "!"]
```

- Tokenizer hiện đại (BPE, WordPiece, SentencePiece) **học bộ từ vựng subword từ dữ liệu**: chuỗi hay gặp thành một token, từ hiếm bị tách thành nhiều mảnh. Nhờ vậy không bao giờ gặp từ "lạ" hoàn toàn.
- Token **không phải lúc nào cũng bằng một từ**. Quy tắc ước lượng với tiếng Anh: 1 token ≈ 4 ký tự ≈ 0.75 từ. Tiếng Việt có dấu thường tốn **nhiều token hơn** cho cùng ý.
- Giới hạn **context window** và **chi phí API** đều tính bằng token.
- Mỗi token trong từ vựng có một **ID** (số nguyên); model thật sự nhận vào dãy ID.

Mô phỏng thu nhỏ: tách tham lam theo mảnh dài nhất có trong từ vựng (tokenizer thật phức tạp hơn, nhưng kết quả cùng tinh thần):

```python
vocab = {"un": 0, "believ": 1, "able": 2, " result": 3, "s": 4, "!": 5}

def tokenize(text):
    tokens, i = [], 0
    while i < len(text):
        for length in range(len(text) - i, 0, -1):
            piece = text[i:i + length]
            if piece in vocab:
                tokens.append(piece)
                i += length
                break
        else:
            raise ValueError("unknown character: " + text[i])
    return tokens

tokens = tokenize("unbelievable results!")
print(tokens)                       # ['un', 'believ', 'able', ' result', 's', '!']
print([vocab[t] for t in tokens])   # [0, 1, 2, 3, 4, 5]
print(tokenize("unable!"))          # ['un', 'able', '!']
```

### Embedding

Mỗi token ID được tra ra một **vector số** (ví dụ 768 hay 4096 chiều) từ một bảng embedding — bảng này cũng là tham số được học. Sau khi học, **ý nghĩa gần nhau → vector gần nhau**. Ngoài embedding từng token, còn có **embedding cả câu/đoạn** do các embedding model tạo ra — nền tảng của tìm kiếm ngữ nghĩa và RAG (Day 11).

Ví dụ minh họa 2 chiều (thật thì nhiều chiều hơn):

| từ | vector |
|---|---|
| "mèo" | (0.9, 0.8) |
| "chó" | (0.8, 0.9) |
| "ô tô" | (−0.7, 0.1) |

Độ gần thường đo bằng **cosine similarity** = tích vô hướng chia tích độ dài, nằm trong [−1, 1]: gần 1 là cùng hướng (cùng nghĩa), gần 0 là không liên quan.

```python
import math

def cosine(a, b):
    dot = sum(x * y for x, y in zip(a, b))
    return dot / (math.sqrt(sum(x * x for x in a)) * math.sqrt(sum(y * y for y in b)))

cat, dog, car = (0.9, 0.8), (0.8, 0.9), (-0.7, 0.1)
print(round(cosine(cat, dog), 2))   # 0.99
print(round(cosine(cat, car), 2))   # -0.65
```

Sau bước embedding, Transformer dùng **attention** để mỗi token "nhìn" các token khác trong ngữ cảnh và cập nhật nghĩa của mình (chi tiết ở Day 13).

## 2. Pretraining — học ngôn ngữ từ dữ liệu khổng lồ

- **Mục tiêu:** đoán **token tiếp theo** (next-token prediction) trên hàng nghìn tỷ token văn bản (web, sách, code). Không cần gắn nhãn tay: nhãn chính là token tiếp theo trong văn bản → **self-supervised** (Day 1).
- Kết quả là **base model**: biết ngữ pháp, kiến thức, cách lập luận, nhưng chỉ giỏi "viết tiếp", chưa giỏi làm theo hướng dẫn.
- Cực kỳ tốn kém (hàng nghìn GPU, nhiều tuần) → chỉ nhà cung cấp model làm.
- Kiến thức bị "đóng băng" tại thời điểm dữ liệu được thu thập (**knowledge cutoff**).

## 3. Fine-tuning — huấn luyện thêm trên dữ liệu riêng

- **Instruction tuning / post-training:** fine-tune base model trên các cặp (yêu cầu, câu trả lời tốt), rồi thường thêm học từ phản hồi của con người (RLHF hoặc biến thể) → **chat model** biết làm theo hướng dẫn, từ chối yêu cầu nguy hiểm.
- **Fine-tuning cho tác vụ riêng:** vài trăm đến vài nghìn ví dụ có nhãn của bạn → model học **phong cách, định dạng, tác vụ** ổn định (phân loại ticket, trích xuất JSON theo mẫu).
- **Full fine-tuning** cập nhật mọi tham số (tốn kém); **parameter-efficient fine-tuning** như **LoRA** chỉ học thêm một lượng nhỏ tham số → rẻ hơn nhiều, phổ biến trong thực tế.
- Rủi ro: cần dữ liệu chất lượng, có thể làm model quên bớt khả năng chung, mỗi lần kiến thức đổi lại phải train lại.

## 4. Pretraining vs Fine-tuning vs Prompting/RAG

| Cách | Tham số model có đổi không? | Khi nào thông tin vào hệ thống | Hợp với |
|---|---|---|---|
| **Pretraining** | có (học từ đầu, dữ liệu khổng lồ) | lúc huấn luyện | nhà cung cấp model |
| **Fine-tuning** | **có** (huấn luyện thêm trên dữ liệu riêng) | lúc huấn luyện thêm | dạy **phong cách, định dạng, tác vụ** ổn định |
| **Prompt / ngữ cảnh** (gồm RAG) | **không** | **lúc gọi model** | **kiến thức hay thay đổi**, cần trích nguồn |

Ví dụ chọn cách:
- Chatbot phải trả lời đúng **chính sách nghỉ phép mới cập nhật tuần này** → đưa tài liệu vào **ngữ cảnh/RAG** (dễ cập nhật, trích được nguồn). Fine-tune thì phải train lại mỗi lần chính sách đổi, và vẫn có thể "nhớ nhầm".
- Model phải luôn trả lời theo **mẫu JSON riêng của công ty** cho hàng nghìn ticket → thử prompt có ví dụ trước; nếu vẫn không ổn định hoặc prompt quá dài/tốn kém → **fine-tuning** có thể đáng.
- Thứ tự thử thường là: **prompt tốt → RAG → fine-tuning**, vì chi phí và độ phức tạp tăng dần.

## Câu phỏng vấn thường gặp

**Q1. What is a token and why does it matter?**

> A token is the unit of text a language model processes: a whole word, part of a word or a punctuation mark, produced by a subword tokenizer like BPE. Each token maps to an integer ID, which is then looked up as an embedding vector. Tokens matter in practice because context-window limits, latency and API cost are all measured in tokens, and some languages need more tokens per sentence than English.

**Q2. What is an embedding?**

> An embedding is a dense vector of numbers that represents a token, sentence or document, learned so that items with similar meaning end up close to each other. We usually compare embeddings with cosine similarity. Sentence embeddings are what power semantic search and the retrieval step in RAG.

**Q3. What is the difference between pretraining and fine-tuning?**

> Pretraining trains a model from scratch on a huge unlabeled corpus with a self-supervised objective like next-token prediction, which gives broad language ability and world knowledge. Fine-tuning continues training a pretrained model on a smaller, task-specific dataset to adapt its behavior, style or output format. Methods like LoRA make fine-tuning cheap by training only a small number of extra parameters.

**Q4. When would you use RAG instead of fine-tuning?**

> I use RAG when the model needs knowledge that changes often or must be cited, like internal policies or product documentation, because I can update the document index without retraining and show sources. Fine-tuning is better for teaching a consistent behavior or format, not for injecting facts that change. I usually try prompting first, then RAG, and only fine-tune if those are not enough.

## Tóm tắt

1. Văn bản → token → ID → embedding → model; token ≠ từ; giới hạn và chi phí tính bằng token.
2. Embedding = vector học được; nghĩa gần → vector gần; đo bằng cosine similarity.
3. Pretraining: next-token prediction trên dữ liệu khổng lồ → base model.
4. Fine-tuning (instruction tuning, LoRA) đổi tham số; prompt/RAG thì không.
5. Kiến thức hay đổi → RAG; hành vi/định dạng ổn định → fine-tuning; luôn thử prompt trước.
