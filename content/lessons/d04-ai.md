## Mục tiêu hôm nay

Biết vì sao mọi dự án ML phải bắt đầu bằng **baseline**, cách điều tra khi model "xịn" lại thua baseline, và các công cụ chống overfitting: **regularization L1/L2** (hiểu bằng trực giác, không cần công thức nặng), **early stopping**, **dropout**, giới hạn độ phức tạp của model.

## 1. Baseline — mốc so sánh bắt buộc

**Baseline** là cách đơn giản nhất để dự đoán, dùng làm thước đo. Một model phức tạp **chỉ có giá trị khi thắng baseline** trên cùng tập validation, cùng metric.

Ví dụ: dự báo số khách mỗi ngày của quán cà phê. Validation gồm 3 ngày thật: 120, 90, 150 khách. Metric là **MAE** (trung bình sai số tuyệt đối).

| Cách dự đoán | Dự đoán | Sai số tuyệt đối | MAE |
|---|---|---|---|
| Baseline "ngày mai = hôm nay" | 100, 120, 90 | 20, 30, 60 | **36.7** |
| Baseline "trung bình cùng thứ trong 4 tuần trước" | 115, 95, 140 | 5, 5, 10 | **6.7** |
| Model phức tạp | 110, 100, 120 | 10, 10, 30 | **16.7** |

```python
def mae(actual, predicted):
    return sum(abs(a - p) for a, p in zip(actual, predicted)) / len(actual)

actual = [120, 90, 150]
print(round(mae(actual, [100, 120, 90]), 1))    # 36.7
print(round(mae(actual, [115, 95, 140]), 1))    # 6.7
print(round(mae(actual, [110, 100, 120]), 1))   # 16.7
```

→ Model phức tạp **thua** baseline theo thứ trong tuần (6.7). Chưa có lý do dùng nó: nó đắt hơn, khó giải thích hơn mà còn kém hơn.

Baseline hay dùng:
- Regression: trung bình, trung vị, "giống kỳ trước" (seasonal naive).
- Classification: luôn đoán lớp phổ biến nhất; một luật đơn giản do người hiểu nghiệp vụ viết.
- Model đơn giản: linear/logistic regression, một cây nông.
- Hệ thống hiện tại (nếu đã có) — đây thường là baseline quan trọng nhất.

## 2. Khi model phức tạp thua baseline — điều tra theo thứ tự

1. **Pipeline/split có đúng không?** Train/validation chia sai, tiền xử lý khác nhau giữa train và validation, feature lệch thời gian.
2. **So train và validation:** train rất tốt, validation kém → **overfitting**. Cả hai kém → underfitting hoặc feature không đủ thông tin.
3. **Phân phối có khác không?** Validation thuộc mùa khác, khu vực khác (distribution shift).
4. **Đánh giá có công bằng không?** Cùng metric, cùng dữ liệu, cùng khoảng thời gian.
5. Rồi mới **chỉnh model**: regularization, đơn giản hóa, thêm dữ liệu, feature tốt hơn.

Thứ tự này quan trọng: chỉnh hyperparameter khi pipeline đang sai chỉ là mất thời gian.

## 3. Regularization — phạt sự phức tạp

Model nhiều tham số có thể dùng các trọng số rất lớn để uốn theo từng điểm nhiễu. Regularization **thêm hình phạt cho trọng số lớn** vào hàm loss:

```text
loss_mới = sai_số_dự_đoán + λ × (độ_lớn_của_trọng_số)
```

- **L2 (Ridge):** phạt tổng **bình phương** trọng số. Trọng số bị co nhỏ lại, nhưng hiếm khi về đúng 0 → model "mượt" hơn, ít phụ thuộc vào một feature duy nhất.
- **L1 (Lasso):** phạt tổng **trị tuyệt đối**. Nhiều trọng số bị đẩy về **đúng 0** → model tự bỏ feature không cần (feature selection).
- **λ** (mức phạt) là hyperparameter → chọn bằng **validation**. λ quá lớn → underfitting; λ quá nhỏ → gần như không có tác dụng, vẫn overfit.

