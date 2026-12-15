## Mục tiêu hôm nay

Nhìn ML như một **hệ thống sản phẩm**, không chỉ một notebook: vòng đời **dữ liệu → train → đánh giá → deploy → monitor**, hai cách **serving** (batch và online), API có **kiểm tra input** và **latency**, **versioning** model và dữ liệu, **reproducibility**, **monitoring** (data drift, concept drift, hiệu năng giảm, cảnh báo), khi nào **retrain**, và cách ra mắt an toàn (**A/B testing**, **shadow deployment**). Cuối bài là checklist trả lời câu "Bạn sẽ deploy model này thế nào?".

## 1. Vòng đời ML

```text
dữ liệu → feature → train → đánh giá offline → deploy → monitor
   ↑                                                     │
   └──────────── retrain khi drift / hiệu năng giảm ─────┘
```

Model trong production **xuống cấp theo thời gian** vì thế giới thay đổi, nên đây là một **vòng lặp**, không phải đường thẳng. Phần lớn công sức thực tế nằm ở dữ liệu, pipeline và vận hành, không chỉ ở thuật toán.

## 2. Model serving: batch vs online

| | Batch (offline) | Online (real-time) |
|---|---|---|
| Cách chạy | chạy định kỳ (mỗi đêm) cho nhiều bản ghi, lưu kết quả vào bảng | gọi qua API mỗi khi có request |
| Ví dụ | điểm rủi ro rời bỏ cho mọi khách hàng mỗi sáng | chấm gian lận khi khách bấm thanh toán |
| Latency | không quan trọng (phút–giờ) | quan trọng (thường < 100–300 ms) |
| Độ phức tạp | thấp: job + bảng kết quả | cao hơn: service, autoscaling, timeout |
| Feature | tính từ dữ liệu đầy đủ | phải có sẵn **ngay lúc request** |

Câu hỏi chọn: *kết quả có cần ngay khi request đến không?* Nếu không, batch đơn giản và rẻ hơn nhiều.

**API online** cần:
- **Kiểm tra input** (validation): đúng kiểu, đủ trường, trong khoảng hợp lệ; trả lỗi rõ ràng (HTTP 400/422) thay vì để model trả dự đoán rác.
- **Cùng một code tiền xử lý** cho train và serving — nếu không sẽ bị **training-serving skew** (feature lúc serve khác lúc train).
- Timeout và **fallback** (luật đơn giản hoặc giá trị mặc định) khi model lỗi hoặc chậm.
- Log input, output, phiên bản model, latency của mỗi request.

```python
def validate(payload):
    errors = []
    area = payload.get("area_m2")
    if not isinstance(area, (int, float)) or isinstance(area, bool):
        errors.append("area_m2 must be a number")
    elif not 5 <= area <= 1000:
        errors.append("area_m2 out of range")
    rooms = payload.get("bedrooms")
    if not isinstance(rooms, int) or isinstance(rooms, bool):
        errors.append("bedrooms must be an integer")
    elif not 0 <= rooms <= 20:
        errors.append("bedrooms out of range")
    return errors

print(validate({"area_m2": 50, "bedrooms": 2}))       # []
print(validate({"area_m2": -5, "bedrooms": "two"}))   # ['area_m2 out of range', 'bedrooms must be an integer']
print(validate({}))                                   # ['area_m2 must be a number', 'bedrooms must be an integer']
```

**Latency** đo bằng **percentile**, không phải trung bình: p95 = 95% request nhanh hơn mức này. Vài request rất chậm làm trung bình sai lệch và chính chúng làm người dùng khó chịu.

```python
import math

def percentile(values, p):
    ordered = sorted(values)
    rank = max(1, math.ceil(p / 100 * len(ordered)))
    return ordered[rank - 1]

latencies_ms = [42, 38, 51, 45, 40, 39, 47, 300, 44, 41, 43, 46, 39, 48, 52, 40, 45, 41, 120, 44]
print(percentile(latencies_ms, 50), percentile(latencies_ms, 95), percentile(latencies_ms, 99))   # 44 120 300
print(sum(latencies_ms) / len(latencies_ms))   # 60.25
```

