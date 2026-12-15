## Mục tiêu hôm nay

Hiểu trọn pipeline **RAG (Retrieval-Augmented Generation)**: chuẩn bị tài liệu (**chunking**, **embedding**, index), trả lời câu hỏi (**retrieval**, **generation**), vì sao cần **grounding** và trích dẫn, và quan trọng nhất trong phỏng vấn: khi trợ lý trả lời sai, làm sao biết lỗi nằm ở **retrieval** hay **generation**.

## 1. RAG là gì? Vì sao cần?

LLM chỉ biết những gì có trong dữ liệu pretraining (Day 10): không biết tài liệu nội bộ của công ty, không biết chính sách mới cập nhật, và khi không biết thì có thể **bịa** (hallucination). RAG giải quyết bằng cách: trước khi để LLM trả lời, ta **tìm** các đoạn tài liệu liên quan và **đưa vào prompt** làm ngữ cảnh. Model trả lời dựa trên tài liệu đó (**grounding**), lý tưởng là kèm **trích dẫn**.

Ưu điểm so với fine-tuning: cập nhật kiến thức chỉ cần cập nhật index, trích được nguồn, kiểm soát được quyền truy cập theo tài liệu.

## 2. Pipeline từng bước (ví dụ trợ lý tra cứu sổ tay nhân sự)

**Chuẩn bị (offline, chạy lại khi tài liệu đổi):**
1. **Thu thập** tài liệu: sổ tay nhân sự PDF, trang wiki; làm sạch (bỏ header/footer lặp, giữ bảng).
2. **Chunking**: cắt thành đoạn khoảng 200–800 token, có **chồng lấn (overlap)** nhỏ để ý không bị cắt đứt ở ranh giới; ưu tiên cắt theo cấu trúc (mục, đoạn) thay vì cắt máy móc. Giữ **metadata**: tên tài liệu, mục, ngày cập nhật, quyền truy cập.
3. **Embedding** mỗi đoạn (Day 10) và lưu vào **vector index** (vector database).

**Khi người dùng hỏi (online):**
4. Câu hỏi: *"Nhân viên thử việc được nghỉ phép năm bao nhiêu ngày?"*
5. **Retrieval**: embedding câu hỏi → lấy **top-k** đoạn gần nhất. Thường kết hợp tìm theo từ khóa (BM25) = **hybrid search**, lọc theo metadata, và có thể thêm **reranker** sắp xếp lại top-k cho chính xác hơn.
6. **Đưa vào prompt**: hướng dẫn + các đoạn đã lấy (kèm nguồn) + câu hỏi.
7. **Generation**: LLM viết câu trả lời + trích dẫn mục tài liệu.

```text
câu hỏi → [retriever] → top-k đoạn → [prompt + LLM] → câu trả lời + nguồn
```

Chunking với overlap — ví dụ cắt theo số từ:

```python
def chunk_words(text, size, overlap):
    words = text.split()
    step = size - overlap
    chunks = []
    for start in range(0, len(words), step):
        chunks.append(" ".join(words[start:start + size]))
        if start + size >= len(words):
            break
    return chunks

print(chunk_words("a b c d e f g h i j", 4, 1))   # ['a b c d', 'd e f g', 'g h i j']
```

Chunk quá nhỏ → mất ngữ cảnh (một dòng bảng không có tiêu đề cột); chunk quá lớn → nhiều nội dung nhiễu, tốn token, embedding bị "loãng".

## 3. Retrieval — mô phỏng thu nhỏ

Thay embedding thật bằng vector đếm từ (bag of words) để thấy cơ chế "chấm điểm rồi lấy top-k":

```python
import math
from collections import Counter

chunks = [
    "nhân viên chính thức được nghỉ phép 12 ngày mỗi năm",
    "nhân viên thử việc không được nghỉ phép năm",
    "hoàn tiền công tác trong vòng 30 ngày sau chuyến đi",
]

def bow_cosine(a, b):
    ca, cb = Counter(a.lower().split()), Counter(b.lower().split())
    dot = sum(ca[w] * cb[w] for w in ca)
    na = math.sqrt(sum(v * v for v in ca.values()))
    nb = math.sqrt(sum(v * v for v in cb.values()))
    return dot / (na * nb)

def retrieve(query, chunks, k):
    order = sorted(range(len(chunks)), key=lambda i: bow_cosine(query, chunks[i]), reverse=True)
    return order[:k]

q = "nhân viên thử việc được nghỉ phép mấy ngày"
print([round(bow_cosine(q, c), 2) for c in chunks])   # [0.6, 0.78, 0.1]
print(retrieve(q, chunks, 2))                          # [1, 0]
```

Để ý: đoạn 0 (nhân viên **chính thức**) vẫn đạt 0.6 vì trùng nhiều từ. Embedding thật hiểu nghĩa tốt hơn đếm từ, nhưng hiện tượng "đoạn gần giống mà sai đối tượng" vẫn xảy ra — đó là nguồn lỗi kinh điển ở mục 5.

## 4. Generation và grounding

Prompt mẫu cho bước generation:

