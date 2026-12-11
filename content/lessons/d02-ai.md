## Vì sao phải chia dữ liệu?

Mục tiêu của model là **làm tốt trên dữ liệu mới**, không phải "thuộc bài" dữ liệu cũ. Muốn đo điều đó, ta phải giữ lại một phần dữ liệu mà model **chưa từng thấy**.

## Train / Validation / Test

| Tập | Dùng để | Ví dụ tỉ lệ |
|---|---|---|
| **Train** | model học tham số | 70% |
| **Validation** | **so sánh** model, chọn hyperparameter, chọn feature | 15% |
| **Test** | **một lần cuối**: ước lượng hiệu năng thật | 15% |

Ví dụ quy trình: thử 3 model (A, B, C) → mỗi model học trên train → đo trên validation: A = 82%, B = 86%, C = 84% → chọn B → **chỉ khi đó** đo B trên test một lần: 85%. Con số 85% là ước lượng trung thực cho dữ liệu mới.

Nếu bạn nhìn điểm **test** để chọn giữa A, B, C, thì test đã đóng vai validation → điểm test bị **lạc quan quá mức** (bạn đã vô tình "chọn theo đề thi").

**Cross-validation** (khi dữ liệu ít): chia train thành k phần, lần lượt dùng mỗi phần làm validation, lấy trung bình. Test vẫn để riêng.

## Overfitting và Underfitting

| | Train | Validation | Nghĩa là |
|---|---|---|---|
| **Underfitting** | kém (60%) | kém (58%) | model quá đơn giản / thiếu feature tốt |
| **Vừa đủ** | tốt (88%) | gần bằng (85%) | khái quát tốt |
| **Overfitting** | rất tốt (99%) | kém (70%) | model "thuộc lòng" cả nhiễu |

Ví dụ trực quan: học sinh học thuộc **đáp án** 50 đề cũ (99% trên đề cũ) nhưng gặp đề mới chỉ 70% → overfitting.

Cách giảm overfitting: thêm dữ liệu, đơn giản hóa model, **regularization** (Day 4), early stopping, bớt feature nhiễu.

## Data leakage — "rò rỉ dữ liệu"

**Định nghĩa:** thông tin **không có sẵn lúc dự đoán thật** lại lọt vào quá trình huấn luyện hoặc đánh giá → điểm đẹp giả tạo, triển khai thật thì kém.

Ví dụ cụ thể:

1. **Thông tin tương lai:** dự báo lượng mưa ngày mai, nhưng feature "tổng mưa của tuần" có chứa cả ngày mai.
2. **Feature là hệ quả của nhãn:** dự đoán bệnh nhân có bị bệnh X, nhưng dùng feature "đã kê thuốc điều trị X".
3. **Tiền xử lý trên toàn bộ dữ liệu:** tính mean/std để chuẩn hóa trên **cả train lẫn test** trước khi chia → test "rò" vào train. Đúng: fit trên train, áp dụng sang val/test.
4. **Chia ngẫu nhiên dữ liệu thời gian:** train chứa ngày 20/3, test chứa ngày 19/3 → model được "nhìn trước tương lai". Đúng: train là quá khứ, test là tương lai.
5. **Dùng test để chọn model** (như trên).

Câu hỏi kiểm tra leakage cho mỗi feature: **"Vào đúng thời điểm cần dự đoán, giá trị này đã tồn tại chưa?"**


## Tóm tắt

1. Train để học, validation để chọn, test để báo cáo một lần.
2. Overfitting: train tốt, validation kém; underfitting: cả hai kém.
3. Leakage = dùng thông tin không có lúc dự đoán thật.
4. Dữ liệu thời gian: chia theo thời gian; tiền xử lý fit trên train.
