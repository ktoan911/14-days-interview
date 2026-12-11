## Mục tiêu hôm nay

Hiểu **binary search** (tìm kiếm nhị phân): khi dữ liệu **đã sắp xếp**, mỗi lần so sánh loại bỏ được **một nửa** → chỉ cần khoảng log₂(n) bước. Quan trọng nhất hôm nay là **giữ biên trái/phải đúng**, vì đây là bài dễ sai off-by-one nhất.

## 1. Trực giác

Đoán số từ 1 đến 100, mỗi lần được trả lời "lớn hơn / nhỏ hơn". Cách tốt nhất: đoán 50 → còn 50 khả năng → đoán 25 hoặc 75 → ... Chỉ cần tối đa 7 lần (2⁷ = 128 ≥ 100).

| n | số lần chia đôi tối đa ≈ log₂ n |
|---|---|
| 16 | 4 |
| 1.000 | 10 |
| 1.000.000 | 20 |

## 2. Điều kiện bắt buộc

Dữ liệu phải **có thứ tự** (hoặc có tính đơn điệu: một phía "sai" hết, phía kia "đúng" hết). Nếu chưa sắp xếp: sort tốn O(n log n) — chỉ đáng khi tìm nhiều lần.

## 3. Quy ước khoảng đóng [left, right]

Chọn **một** quy ước và giữ nhất quán. Khuyên dùng khoảng đóng:

- `left = 0`, `right = len(a) - 1` — cả hai đầu đều **có thể** là đáp án.
- Lặp **khi `left <= right`** — khoảng còn ít nhất 1 phần tử.
- Sau khi xét `mid`, **loại `mid`** ra: `left = mid + 1` hoặc `right = mid - 1`.

Nếu viết `left = mid` (không +1) thì có lúc khoảng không nhỏ đi → **lặp vô hạn**.

## 4. Ví dụ chi tiết: căn bậc hai làm tròn xuống

(Giống LeetCode 69.) Cho số nguyên `x ≥ 0`, trả về số nguyên lớn nhất `r` sao cho `r * r <= x`. Ví dụ `x = 20 → 4` (vì 4² = 16 ≤ 20 < 25 = 5²).

Không có list nào cả! Ta tìm kiếm trên **khoảng đáp án** `[0, x]`: với `m` nhỏ thì `m*m <= x` (đúng), với `m` lớn thì sai — tính đơn điệu cho phép chia đôi.

```python
def floor_sqrt(x):
    left, right = 0, x
    best = 0                      # đáp án tốt nhất tìm được tới giờ
    while left <= right:
        mid = (left + right) // 2
        if mid * mid <= x:
            best = mid            # mid hợp lệ, thử số lớn hơn
            left = mid + 1
        else:
            right = mid - 1       # mid quá lớn
    return best

for x in [0, 1, 20, 25, 99]:
    print(x, floor_sqrt(x))       # 0 0 / 1 1 / 20 4 / 25 5 / 99 9
```

Chạy từng bước với `x = 20`:

| left | right | mid | mid² | ≤ 20? | best | khoảng mới |
|---|---|---|---|---|---|---|
| 0 | 20 | 10 | 100 | không | 0 | right = 9 |
| 0 | 9 | 4 | 16 | có | 4 | left = 5 |
| 5 | 9 | 7 | 49 | không | 4 | right = 6 |
| 5 | 6 | 5 | 25 | không | 4 | right = 4 |
| 5 | 4 | — | — | — | 4 | dừng (left > right) |

Mỗi vòng, khoảng `[left, right]` **nhỏ đi**, và đáp án không bao giờ bị loại nhầm. Time **O(log x)**, space **O(1)**.

## 5. Khi tìm một giá trị cụ thể trong list đã sắp xếp

Cấu trúc y hệt, chỉ khác phần so sánh: so `a[mid]` với giá trị cần tìm — bằng thì trả `mid` (index), nhỏ hơn thì bỏ nửa trái, lớn hơn thì bỏ nửa phải. Khi vòng lặp kết thúc mà chưa thấy → không có. Bài code hôm nay bạn tự viết phần này.

**Nhớ:** trả về **index** (`mid`), không phải giá trị `a[mid]`.

## 6. Bảng tự kiểm tra biên (luôn thử 5 trường hợp)

| Trường hợp | Ví dụ | Kỳ vọng |
|---|---|---|
| Rỗng | `[]` | không vào vòng lặp (right = −1) |
| Một phần tử | `[5]` tìm 5 / tìm 4 | 0 / không thấy |
| Ở đầu | phần tử nhỏ nhất | index 0 |
| Ở cuối | phần tử lớn nhất | index n−1 |
| Ngoài khoảng | nhỏ hơn hết / lớn hơn hết | không thấy |

## 7. Nói O(log n) bằng lời

> "Each comparison halves the remaining search range, so after k steps there are about n / 2^k candidates left. The search ends when that reaches 1, which takes about log₂ n steps."

## Lỗi hay gặp

- `while left < right` với khoảng đóng → bỏ sót phần tử cuối cùng.
- `left = mid` hoặc `right = mid` với khoảng đóng → lặp vô hạn.
- Trả về giá trị thay vì index.
- Áp dụng khi dữ liệu chưa sắp xếp.

## Tóm tắt

1. Cần dữ liệu có thứ tự/đơn điệu.
2. Khoảng đóng: `left=0, right=n-1, while left<=right`, loại `mid` mỗi lần.
3. `mid = (left + right) // 2`.
4. O(log n) time, O(1) space.
5. Luôn thử 5 trường hợp biên.
