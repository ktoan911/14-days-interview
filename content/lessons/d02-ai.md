## Mục tiêu hôm nay

Hiểu vì sao phải chia dữ liệu thành **train / validation / test**, cách dùng đúng từng tập (kể cả cross-validation và dữ liệu theo thời gian), cách đọc cặp điểm train–validation để nhận ra **overfitting / underfitting**, và cách phát hiện **data leakage** — lỗi khiến model "đẹp trên giấy, hỏng khi chạy thật". Đây là chủ đề gần như chắc chắn bị hỏi.

## 1. Vì sao phải chia dữ liệu?

Mục tiêu của model là **làm tốt trên dữ liệu mới**, không phải "thuộc bài" dữ liệu cũ. Muốn đo điều đó, ta phải giữ lại một phần dữ liệu mà model **chưa từng thấy**. Đo trên chính dữ liệu train giống như cho học sinh thi lại đúng đề đã chữa: điểm cao nhưng không nói lên gì.

## 2. Train / Validation / Test

| Tập | Dùng để | Ví dụ tỉ lệ |
|---|---|---|
| **Train** | model học tham số | 70% |
| **Validation** | **so sánh** model, chọn hyperparameter, chọn feature | 15% |
| **Test** | **một lần cuối**: ước lượng hiệu năng thật | 15% |

Ví dụ quy trình: thử 3 model (A, B, C) → mỗi model học trên train → đo trên validation: A = 82%, B = 86%, C = 84% → chọn B → **chỉ khi đó** đo B trên test một lần: 85%. Con số 85% là ước lượng trung thực cho dữ liệu mới.

Nếu bạn nhìn điểm **test** để chọn giữa A, B, C, thì test đã đóng vai validation → điểm test bị **lạc quan quá mức** (bạn đã vô tình "chọn theo đề thi").

Với dữ liệu **theo thời gian** (doanh số, giá, log), không chia ngẫu nhiên mà cắt theo thời gian: quá khứ để train, giai đoạn sau để validation, giai đoạn cuối để test.

```python
days = list(range(1, 21))          # 20 ngày, đã sắp theo thời gian
train, val, test = days[:14], days[14:17], days[17:]
print(train[-1], val, test)        # 14 [15, 16, 17] [18, 19, 20]
```

**Cross-validation (k-fold)** khi dữ liệu ít: chia phần train thành k phần, lần lượt dùng mỗi phần làm validation, k−1 phần còn lại để học, rồi lấy trung bình k điểm. Mọi mẫu đều được dùng để đánh giá đúng một lần. Test vẫn để riêng.

```python
def k_fold(n, k):
    size = n // k
    folds = []
    for i in range(k):
        val_idx = list(range(i * size, (i + 1) * size))
        train_idx = [j for j in range(n) if j not in val_idx]
        folds.append((train_idx, val_idx))
    return folds

folds = k_fold(6, 3)
print(len(folds))     # 3
print(folds[1][0], folds[1][1])   # [0, 1, 4, 5] [2, 3]
```

Lưu ý: với dữ liệu thời gian, k-fold thường được thay bằng **time-series split** (luôn train trên quá khứ, validate trên tương lai gần). Với lớp hiếm, dùng **stratified** split để mỗi phần có tỉ lệ lớp giống nhau.

## 3. Overfitting và Underfitting

| | Train | Validation | Nghĩa là |
|---|---|---|---|
| **Underfitting** | kém (60%) | kém (58%) | model quá đơn giản / thiếu feature tốt |
| **Vừa đủ** | tốt (88%) | gần bằng (85%) | khái quát tốt |
| **Overfitting** | rất tốt (99%) | kém (70%) | model "thuộc lòng" cả nhiễu |

Ví dụ trực quan: học sinh học thuộc **đáp án** 50 đề cũ (99% trên đề cũ) nhưng gặp đề mới chỉ 70% → overfitting.

Góc nhìn **bias–variance**: underfitting = **bias cao** (model quá cứng, sai có hệ thống); overfitting = **variance cao** (model quá nhạy với dữ liệu train cụ thể, đổi dữ liệu là đổi kết quả).

