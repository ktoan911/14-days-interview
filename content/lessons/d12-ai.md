## Mục tiêu hôm nay

Biết cách **đánh giá** một hệ thống AI một cách có hệ thống, lấy trợ lý RAG làm ví dụ: xây bộ đánh giá, đo **riêng từng tầng** (retrieval, generation), làm **error analysis** theo bằng chứng, chọn **baseline** hợp lý, và nắm tổng quan việc **monitoring** khi chạy thật. Đây là phần phân biệt người "chạy được demo" với người "làm được sản phẩm".

## 1. Quy trình chung

Một vòng lặp xuyên suốt cho mọi hệ thống AI:

```text
bộ đánh giá → baseline → hệ thống → đo metric → phân tích lỗi → sửa → đo lại cùng bộ → monitoring khi chạy thật
```

Nguyên tắc: **không đổi bộ đánh giá giữa các lần so sánh**, đổi **một thứ mỗi lần** (chunk size, prompt, model…), và luôn so với baseline.

## 2. Bộ đánh giá cho trợ lý tài liệu (RAG)

Tạo **50–200 câu hỏi thật** (lấy từ log người dùng hoặc nhờ người hiểu nghiệp vụ viết), mỗi câu có:

| Cột | Ví dụ |
|---|---|
| câu hỏi | "Thời hạn nộp hồ sơ hoàn tiền công tác?" |
| đáp án chuẩn | "30 ngày sau chuyến đi" |
| đoạn nguồn | Sổ tay tài chính, mục 4.2 |
| loại | có đáp án / **không có đáp án** / cần ghép 2 đoạn |

Nhớ thêm **câu hỏi mà tài liệu không trả lời được** để kiểm tra model có biết nói "không tìm thấy", và các câu khó (hỏi về ngoại lệ, tài liệu có phiên bản cũ/mới). Mỗi lỗi gặp ngoài thực tế nên được **thêm vào bộ đánh giá** để không tái phát (regression test).

## 3. Đo riêng từng tầng

| Tầng | Câu hỏi | Metric đơn giản |
|---|---|---|
| Retrieval | đoạn nguồn đúng có trong top-k không? | **hit rate@k** (còn gọi recall@k khi mỗi câu có một đoạn đúng) |
| Generation – đúng | câu trả lời có khớp đáp án chuẩn? | tỉ lệ đúng (chấm tay hoặc theo rubric) |
| Generation – bám nguồn | mọi khẳng định có nằm trong đoạn được trích? | **faithfulness** (tỉ lệ câu trả lời không bịa) |
| Từ chối | với câu không có đáp án, có nói "không tìm thấy"? | tỉ lệ từ chối đúng |
| Vận hành | nhanh, rẻ không? | latency p95, chi phí token mỗi câu |

Tính trên một bộ thu nhỏ 5 câu (câu cuối không có đáp án trong tài liệu):

```python
results = [
    {"gold": "A", "retrieved": ["A", "C", "D"], "correct": True},
    {"gold": "B", "retrieved": ["E", "B", "A"], "correct": False},
    {"gold": "C", "retrieved": ["D", "E", "F"], "correct": False},
    {"gold": "D", "retrieved": ["D", "A", "B"], "correct": True},
    {"gold": None, "retrieved": ["A", "B", "C"], "correct": True},
]

def hit_rate(rows, k):
    answerable = [r for r in rows if r["gold"] is not None]
    return sum(r["gold"] in r["retrieved"][:k] for r in answerable) / len(answerable)

def accuracy(rows):
    return sum(r["correct"] for r in rows) / len(rows)

hits = [r for r in results if r["gold"] is not None and r["gold"] in r["retrieved"][:3]]
print(hit_rate(results, 1), hit_rate(results, 3))   # 0.5 0.75
print(accuracy(results))                            # 0.6
print(round(accuracy(hits), 2))                     # 0.67
```

Dòng cuối là tỉ lệ đúng **khi retrieval đã lấy được đoạn đúng** — nó tách lỗi generation ra khỏi lỗi retrieval: câu 2 có đoạn đúng mà vẫn sai (generation), câu 3 không có đoạn đúng (retrieval).

### Đọc kết quả trên bộ thật

100 câu: hit rate@5 = 0.92; đúng = 0.70; faithfulness = 0.95.
→ Retrieval khá tốt (92% có đoạn đúng) nhưng chỉ 70% trả lời đúng → nút thắt nằm ở **generation**: xem lại prompt, cách sắp xếp đoạn, tài liệu mâu thuẫn. Nếu hit rate@5 chỉ 0.60 thì sửa retrieval trước — generation không thể đúng khi thiếu đoạn nguồn.

**Chấm điểm câu trả lời tự do:** chấm tay theo rubric là chuẩn nhất nhưng chậm. Có thể dùng **LLM-as-a-judge** (một LLM chấm theo rubric) để mở rộng, nhưng phải kiểm tra nó khớp với người chấm trên một mẫu trước khi tin.