Giảm latency: model nhỏ hơn hoặc nén (quantization, distillation), cache kết quả, tính sẵn feature, batch nhiều request trên GPU.

## 3. Versioning và reproducibility

Mỗi model trong production phải trả lời được: **"model này được tạo ra từ đâu?"**

| Cần version | Cách làm phổ biến |
|---|---|
| Code | git commit |
| Dữ liệu | snapshot / hash của tập train (DVC, bảng có ngày chốt) |
| Config + hyperparameter | file config lưu cùng lần train |
| Model | **model registry** (MLflow…): artifact + metric + trạng thái staging/production |
| Môi trường | phiên bản thư viện cố định, Docker image |

**Reproducibility** = chạy lại cùng code + dữ liệu + config + seed thì ra model (gần như) giống hệt. Cần để debug, để audit, và để **rollback** nhanh về phiên bản trước khi bản mới có vấn đề.

## 4. Monitoring: drift và hiệu năng

| Hiện tượng | Nghĩa là | Ví dụ |
|---|---|---|
| **Data drift** | phân phối **input** thay đổi | app mở rộng sang khách trẻ hơn; cảm biến đổi đơn vị |
| **Concept drift** | quan hệ **input → nhãn** thay đổi | kẻ gian đổi chiêu lừa đảo; sau dịch, hành vi mua sắm đổi |
| **Performance decay** | metric thật giảm dần | precision cảnh báo gian lận tụt từ 0.8 xuống 0.6 |

Vấn đề thực tế: **nhãn thật thường đến muộn** (biết khách có rời bỏ không sau 30 ngày), nên trong lúc chờ, ta theo dõi **proxy**: phân phối feature, phân phối điểm dự đoán, tỉ lệ dự đoán dương, phản hồi người dùng.

Một chỉ số drift phổ biến là **PSI** (Population Stability Index), so tỉ lệ dữ liệu trong từng khoảng (bin) giữa lúc train và hiện tại. Quy ước thường dùng: < 0.1 ổn định, 0.1–0.25 cần chú ý, > 0.25 drift đáng kể.

```python
def psi(expected, actual):
    return sum((a - e) * math.log(a / e) for e, a in zip(expected, actual))

train_bins = [0.25, 0.25, 0.25, 0.25]
print(round(psi(train_bins, [0.24, 0.26, 0.25, 0.25]), 4))   # 0.0008
print(round(psi(train_bins, [0.1, 0.2, 0.3, 0.4]), 3))       # 0.228
```

Ngoài chất lượng model, vẫn theo dõi **sức khỏe dịch vụ**: tỉ lệ lỗi, latency p95/p99, throughput, chi phí. **Alerting**: đặt ngưỡng cho các chỉ số trên (PSI > 0.25, precision tuần < 0.7, p95 > 300 ms) và gửi cảnh báo tới người phụ trách — kèm hướng xử lý (runbook), không chỉ một con số.

## 5. Retraining và ra mắt an toàn

**Khi nào retrain?**
- **Theo lịch** (mỗi tuần/tháng) — đơn giản, hợp khi dữ liệu thay đổi đều.
- **Theo sự kiện**: drift vượt ngưỡng, metric thật giảm, có lượng lớn nhãn mới, thay đổi lớn về sản phẩm.
- Model retrain vẫn phải **qua cùng bộ đánh giá** và thắng model đang chạy trước khi thay thế.

**Ra mắt model mới:**