| Triệu chứng | Thử gì |
|---|---|
| Overfitting | thêm dữ liệu, đơn giản hóa model, regularization (Day 4), early stopping, bớt feature nhiễu |
| Underfitting | model mạnh hơn, feature tốt hơn, giảm regularization, huấn luyện lâu hơn |

## 4. Data leakage — "rò rỉ dữ liệu"

**Định nghĩa:** thông tin **không có sẵn lúc dự đoán thật** lại lọt vào quá trình huấn luyện hoặc đánh giá → điểm đẹp giả tạo, triển khai thật thì kém.

Các dạng hay gặp:

1. **Thông tin tương lai:** dự báo lượng mưa ngày mai, nhưng feature "tổng mưa của tuần" có chứa cả ngày mai.
2. **Feature là hệ quả của nhãn:** dự đoán bệnh nhân có bị bệnh X, nhưng dùng feature "đã kê thuốc điều trị X". Dự đoán khách rời dịch vụ, nhưng dùng "đã gửi yêu cầu hủy".
3. **Tiền xử lý trên toàn bộ dữ liệu:** tính mean/std để chuẩn hóa trên **cả train lẫn test** trước khi chia → thông tin test "rò" vào train. Đúng: fit trên train, áp dụng sang val/test.
4. **Chia ngẫu nhiên dữ liệu thời gian:** train chứa ngày 20/3, test chứa ngày 19/3 → model được "nhìn trước tương lai".
5. **Trùng mẫu giữa các tập:** cùng một khách hàng/bệnh nhân xuất hiện ở cả train và test → nên chia theo **nhóm** (group split).
6. **Dùng test để chọn model** (như mục 2).

Ví dụ dạng 3 bằng số: mean để chuẩn hóa phải tính từ train.

```python
train_vals = [10, 12, 14]
test_vals = [30, 32]
mean_train = sum(train_vals) / len(train_vals)
mean_all = sum(train_vals + test_vals) / len(train_vals + test_vals)
print(mean_train)   # 12.0
print(mean_all)     # 19.6
```

Con số 19.6 bị kéo lên bởi hai giá trị của test — nếu dùng nó để chuẩn hóa, model đã "nhìn thấy" test.

Câu hỏi kiểm tra leakage cho mỗi feature: **"Vào đúng thời điểm cần dự đoán, giá trị này đã tồn tại chưa?"** Dấu hiệu nghi leakage: điểm validation **tốt bất thường** (ví dụ 0.99), hoặc một feature quan trọng vượt trội so với mọi feature khác.

## Câu phỏng vấn thường gặp

**Q1. Why do we need separate validation and test sets?**

> The validation set is used repeatedly to make decisions: choosing the model, hyperparameters and features. Because we optimize against it, its score becomes slightly optimistic. The test set is touched only once at the end, so it gives an honest estimate of performance on unseen data.

**Q2. How do you detect overfitting and what do you do about it?**

> I compare training and validation metrics: a large gap, such as 99% on train and 70% on validation, indicates overfitting. Learning curves where validation loss starts rising while training loss keeps falling show the same thing. To fix it I can get more data, simplify the model, add regularization, use early stopping or remove noisy features.

**Q3. What is data leakage? Give an example.**

> Data leakage is when information that would not be available at prediction time ends up in training or evaluation, so offline metrics look much better than real performance. A classic example is normalizing with the mean of the whole dataset before splitting, or using a feature like "cancellation request submitted" to predict churn. I check each feature by asking whether its value exists at the moment the prediction is made, and I am suspicious of scores that look too good.

**Q4. How would you split time-series data?**

> I split by time instead of randomly: train on the past, validate on the following period and test on the most recent period. A random split lets the model see the future, which leaks information. For cross-validation I use a rolling or expanding window so that each validation fold is always after its training data.

## Tóm tắt

1. Train để học, validation để chọn, test để báo cáo **một lần**.
2. Cross-validation khi dữ liệu ít; dữ liệu thời gian thì chia theo thời gian.
3. Overfitting: train tốt, validation kém (variance cao); underfitting: cả hai kém (bias cao).
4. Leakage = dùng thông tin không có lúc dự đoán thật; tiền xử lý luôn fit trên train.
5. Kiểm tra mỗi feature: "lúc dự đoán, giá trị này đã có chưa?".
