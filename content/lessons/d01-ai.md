## Mục tiêu hôm nay

Nắm chắc "bản đồ" của ngành: AI, Machine Learning, Deep Learning khác nhau thế nào; các thuật ngữ nền (feature, label, model, training, inference); phân biệt **supervised** với **unsupervised**, và **regression** với **classification**. Đây là những câu mở màn của hầu hết buổi phỏng vấn AI junior — trả lời gọn, đúng, có ví dụ là ghi điểm ngay.

## 1. AI, Machine Learning, Deep Learning

| Khái niệm | Ý nghĩa | Ví dụ |
|---|---|---|
| **AI** | Hệ thống làm được việc "cần trí tuệ". Có thể chỉ là luật viết tay. | Chương trình chơi cờ bằng luật if/else, hệ chuyên gia |
| **Machine Learning (ML)** | Một nhánh của AI: **học quy luật từ dữ liệu** thay vì lập trình từng luật. | Lọc spam học từ email đã gắn nhãn |
| **Deep Learning (DL)** | Một nhánh của ML: dùng **mạng neural nhiều tầng**. | Nhận diện ảnh, mô hình ngôn ngữ lớn (LLM) |

Quan hệ: **DL ⊂ ML ⊂ AI**. LLM như ChatGPT là deep learning (mạng Transformer — Day 13).

Khác biệt cốt lõi giữa lập trình truyền thống và ML:

```text
Lập trình truyền thống:  dữ liệu + luật (người viết)   → kết quả
Machine Learning:        dữ liệu + kết quả (nhãn)      → luật (model học được)
```

Khi nào nên dùng ML? Khi luật **quá nhiều, quá mơ hồ hoặc thay đổi liên tục** để viết tay (nhận diện chữ viết, lọc spam), và có **đủ dữ liệu** phản ánh đúng bài toán. Nếu vài dòng if/else đã giải quyết tốt thì không cần ML.

## 2. Thuật ngữ cơ bản

- **Feature (đặc trưng)**: thông tin đầu vào. Ví dụ: giờ nắng, nhiệt độ, ngày lễ.
- **Label / target (nhãn)**: thứ cần dự đoán. Ví dụ: sản lượng điện mặt trời thực tế (MWh).
- **Model**: một hàm biến feature → dự đoán. Bên trong có **tham số (parameters)** được học từ dữ liệu.
- **Hyperparameter**: thiết lập do **người** chọn trước khi học (độ sâu cây, learning rate…), không học trực tiếp từ dữ liệu.
- **Training**: quá trình điều chỉnh tham số để dự đoán khớp nhãn.
- **Inference / prediction**: dùng model đã huấn luyện cho dữ liệu mới.

Ví dụ nhỏ: "học" một ngưỡng để lọc spam từ dữ liệu có nhãn. Feature là số link trong email, nhãn 1 = spam. Tham số duy nhất là ngưỡng `t`; "training" là thử các ngưỡng và giữ ngưỡng đúng nhiều nhất.

```python
# (số link, nhãn): 1 = spam, 0 = không spam
data = [(0, 0), (1, 0), (2, 0), (3, 1), (5, 1), (4, 1), (1, 0), (6, 1)]

def accuracy(threshold, rows):
    correct = 0
    for x, y in rows:
        pred = 1 if x >= threshold else 0
        correct += pred == y
    return correct / len(rows)

def fit(rows):
    candidates = sorted({x for x, _ in rows})
    return max(candidates, key=lambda t: accuracy(t, rows))

t = fit(data)                                     # training
print(t)                                          # 3
print(accuracy(t, data))                          # 1.0
print([1 if x >= t else 0 for x in [0, 3, 7]])    # [0, 1, 1]
```

Dòng cuối là **inference**: áp dụng ngưỡng đã học cho email mới. Model thật phức tạp hơn nhiều, nhưng ý tưởng giống hệt: tham số được chọn từ dữ liệu, không phải do người viết tay. (Accuracy 1.0 trên chính dữ liệu train chưa nói lên gì về dữ liệu mới — Day 2.)

## 3. Supervised vs Unsupervised

**Supervised (có giám sát):** dữ liệu huấn luyện **có nhãn** (có đáp án).

| giờ nắng | nhiệt độ | ngày lễ | **sản lượng điện (MWh)** ← nhãn |
|---|---|---|---|
| 8 | 31 | không | 12.4 |
| 3 | 26 | có | 5.1 |

Model học từ các hàng này để dự đoán sản lượng ngày mai.