## 4. Error analysis theo bằng chứng

Lấy **các câu sai**, đọc từng câu cùng log ngữ cảnh, gom nhóm nguyên nhân:

| Nhóm lỗi | Số câu | Ví dụ |
|---|---|---|
| thiếu đoạn đúng (retrieval) | 12 | bảng phí bị cắt đôi khi chunk |
| tài liệu cũ/mới mâu thuẫn | 7 | chính sách 2024 và 2026 |
| không từ chối khi thiếu thông tin | 6 | bịa con số |
| diễn giải sai | 5 | lấy nhầm điều kiện "thử việc" |

```python
from collections import Counter

error_tags = ["missing_chunk", "missing_chunk", "conflict", "no_refusal", "missing_chunk", "misread"]
top, count = Counter(error_tags).most_common(1)[0]
print([top, count])   # ['missing_chunk', 3]
```

Sửa **nhóm lớn nhất** trước, rồi đo lại trên **cùng** bộ đánh giá. Đừng tối ưu theo cảm giác từ vài ví dụ nổi bật.

## 5. Chọn baseline

| Hệ thống | Baseline hợp lý |
|---|---|
| Trợ lý RAG | tìm theo từ khóa (BM25) và trả nguyên đoạn khớp nhất, không LLM; hoặc LLM không có retrieval |
| Phân loại văn bản | đoán lớp phổ biến nhất; TF-IDF + logistic regression |
| Dự báo số | "giống kỳ trước", trung bình theo mùa |
| Mọi hệ thống | **phiên bản đang chạy** hiện tại |

Nếu hệ thống mới không tốt hơn baseline rõ rệt trên cùng bộ đánh giá → chưa đáng độ phức tạp và chi phí.

## 6. Monitoring khi chạy thật — tổng quan

Đánh giá offline tốt chưa đủ: dữ liệu thật thay đổi. Theo dõi bốn nhóm (chi tiết ở Day 14):

- **Dịch vụ:** tỉ lệ lỗi, latency, chi phí token.
- **Đầu vào:** chủ đề câu hỏi mới, tài liệu mới chưa được index, phân phối dữ liệu đổi (drift).
- **Chất lượng:** phản hồi người dùng (thích/không thích), tỉ lệ "không tìm thấy", chấm mẫu định kỳ bằng người hoặc LLM-as-a-judge.
- **Phiên bản:** ghi lại phiên bản prompt, model, index trong mỗi log để biết thay đổi nào gây giảm chất lượng.

## Câu phỏng vấn thường gặp

**Q1. How would you evaluate a RAG system?**

> I build an evaluation set of realistic questions with reference answers and source passages, including questions the documents cannot answer. Then I measure each stage separately: retrieval with hit rate or recall at k, and generation with answer correctness, faithfulness to the sources and correct refusals. I also track latency and cost, and compare everything against a simple baseline on the same set.

**Q2. What is error analysis and how do you do it?**

> Error analysis means reading the failed examples, finding the root cause of each one and grouping them into categories, such as missing chunk, conflicting documents or wrong interpretation. Counting the categories tells me where the biggest gain is, so I fix the largest group first and then re-run the same evaluation. It replaces guessing with evidence.

**Q3. How do you choose a baseline?**

> I pick the simplest reasonable approach for the task, such as the majority class, a keyword search, or TF-IDF with logistic regression, and if a system already exists, the current production version. The baseline must be evaluated on exactly the same data and metric. A new model is only worth its complexity if it clearly beats the baseline.

**Q4. Can you use an LLM to grade another LLM's answers?**

> Yes, LLM-as-a-judge is a practical way to scale evaluation of free-text answers with a clear rubric. But the judge can be biased, for example towards longer answers, so I first check its agreement with human ratings on a sample and keep spot-checking by hand. For objective items like exact numbers I prefer automatic checks.

**Q5. What would you monitor after deploying an AI assistant?**

> Service health like errors, latency and token cost; input changes like new topics or unindexed documents; and quality signals like user feedback, the rate of "not found" answers and periodic graded samples. I log the versions of the prompt, model and index with every request so I can trace any drop in quality back to a specific change.

## Tóm tắt

1. Bộ đánh giá có câu hỏi thật, đáp án, nguồn, và cả câu không có đáp án; lỗi thực tế được thêm vào bộ.
2. Đo riêng retrieval (hit rate@k) và generation (đúng, bám nguồn, từ chối) để biết nút thắt ở đâu.
3. Error analysis: gom lỗi theo nguyên nhân, sửa nhóm lớn nhất, đo lại cùng bộ.
4. Luôn có baseline, kể cả phiên bản đang chạy.
5. Monitoring: dịch vụ, đầu vào, chất lượng, phiên bản.
