## RAG là gì?

**Retrieval-Augmented Generation**: trước khi để LLM trả lời, ta **tìm** các đoạn tài liệu liên quan và **đưa vào prompt** làm ngữ cảnh. Model trả lời dựa trên tài liệu đó (**grounding**), lý tưởng là kèm **trích dẫn**.

## Pipeline từng bước (ví dụ trợ lý tra cứu sổ tay nhân sự)

**Chuẩn bị (offline, làm một lần):**
1. **Thu thập** tài liệu: sổ tay nhân sự PDF, trang wiki.
2. **Chunking**: cắt thành đoạn ~300–800 token, có chồng lấn nhỏ; giữ **metadata** (tên tài liệu, mục, ngày cập nhật).
3. **Embedding** mỗi đoạn (Day 10) và lưu vào **vector index**.

**Khi người dùng hỏi (online):**
4. Câu hỏi: *"Nhân viên thử việc được nghỉ phép năm bao nhiêu ngày?"*
5. **Retrieval**: embedding câu hỏi → lấy **top-k** đoạn gần nhất (có thể kết hợp tìm theo từ khóa = hybrid search, lọc theo metadata).
6. **Đưa vào prompt**: "Chỉ dựa vào các đoạn sau để trả lời; nếu không có thông tin, nói không tìm thấy; trích nguồn."
7. **Generation**: LLM viết câu trả lời + trích dẫn mục tài liệu.

```text
câu hỏi → [retriever] → top-k đoạn → [prompt + LLM] → câu trả lời + nguồn
```

## Trả lời sai — lỗi ở retrieval hay generation?

**Bằng chứng đầu tiên:** log **chính xác các đoạn đã đưa vào prompt** cho câu hỏi đó.

| Quan sát | Loại lỗi | Hướng sửa |
|---|---|---|
| Đoạn chứa đáp án **không** nằm trong top-k | **Retrieval** | chunking (bảng bị cắt đôi?), embedding model, hybrid keyword search, lọc metadata (đúng phiên bản tài liệu), tăng k |
| Đoạn đúng **có** trong ngữ cảnh nhưng câu trả lời sai / bịa thêm | **Generation / grounding** | prompt yêu cầu trích dẫn và chỉ dùng ngữ cảnh, cho phép "không tìm thấy", xử lý tài liệu mâu thuẫn (cũ/mới), model mạnh hơn |
| Tài liệu **không có** đáp án nhưng model vẫn trả lời tự tin | **Thiếu khả năng từ chối** | prompt + kiểm tra độ bám nguồn, câu trả lời mặc định "không tìm thấy" |

### Ví dụ

Người dùng hỏi số ngày phép thử việc; trợ lý trả lời "12 ngày" (sai, đúng là 0 ngày trong thử việc).
- Kiểm tra log: top-3 đoạn đều nói về **nhân viên chính thức** (12 ngày); đoạn "thử việc" không được lấy → **lỗi retrieval**. Sửa: chunk lại để mục "Thử việc" không bị gộp, thêm tìm theo từ khóa "thử việc".

## RAG không hết hallucination

RAG **giảm** việc bịa nhưng không loại bỏ hoàn toàn: model vẫn có thể diễn giải sai, ghép sai hai đoạn, hoặc dùng kiến thức sẵn có. Vì vậy cần **đánh giá** (Day 12) và yêu cầu trích dẫn.


## Tóm tắt

1. RAG = tìm đoạn liên quan → đưa vào prompt → trả lời có nguồn.
2. Chuẩn bị: chunk, embedding, index; khi hỏi: retrieve top-k, generate.
3. Chẩn đoán bằng log ngữ cảnh: thiếu đoạn đúng = retrieval; có mà vẫn sai = generation.
4. RAG giảm chứ không loại bỏ hallucination.
