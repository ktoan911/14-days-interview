## Từ văn bản đến con số

Model chỉ làm việc với số. Quy trình:

```text
"Unbelievable results!" → tokens → token IDs → embeddings (vector) → model
```

### Token

Token là mảnh văn bản model xử lý — có thể là **một từ, một phần từ, hoặc dấu câu**:

```text
"Unbelievable results!" → ["Un", "believ", "able", " results", "!"]
```

- Token **không phải lúc nào cũng bằng một từ**; tiếng Việt có dấu thường tốn nhiều token hơn tiếng Anh cho cùng ý.
- Giới hạn **context window** và **chi phí API** đều tính bằng token.

### Embedding

Mỗi token (hoặc cả câu) được biểu diễn bằng một **vector số**, ví dụ 768 chiều. Ý nghĩa gần nhau → vector gần nhau.

Ví dụ minh họa 2 chiều (thật thì nhiều chiều hơn):

| từ | vector |
|---|---|
| "mèo" | (0.9, 0.8) |
| "chó" | (0.8, 0.9) |
| "ô tô" | (−0.7, 0.1) |

"mèo" và "chó" gần nhau; "ô tô" xa. Độ gần thường đo bằng **cosine similarity**. Embedding câu là nền tảng của **tìm kiếm ngữ nghĩa** trong RAG (Day 11).

### Attention (ý tưởng)

Khi xử lý một token, Transformer tính mức **"chú ý"** tới các token khác trong ngữ cảnh. Trong câu *"Con mèo không ăn vì **nó** no"*, khi xử lý "nó", attention đặt trọng số cao vào "mèo". Nhờ vậy model hiểu quan hệ xa trong câu. (Chi tiết công thức Q, K, V không bắt buộc cho phỏng vấn này.)

## Pretraining → Fine-tuning → Prompting

| Cách | Tham số model có đổi không? | Khi nào thông tin vào hệ thống | Hợp với |
|---|---|---|---|
| **Pretraining** | có (học từ đầu, dữ liệu khổng lồ) | lúc huấn luyện | nhà cung cấp model |
| **Fine-tuning** | **có** (huấn luyện thêm trên dữ liệu riêng) | lúc huấn luyện thêm | dạy **phong cách, định dạng, tác vụ** ổn định |
| **Prompt / ngữ cảnh** (gồm RAG) | **không** | **lúc gọi model** | **kiến thức hay thay đổi**, cần trích nguồn |

### Ví dụ chọn cách

- Muốn chatbot trả lời đúng **chính sách nghỉ phép mới cập nhật tuần này** → đưa tài liệu vào **ngữ cảnh/RAG** (dễ cập nhật, trích được nguồn). Fine-tune thì phải huấn luyện lại mỗi lần chính sách đổi.
- Muốn model luôn trả lời theo **mẫu JSON riêng của công ty** cho hàng nghìn ticket → **fine-tuning** có thể đáng (hoặc thử prompt với ví dụ trước).
- Thứ tự thử thường là: **prompt tốt → RAG → fine-tuning**.


## Tóm tắt

1. Token ≠ từ; giới hạn và chi phí tính bằng token.
2. Embedding = vector; nghĩa gần → vector gần.
3. Attention: token "nhìn" các token khác để hiểu ngữ cảnh.
4. Fine-tuning đổi tham số; prompt/RAG thì không.