```text
Bạn là trợ lý nhân sự. Chỉ trả lời dựa trên các đoạn tài liệu bên dưới.
Nếu tài liệu không có thông tin, trả lời: "Tôi không tìm thấy thông tin này trong tài liệu."
Sau mỗi khẳng định, ghi nguồn dạng [tên tài liệu - mục].

[Sổ tay nhân sự - 3.2] Nhân viên thử việc không được nghỉ phép năm...
[Sổ tay nhân sự - 3.1] Nhân viên chính thức được nghỉ phép 12 ngày mỗi năm...

Câu hỏi: Nhân viên thử việc được nghỉ phép năm bao nhiêu ngày?
```

- **Grounding** = câu trả lời chỉ dựa trên ngữ cảnh được cung cấp, mọi khẳng định đều truy được về một đoạn nguồn.
- Cho phép model nói **"không tìm thấy"** — nếu không, nó sẽ cố trả lời bằng kiến thức chung.
- Trích dẫn giúp người dùng kiểm tra và giúp ta debug.

## 5. Trả lời sai — lỗi ở retrieval hay generation?

**Bằng chứng đầu tiên:** log **chính xác các đoạn đã đưa vào prompt** cho câu hỏi đó (cùng với điểm retrieval, phiên bản prompt và model).

| Quan sát | Loại lỗi | Hướng sửa |
|---|---|---|
| Đoạn chứa đáp án **không** nằm trong top-k | **Retrieval** | chunking (bảng bị cắt đôi?), embedding model, hybrid search, reranker, lọc metadata (đúng phiên bản tài liệu), tăng k |
| Đoạn đúng **có** trong ngữ cảnh nhưng câu trả lời sai / bịa thêm | **Generation / grounding** | prompt yêu cầu trích dẫn và chỉ dùng ngữ cảnh, đặt đoạn quan trọng lên đầu, xử lý tài liệu mâu thuẫn (cũ/mới), model mạnh hơn |
| Tài liệu **không có** đáp án nhưng model vẫn trả lời tự tin | **Thiếu khả năng từ chối** | prompt cho phép "không tìm thấy", kiểm tra độ bám nguồn trước khi trả về |
| Tài liệu nguồn **sai hoặc lỗi thời** | **Dữ liệu** | cập nhật/xóa tài liệu cũ, ưu tiên theo ngày cập nhật |

Ví dụ: người dùng hỏi số ngày phép thử việc; trợ lý trả lời "12 ngày", trong khi sổ tay ghi nhân viên thử việc không có phép năm.
- Kiểm tra log: top-3 đoạn đều nói về **nhân viên chính thức**; đoạn "thử việc" không được lấy → **lỗi retrieval**.
- Sửa: chunk lại để mục "Thử việc" thành đoạn riêng có tiêu đề, thêm hybrid search để từ khóa "thử việc" được ưu tiên. Rồi đo lại trên bộ câu hỏi đánh giá (Day 12).

RAG **giảm** việc bịa nhưng không loại bỏ hoàn toàn: model vẫn có thể diễn giải sai, ghép sai hai đoạn, hoặc dùng kiến thức sẵn có. Vì vậy cần **đánh giá** có hệ thống và yêu cầu trích dẫn.

## Câu phỏng vấn thường gặp

**Q1. What is RAG and why would you use it?**

> Retrieval-Augmented Generation retrieves relevant documents for a question and puts them into the prompt so the LLM answers based on that context. It lets the model use private or up-to-date knowledge without retraining, reduces hallucination by grounding answers in sources, and makes citations possible. Updating knowledge is as simple as updating the index.

**Q2. Walk me through a RAG pipeline.**

> Offline, I collect and clean documents, split them into chunks with some overlap and metadata, embed each chunk and store the vectors in an index. Online, I embed the user's question, retrieve the top-k most similar chunks, often with hybrid keyword search and a reranker, and build a prompt with instructions, the chunks and their sources. The LLM then generates an answer with citations, and is allowed to say it could not find the answer.

**Q3. How do you choose the chunk size?**

> It is a trade-off: chunks that are too small lose context, while chunks that are too large add noise, dilute the embedding and cost more tokens. I start with a few hundred tokens with a small overlap, split along document structure like headings, and then tune the size on an evaluation set by measuring retrieval recall.

**Q4. A RAG assistant gives a wrong answer. How do you debug it?**

> First I look at the logged context that was actually sent to the model for that question. If the chunk with the correct answer was not retrieved, it is a retrieval problem, and I look at chunking, the embedding model, hybrid search, metadata filters or k. If the right chunk was there but the answer was still wrong, it is a generation or grounding problem, so I work on the prompt, citations, conflicting documents or the model. Then I add the case to the evaluation set and measure again.

## Tóm tắt

1. RAG = tìm đoạn liên quan → đưa vào prompt → trả lời có nguồn; cập nhật kiến thức không cần train lại.
2. Offline: làm sạch, chunk (có overlap, metadata), embedding, index. Online: retrieve top-k (hybrid, rerank), generate.
3. Grounding: chỉ dùng ngữ cảnh, trích nguồn, cho phép "không tìm thấy".
4. Chẩn đoán bằng log ngữ cảnh: thiếu đoạn đúng = retrieval; có mà vẫn sai = generation.
5. RAG giảm chứ không loại bỏ hallucination → cần đánh giá (Day 12).