**Unsupervised (không giám sát):** **không có nhãn**; model tự tìm cấu trúc. Ví dụ: **phân nhóm khách hàng** (clustering, như k-means) theo số lần mua và số tiền chi, rồi phát hiện "nhóm mua ít nhưng giá trị cao", "nhóm mua thường xuyên". Các dạng khác: giảm chiều (PCA), phát hiện bất thường.

Hai khái niệm nên biết tên:
- **Self-supervised**: nhãn được tạo tự động từ chính dữ liệu, ví dụ che một từ rồi đoán lại, hoặc đoán token tiếp theo. Đây là cách LLM được pretrain (Day 10).
- **Reinforcement learning**: agent học qua **thử và nhận thưởng/phạt** từ môi trường (chơi game, điều khiển robot).

## 4. Regression vs Classification (cả hai đều là supervised)

Câu hỏi quyết định: **đầu ra có ý nghĩa là gì?**

| | Regression | Classification |
|---|---|---|
| Đầu ra | một **đại lượng** liên tục | một **nhãn** trong tập cố định |
| Ví dụ | sản lượng ngày mai = 12.7 MWh | ngày mai sản lượng **có vượt 10 MWh** không? (có/không) |
| Sai số | sai 0.5 MWh khác sai 5 MWh | đúng hoặc sai nhãn |
| Metric thường dùng | MAE, RMSE | accuracy, precision, recall, F1 |

**Bẫy:** đừng quyết định theo **kiểu dữ liệu**.
- Mã bưu chính 700000 là số nhưng là **nhóm** → không phải regression.
- Nhãn lớp 0/1/2 là số nhưng là **loại** → classification.
- Cùng một bài kinh doanh có thể đặt theo cả hai cách: dự đoán **số lượng** (regression) hoặc dự đoán **vượt ngưỡng** để ra cảnh báo (classification). Hãy hỏi: *dự đoán sẽ được dùng để quyết định gì?*

Lưu ý: nhiều model classification thực ra xuất ra **xác suất** (ví dụ 0.83 spam), rồi mới so với ngưỡng để ra nhãn (Day 3, Day 5).

## 5. Ví dụ phân loại nhanh

| Bài toán | Loại |
|---|---|
| Dự đoán giá thuê căn hộ | supervised, regression |
| Email có phải spam? | supervised, classification (2 lớp) |
| Ảnh là chó/mèo/chim? | supervised, classification (nhiều lớp) |
| Nhóm bài báo theo chủ đề khi không có nhãn | unsupervised, clustering |
| Số phút giao hàng | supervised, regression |
| Giao dịch thẻ có bất thường không, khi không có nhãn gian lận | unsupervised, anomaly detection |

## Câu phỏng vấn thường gặp

**Q1. What is the difference between AI, machine learning and deep learning?**

> AI is the broad goal of building systems that perform tasks requiring intelligence, and it can include hand-written rules. Machine learning is a subset of AI where the system learns patterns from data instead of being explicitly programmed. Deep learning is a subset of ML that uses multi-layer neural networks, which work especially well on unstructured data like images, audio and text.

**Q2. What is the difference between supervised and unsupervised learning?**

> In supervised learning every training example has a label, and the model learns a mapping from features to that label, for example predicting house prices or classifying spam. In unsupervised learning there are no labels, so the model looks for structure in the data, such as clusters of similar customers or anomalies. The practical question is simply whether I have the ground-truth answers for my training data.

**Q3. How do you decide whether a problem is regression or classification?**

> I look at what the output means and how it will be used, not at its data type. If the output is a continuous quantity where the size of the error matters, like delivery time in minutes, it is regression. If it is one of a fixed set of categories, like spam or not spam, it is classification, even if the classes are encoded as numbers.

**Q4. What is the difference between a parameter and a hyperparameter?**

> Parameters are learned from the data during training, like the weights of a linear model. Hyperparameters are chosen by me before training, like the learning rate, the regularization strength or the maximum depth of a tree. I tune hyperparameters by comparing models on a validation set.

## Tóm tắt

1. DL ⊂ ML ⊂ AI; ML học luật từ dữ liệu thay vì viết tay.
2. Feature là đầu vào, label là đáp án; parameter do model học, hyperparameter do người chọn.
3. Supervised có nhãn; unsupervised không có nhãn (clustering, anomaly detection).
4. Regression → đại lượng; classification → nhãn trong tập cố định.
5. Quyết định theo **ý nghĩa và cách dùng** đầu ra, không theo kiểu dữ liệu.