| Cách | Làm gì | Rủi ro người dùng |
|---|---|---|
| **Shadow deployment** | model mới nhận cùng traffic thật, dự đoán được log nhưng **không dùng** | không có |
| **Canary** | chuyển 1–5% traffic sang model mới, theo dõi, tăng dần | nhỏ, giới hạn |
| **A/B testing** | chia ngẫu nhiên người dùng thành hai nhóm, so **metric kinh doanh** (doanh thu, tỉ lệ chuyển đổi) có kiểm định thống kê | có kiểm soát |
| **Rollback** | quay về phiên bản cũ trong registry khi có vấn đề | — |

Shadow kiểm tra **kỹ thuật** (lỗi, latency, phân phối dự đoán) trên traffic thật; A/B kiểm tra **giá trị kinh doanh** — metric offline tốt hơn chưa chắc làm người dùng hài lòng hơn.

## 6. Checklist: "Bạn sẽ deploy model này thế nào?"

1. **Làm rõ yêu cầu:** batch hay online? latency mục tiêu? lượng request? chi phí của lỗi?
2. **Đóng gói:** model + tiền xử lý dùng chung với lúc train, trong container; đăng ký phiên bản trong model registry.
3. **Serving:** job batch, hoặc API có validation, timeout, fallback, log mọi request.
4. **Ra mắt an toàn:** shadow → canary → A/B test; có kế hoạch rollback.
5. **Monitoring:** sức khỏe dịch vụ, data drift, phân phối dự đoán, metric thật khi có nhãn; alert có ngưỡng.
6. **Vòng lặp:** thu nhãn mới, retrain theo lịch hoặc theo trigger, đánh giá lại trước khi thay thế.

## Câu phỏng vấn thường gặp

**Q1. How would you deploy this model?**

> First I would clarify whether predictions are needed in real time or can be computed in batch, plus the latency and traffic requirements. Then I would package the model with the exact same preprocessing used in training, register the version, and serve it either as a scheduled batch job or as an API with input validation, timeouts and a fallback. I would roll it out gradually with shadow mode and a canary or A/B test, and monitor service health, data drift and real performance, with a clear rollback plan.

**Q2. What is the difference between data drift and concept drift?**

> Data drift is a change in the distribution of the inputs, for example a new customer segment, while the relationship between inputs and labels may stay the same. Concept drift is a change in that relationship itself, for example fraudsters changing tactics, so the same inputs now mean a different label. Data drift can be detected without labels, but concept drift usually shows up only when real labels arrive and performance drops.

**Q3. How do you monitor a model when labels arrive late?**

> I monitor proxies in the meantime: input feature distributions with metrics like PSI, the distribution of predicted scores, the rate of positive predictions and user feedback. When labels arrive, I compute the real metrics and compare them with the offline evaluation. Alerts on these signals trigger an investigation or retraining.

**Q4. What is shadow deployment and how is it different from A/B testing?**

> In shadow deployment the new model receives a copy of real production traffic and its predictions are logged but not used, so I can check errors, latency and prediction differences with zero user risk. In an A/B test, a random share of users actually gets the new model's predictions, so I can measure the impact on business metrics with statistical significance. Shadow usually comes first, then a canary or A/B test.

**Q5. Why are versioning and reproducibility important?**

> If a model misbehaves in production I need to know exactly which code, data, configuration and dependencies produced it, so I can debug, audit or retrain it. Versioning all of these, ideally in a model registry, also makes rollback to the previous version fast and safe.

## Tóm tắt

1. ML trong production là vòng lặp: dữ liệu → train → đánh giá → deploy → monitor → retrain.
2. Batch khi không cần kết quả ngay; online cần API có validation, fallback, latency đo bằng p95/p99.
3. Version code, dữ liệu, config, model, môi trường → reproducibility và rollback.
4. Data drift = input đổi; concept drift = quan hệ input–nhãn đổi; nhãn đến muộn thì theo dõi proxy.
5. Ra mắt an toàn: shadow → canary → A/B test; retrain theo lịch hoặc trigger, luôn đánh giá lại.
