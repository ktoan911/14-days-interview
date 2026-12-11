## AI, Machine Learning, Deep Learning khác nhau thế nào?

| Khái niệm | Ý nghĩa | Ví dụ |
|---|---|---|
| **AI** | Hệ thống làm được việc "cần trí tuệ". Có thể là luật viết tay. | Chương trình chơi cờ bằng luật if/else |
| **Machine Learning (ML)** | Một nhánh của AI: **học quy luật từ dữ liệu** thay vì lập trình từng luật. | Lọc spam học từ email đã gắn nhãn |
| **Deep Learning (DL)** | Một nhánh của ML: dùng **mạng neural nhiều tầng**. | Nhận diện ảnh, mô hình ngôn ngữ lớn |

Quan hệ: DL ⊂ ML ⊂ AI.

## Thuật ngữ cơ bản

- **Feature (đặc trưng)**: thông tin đầu vào. Ví dụ: nhiệt độ, giờ trong ngày, ngày lễ.
- **Label / target (nhãn)**: thứ cần dự đoán. Ví dụ: sản lượng điện thực tế (MWh).
- **Model**: hàm học từ dữ liệu, biến feature → dự đoán.
- **Training**: quá trình điều chỉnh model cho khớp dữ liệu.
- **Inference / prediction**: dùng model đã huấn luyện cho dữ liệu mới.

## Supervised vs Unsupervised

**Supervised (có giám sát):** dữ liệu huấn luyện **có nhãn** (có đáp án).

| giờ nắng | nhiệt độ | ngày lễ | **sản lượng điện (MWh)** ← nhãn |
|---|---|---|---|
| 8 | 31 | không | 12.4 |
| 3 | 26 | có | 5.1 |

Model học từ các hàng này để dự đoán sản lượng ngày mai.

**Unsupervised (không giám sát):** **không có nhãn**; model tự tìm cấu trúc. Ví dụ: **phân nhóm khách hàng** (clustering) theo số lần mua và số tiền chi, rồi phát hiện "nhóm mua ít nhưng giá trị cao", "nhóm mua thường xuyên"…

## Regression vs Classification (cả hai đều là supervised)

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

## Ví dụ phân loại nhanh

| Bài toán | Loại |
|---|---|
| Dự đoán giá thuê căn hộ | supervised, regression |
| Email có phải spam? | supervised, classification (2 lớp) |
| Ảnh là chó/mèo/chim? | supervised, classification (nhiều lớp) |
| Nhóm bài báo theo chủ đề khi không có nhãn | unsupervised, clustering |
| Số phút giao hàng | supervised, regression |


## Tóm tắt

1. DL ⊂ ML ⊂ AI.
2. Supervised có nhãn; unsupervised không có nhãn.
3. Regression → đại lượng; classification → nhãn.
4. Quyết định theo **ý nghĩa và cách dùng** đầu ra, không theo kiểu dữ liệu.
