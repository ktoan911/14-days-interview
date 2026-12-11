## Baseline — mốc so sánh bắt buộc

**Baseline** là cách đơn giản nhất để dự đoán, dùng làm thước đo. Một model phức tạp **chỉ có giá trị khi thắng baseline** trên cùng tập validation, cùng metric.

Ví dụ: dự báo số khách mỗi ngày của quán cà phê. Validation gồm 3 ngày thật: 120, 90, 150 khách.

| Cách dự đoán | Dự đoán | Sai số tuyệt đối | MAE |
|---|---|---|---|
| Baseline "ngày mai = hôm nay" | 100, 120, 90 | 20, 30, 60 | (20+30+60)/3 ≈ **36.7** |
| Baseline "trung bình cùng thứ 4 tuần trước" | 115, 95, 140 | 5, 5, 10 | **6.7** |
| Model phức tạp | 110, 100, 120 | 10, 10, 30 | **16.7** |

→ Model phức tạp **thua** baseline theo thứ (6.7). Chưa có lý do dùng nó. (MAE = trung bình sai số tuyệt đối.)

Baseline hay dùng:
- Regression: trung bình, trung vị, "giống kỳ trước" (seasonal naive).
- Classification: luôn đoán lớp phổ biến nhất; luật đơn giản.

## Khi model phức tạp thua baseline — điều tra theo thứ tự

1. **Pipeline/split có đúng không?** Train/validation chia sai, tiền xử lý khác nhau, feature lệch thời gian.
2. **So train và validation:** train rất tốt, validation kém → **overfitting**. Cả hai kém → underfitting hoặc feature không đủ thông tin.
3. **Phân phối có khác không?** Validation thuộc mùa khác, khu vực khác (distribution shift).
4. **Đánh giá có công bằng không?** Cùng metric, cùng dữ liệu, cùng khoảng thời gian.
5. Rồi mới **chỉnh model**: regularization, đơn giản hóa, thêm dữ liệu.

## Regularization — ý tưởng

Model nhiều tham số có thể dùng các tham số lớn để uốn theo từng điểm nhiễu. Regularization **thêm hình phạt cho sự phức tạp** vào hàm loss:

```text
loss_mới = sai_số_dự_đoán + λ × (độ_phức_tạp)
```

- **L2 (Ridge):** phạt tổng bình phương trọng số → trọng số nhỏ lại, model "mượt" hơn.
- **L1 (Lasso):** phạt tổng trị tuyệt đối → nhiều trọng số về 0 → tự chọn feature.
- Cây quyết định: giới hạn **độ sâu**, số mẫu tối thiểu mỗi lá.
- **λ** (mức phạt) là hyperparameter → chọn bằng **validation**.

λ quá lớn → underfitting; λ quá nhỏ → overfitting.

## Ví dụ đọc kết quả

| Cấu hình | Train MAE | Validation MAE | Nhận xét |
|---|---|---|---|
| Cây sâu 20 | 1.2 | 9.8 | overfitting rõ |
| Cây sâu 6 | 5.0 | 6.1 | tốt hơn |
| Cây sâu 2 | 8.7 | 8.9 | underfitting |


## Tóm tắt

1. Luôn có baseline, cùng metric, cùng validation.
2. Thua baseline → kiểm tra pipeline, rồi overfit/underfit, rồi shift.
3. Regularization = phạt độ phức tạp; λ chọn bằng validation.
4. Không chọn model chỉ vì nó phức tạp hơn.