Vì sao L1 ra số 0 còn L2 thì không? Trực giác: lực kéo của L2 **tỉ lệ với trọng số** (trọng số càng nhỏ, lực kéo càng yếu, nên chỉ tiến sát 0); lực kéo của L1 là **một lượng cố định** mỗi bước (nên chạm 0 thật). Mô phỏng chỉ riêng phần phạt, 12 bước:

```python
w_l2, w_l1, lr, lam = 1.0, 1.0, 0.1, 1.0
for step in range(12):
    w_l2 = w_l2 - lr * 2 * lam * w_l2      # đạo hàm của λw² là 2λw
    w_l1 = max(0.0, w_l1 - lr * lam)       # đạo hàm của λ|w| là λ (khi w > 0)
print(round(w_l2, 4), w_l1)   # 0.0687 0.0
```

Trong thực tế phần phạt cạnh tranh với phần sai số dự đoán: feature thực sự hữu ích sẽ giữ được trọng số khác 0, feature vô ích bị L1 loại bỏ.

## 4. Các cách khác để chống overfitting

| Kỹ thuật | Ý tưởng | Dùng với |
|---|---|---|
| **Early stopping** | theo dõi loss validation mỗi epoch, dừng khi nó không giảm nữa, giữ checkpoint tốt nhất | mạng neural, gradient boosting |
| **Dropout** | lúc train, tắt ngẫu nhiên một tỉ lệ neuron (ví dụ 20–50%) → mạng không dựa vào vài neuron cụ thể; lúc inference thì bật hết | mạng neural |
| **Giới hạn độ phức tạp** | độ sâu tối đa, số mẫu tối thiểu mỗi lá, ít tầng/ít neuron hơn | cây, mạng neural |
| **Thêm dữ liệu / data augmentation** | nhiều ví dụ đa dạng hơn → khó học thuộc | mọi model; ảnh (lật, xoay, cắt) |
| **Bớt feature nhiễu** | ít cơ hội học quy luật giả | mọi model |

Ví dụ đọc kết quả khi chỉnh độ sâu cây (MAE, càng nhỏ càng tốt):

| Cấu hình | Train MAE | Validation MAE | Nhận xét |
|---|---|---|---|
| Cây sâu 20 | 1.2 | 9.8 | overfitting rõ |
| Cây sâu 6 | 5.0 | 6.1 | tốt nhất trên validation → chọn |
| Cây sâu 2 | 8.7 | 8.9 | underfitting |

Lưu ý: chọn theo **validation**, không theo train. Khoảng cách train–validation nhỏ và validation tốt nhất là điều ta muốn.

## Câu phỏng vấn thường gặp

**Q1. Why do you need a baseline?**

> A baseline tells me whether a model is actually adding value. I start with something simple, like predicting the mean, the majority class, last week's value or the current production system, and compare on the same validation set and metric. If a complex model cannot clearly beat it, it is not worth the extra cost and complexity, and it often means there is a bug or a data problem.

**Q2. What is regularization? Compare L1 and L2.**

> Regularization adds a penalty on model complexity to the loss so the model prefers simpler solutions and generalizes better. L2 penalizes the sum of squared weights, which shrinks all weights smoothly but rarely to exactly zero. L1 penalizes the sum of absolute values, which pushes many weights to exactly zero, so it also performs feature selection. The strength lambda is a hyperparameter tuned on validation data.

**Q3. What is early stopping?**

> During training I evaluate on the validation set after each epoch. When the validation loss stops improving for a few epochs, which is called patience, I stop and restore the best checkpoint. It prevents the model from continuing to fit noise in the training data.

**Q4. What is dropout and why does it help?**

> Dropout randomly sets a fraction of neurons to zero during each training step, so the network cannot rely on any single neuron and has to learn redundant, more robust features. It acts like training many smaller networks that share weights. At inference time dropout is turned off and all neurons are used.

## Tóm tắt

1. Luôn có baseline, cùng metric, cùng validation; hệ thống hiện tại cũng là baseline.
2. Thua baseline → kiểm tra pipeline, rồi overfit/underfit, rồi distribution shift, cuối cùng mới chỉnh model.
3. Regularization = phạt trọng số lớn; L2 co nhỏ, L1 đưa về 0; λ chọn bằng validation.
4. Early stopping, dropout, giới hạn độ sâu, thêm dữ liệu đều giảm overfitting.
5. Không chọn model chỉ vì nó phức tạp hơn.
