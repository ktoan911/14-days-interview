## Mục tiêu hôm nay

Học **sliding window** (cửa sổ trượt) với kích thước cố định k: thay vì tính lại từ đầu cho từng đoạn, ta **cập nhật** khi cửa sổ dịch một bước. Từ O(n·k) xuống O(n).

## 1. Đoạn liên tiếp (subarray) khác dãy con (subsequence)

Với `[a, b, c, d]`:
- `[b, c]` là **đoạn liên tiếp** (các phần tử đứng sát nhau).
- `[a, c]` là **dãy con** nhưng **không** liên tiếp.

Sliding window chỉ dành cho **đoạn liên tiếp**. Đọc đề thấy chữ *contiguous*, *substring*, *consecutive*, *window of size k* → nghĩ tới sliding window.

Số cửa sổ dài k trong list dài n: **n − k + 1**.

## 2. Ý tưởng: cái gì thay đổi khi cửa sổ dịch?

```text
temps:   2   5   1   4   6        k = 3
        [2   5   1]               tổng 8
            [5   1   4]           bỏ 2, thêm 4 → 8 − 2 + 4 = 10
                [1   4   6]       bỏ 5, thêm 6 → 10 − 5 + 6 = 11
```

Hai cửa sổ liền nhau chung k − 1 phần tử. Chỉ có **1 phần tử rời đi** (bên trái) và **1 phần tử đi vào** (bên phải).

## 3. Khuôn mẫu cửa sổ cố định

```python
# 1) tính trạng thái của cửa sổ đầu tiên: items[0 .. k-1]
# 2) ghi nhận kết quả cho cửa sổ đầu
# 3) for i in range(k, len(items)):
#        phần tử vào  = items[i]
#        phần tử ra   = items[i - k]
#        cập nhật trạng thái, ghi nhận kết quả
```

Chỉ số quan trọng: khi phần tử mới là `items[i]` thì phần tử vừa rời là `items[i - k]`.

## 4. Ví dụ chi tiết: nhiều nguyên âm nhất trong đoạn dài k

(Giống LeetCode 1456.) Cho chuỗi `s` và số `k`, trả về **số nguyên âm lớn nhất** trong mọi đoạn con liên tiếp dài k.

**Brute force:** với mỗi vị trí bắt đầu, đếm lại k ký tự → O(n·k).

**Sliding window:** trạng thái = số nguyên âm trong cửa sổ hiện tại.

```python
def max_vowels(s, k):
    vowels = set("aeiou")
    count = sum(1 for c in s[:k] if c in vowels)   # cửa sổ đầu
    best = count
    for i in range(k, len(s)):
        if s[i] in vowels:          # ký tự đi vào
            count += 1
        if s[i - k] in vowels:      # ký tự rời đi
            count -= 1
        best = max(best, count)
    return best

print(max_vowels("abciiidef", 3))   # 3  ("iii")
print(max_vowels("rhythm", 2))      # 0
```

Chạy từng bước với `s = "abciiidef"`, `k = 3`:

| i | vào s[i] | ra s[i−3] | count | best |
|---|---|---|---|---|
| (đầu) | "abc" | — | 1 | 1 |
| 3 | i (+1) | a (−1) | 1 | 1 |
| 4 | i (+1) | b | 2 | 2 |
| 5 | i (+1) | c | 3 | 3 |
| 6 | d | i (−1) | 2 | 3 |
| 7 | e (+1) | i (−1) | 2 | 3 |
| 8 | f | i (−1) | 1 | 3 |

Mỗi ký tự vào cửa sổ đúng 1 lần và ra tối đa 1 lần → **O(n) time, O(1) space**.

## 5. Giá trị khởi tạo cho "lớn nhất / nhỏ nhất"

Hãy khởi tạo `best` bằng **kết quả của cửa sổ đầu tiên**, không phải 0. Nếu dữ liệu có thể âm (ví dụ nhiệt độ −7, −3, −5), khởi tạo `best = 0` sẽ cho kết quả sai vì không cửa sổ nào đạt 0.

Lựa chọn khác: `best = float("-inf")` (âm vô cùng) rồi cập nhật ngay ở cửa sổ đầu.

## 6. Trung bình và số thực

`sum / k` trong Python 3 cho số thực (`7 / 2 == 3.5`). So sánh số thực trong test bằng sai số nhỏ: `abs(a - b) < 1e-9`. Mẹo: so sánh **tổng** cho tới cuối, chỉ chia cho k một lần khi trả kết quả.

## Lỗi hay gặp

- Bỏ sót cửa sổ đầu hoặc cửa sổ cuối (sai biên `range`).
- Lấy nhầm phần tử rời đi (`items[i - k + 1]` thay vì `items[i - k]`).
- Khởi tạo `best = 0` khi dữ liệu có thể âm.
- Dùng `sum(items[i:i+k])` trong vòng lặp → quay lại O(n·k).

## Tóm tắt

1. Chỉ dùng cho đoạn **liên tiếp**.
2. Dịch một bước: một phần tử vào (`items[i]`), một phần tử ra (`items[i-k]`).
3. Khởi tạo bằng cửa sổ đầu tiên.
4. O(n) time, O(1) space.
5. Có n − k + 1 cửa sổ; thử k = 1 và k = n.
