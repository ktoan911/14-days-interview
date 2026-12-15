## Mục tiêu hôm nay

Học **sliding window** (cửa sổ trượt) với kích thước **cố định k**: thay vì tính lại từ đầu cho từng đoạn liên tiếp, ta **cập nhật** trạng thái khi cửa sổ dịch một bước — thêm phần tử mới bên phải, bỏ phần tử cũ bên trái. Từ O(n·k) xuống O(n). Bài LeetCode Easy mổ xẻ hôm nay: **643. Maximum Average Subarray I**.

## 1. Đoạn liên tiếp (subarray) khác dãy con (subsequence)

Với `[a, b, c, d]`:

- `[b, c]` là **đoạn liên tiếp** (subarray / substring): các phần tử đứng sát nhau.
- `[a, c]` là **dãy con** (subsequence) nhưng **không** liên tiếp.

Sliding window chỉ dành cho **đoạn liên tiếp**. Trong list dài n, số cửa sổ dài k là **n − k + 1**. Ví dụ n = 5, k = 3 → 3 cửa sổ.

## 2. Vì sao tính lại từng cửa sổ là O(n·k)?

Cách ngây thơ: với mỗi vị trí bắt đầu `i`, tính `sum(nums[i:i+k])`. Mỗi lần `sum` duyệt k phần tử, có n − k + 1 cửa sổ → khoảng **(n − k + 1)·k** phép cộng. Khi k ≈ n/2, đó là khoảng n²/4 → thực chất **O(n²)**.

Điểm lãng phí: hai cửa sổ liền nhau **chung k − 1 phần tử**. Ta cộng đi cộng lại những phần tử đó.

```text
nums:   2   5   1   4   6        k = 3
       [2   5   1]               tổng 8
           [5   1   4]           bỏ 2, thêm 4 → 8 − 2 + 4 = 10
               [1   4   6]       bỏ 5, thêm 6 → 10 − 5 + 6 = 11
```

Khi dịch một bước, chỉ có **1 phần tử ra** (bên trái) và **1 phần tử vào** (bên phải). Cập nhật tổng tốn O(1).

## 3. Khuôn mẫu cửa sổ cố định

1. Tính trạng thái của cửa sổ đầu tiên `nums[0 .. k-1]`.
2. Ghi nhận kết quả cho cửa sổ đầu.
3. Với `i` từ `k` tới `n − 1`: phần tử vào là `nums[i]`, phần tử ra là `nums[i - k]`; cập nhật trạng thái rồi ghi nhận kết quả.

**Invariant (bất biến)**: ở đầu mỗi vòng lặp, biến `window` luôn bằng **tổng đúng k phần tử** `nums[i-k .. i-1]`. Sau lệnh `window += nums[i] - nums[i - k]`, nó bằng tổng `nums[i-k+1 .. i]` — đúng cửa sổ mới. Giữ được bất biến này thì kết quả chắc chắn đúng.

```python
def window_sums_slow(nums, k):
    return [sum(nums[i:i + k]) for i in range(len(nums) - k + 1)]

def window_sums(nums, k):
    window = sum(nums[:k])          # cửa sổ đầu tiên
    out = [window]
    for i in range(k, len(nums)):
        window += nums[i]           # phần tử vào
        window -= nums[i - k]       # phần tử ra
        out.append(window)
    return out

print(window_sums_slow([2, 5, 1, 4, 6], 3))   # [8, 10, 11]
print(window_sums([2, 5, 1, 4, 6], 3))        # [8, 10, 11]
print(window_sums([7, 3], 2))                 # [10]
```

Trace với `nums = [2, 5, 1, 4, 6]`, `k = 3`:

| i | vào nums[i] | ra nums[i−3] | window | cửa sổ đang chứa |
|---|---|---|---|---|
| (đầu) | — | — | 8 | [2, 5, 1] |
| 3 | 4 | 2 | 10 | [5, 1, 4] |
| 4 | 6 | 5 | 11 | [1, 4, 6] |

## 4. Khi nào nghĩ tới sliding window cố định?

- Đề nói **contiguous subarray**, **substring**, **consecutive**, **window of size k**, "k ngày liên tiếp".
- Đề hỏi max / min / trung bình / đếm thứ gì đó **trên mọi đoạn dài đúng k**.
- Trạng thái của cửa sổ cập nhật được khi thêm 1 và bớt 1 phần tử: tổng, số lượng nguyên âm, dict đếm ký tự...

Nếu đề hỏi "dãy con" (không liên tiếp) thì **không** phải sliding window.

## 5. Lỗi hay gặp của pattern

- Lấy nhầm phần tử ra: `nums[i - k + 1]` thay vì `nums[i - k]`.
- Quên ghi nhận cửa sổ đầu tiên (chỉ cập nhật `best` bên trong vòng lặp).
- Khởi tạo `best = 0` trong khi dữ liệu có thể âm → không cửa sổ nào đạt 0, kết quả sai.
- Vẫn gọi `sum(nums[i:i+k])` trong vòng lặp → quay lại O(n·k).

## Ví dụ LeetCode: 643. Maximum Average Subarray I (Easy)

[Mở đề trên LeetCode](https://leetcode.com/problems/maximum-average-subarray-i/)

### Đề bài nói gì

Cho list số nguyên `nums` (dài n) và số nguyên `k` (1 ≤ k ≤ n). Trong tất cả các đoạn **liên tiếp** dài đúng k, tìm đoạn có **trung bình cộng lớn nhất** và trả về giá trị trung bình đó (số thực). Giá trị trong `nums` có thể âm; n có thể tới 10⁵.

- `nums = [1, 12, -5, -6, 50, 3]`, `k = 4` → các đoạn dài 4 có tổng 2, 51, 42 → lớn nhất là 51 → trả `51 / 4 = 12.75`.
- `nums = [5]`, `k = 1` → `5.0`.

### Nhận diện pattern

- "đoạn **liên tiếp** dài **đúng k**" → cửa sổ kích thước cố định.
- "trung bình lớn nhất" = "tổng lớn nhất" chia k (k cố định nên chia sau cùng cũng được) → trạng thái cần giữ chỉ là **tổng cửa sổ**.
- n tới 10⁵ → O(n·k) có thể tới ~10¹⁰ phép tính, quá chậm; cần O(n).

### Cách 1: brute force

Với mỗi vị trí bắt đầu, tính lại tổng k phần tử, giữ tổng lớn nhất.

```python
def find_max_average_slow(nums, k):
    best = max(sum(nums[i:i + k]) for i in range(len(nums) - k + 1))
    return best / k

print(find_max_average_slow([1, 12, -5, -6, 50, 3], 4))   # 12.75
```

Time **O(n·k)**, space O(1) (không tính slice tạm). Đúng nhưng chậm, vì mỗi cửa sổ cộng lại k − 1 phần tử đã cộng ở cửa sổ trước.

### Cách 2: lời giải tối ưu

```python
class Solution:
    def findMaxAverage(self, nums: list[int], k: int) -> float:
        window = sum(nums[:k])            # tổng cửa sổ đầu tiên
        best = window                     # khởi tạo bằng cửa sổ đầu, không phải 0
        for i in range(k, len(nums)):
            window += nums[i] - nums[i - k]   # thêm phần tử vào, bỏ phần tử ra
            best = max(best, window)
        return best / k                   # chỉ chia một lần ở cuối

s = Solution()
print(s.findMaxAverage([1, 12, -5, -6, 50, 3], 4))   # 12.75
print(s.findMaxAverage([5], 1))                       # 5.0
print(s.findMaxAverage([-1, -3, -2], 2))              # -2.0
print(s.findMaxAverage([4, 0, 4, 3, 3], 5))           # 2.8
```

### Vì sao lời giải đúng

- **Bất biến:** sau mỗi lần cập nhật ở bước `i`, `window` bằng đúng tổng của `nums[i-k+1 .. i]`. Đúng ở cửa sổ đầu (tính trực tiếp), và mỗi bước chỉ thêm đúng phần tử mới và bỏ đúng phần tử vừa rơi khỏi cửa sổ.
- Vòng lặp đi qua **mọi** cửa sổ: cửa sổ đầu (trước vòng lặp) và n − k cửa sổ còn lại → tổng cộng n − k + 1, không sót cái nào.
- `best` là max của tất cả tổng đã thấy → là tổng lớn nhất. Vì k cố định, tổng lớn nhất ⇔ trung bình lớn nhất.

Trace với `nums = [1, 12, -5, -6, 50, 3]`, `k = 4`:

| i | vào nums[i] | ra nums[i−4] | window | best |
|---|---|---|---|---|
| (đầu) | — | — | 1 + 12 − 5 − 6 = 2 | 2 |
| 4 | 50 | 1 | 2 + 50 − 1 = 51 | 51 |
| 5 | 3 | 12 | 51 + 3 − 12 = 42 | 51 |

Kết quả `51 / 4 = 12.75`.

Edge cases: k = n → vòng lặp không chạy, trả tổng cả list chia n. k = 1 → mỗi cửa sổ là một phần tử, trả phần tử lớn nhất. Toàn số âm → `best` khởi tạo bằng cửa sổ đầu nên vẫn đúng (ví dụ `[-1, -3, -2]` cho −2.0).

### Độ phức tạp

- **Time O(n):** tính cửa sổ đầu O(k), sau đó mỗi phần tử còn lại được xử lý O(1); tổng O(k + (n − k)) = O(n).
- **Space O(1):** chỉ giữ vài biến `window`, `best`, `i`.

### Lỗi hay gặp

- `best = 0` → sai khi mọi tổng đều âm.
- Chia cho k trong mỗi vòng rồi so sánh số thực: không sai nhưng thừa; so sánh tổng nguyên rồi chia một lần là sạch hơn.
- Dùng `//` thay vì `/` → mất phần thập phân (`51 // 4 == 12`).
- `range(k, len(nums) - 1)` → bỏ sót cửa sổ cuối.

### Nói thế nào khi phỏng vấn

> The brute force recomputes the sum of every window of size k, which is O(n·k). Since two neighbouring windows share k − 1 elements, I keep a running window sum: when the window slides one step I add the new element on the right and subtract the element that falls off the left, so each update is O(1). I initialise the best sum with the first window instead of zero, because all numbers might be negative. Maximising the sum is the same as maximising the average because k is fixed, so I divide by k only once at the end. This runs in O(n) time and O(1) extra space.

Sau khi đọc, tự làm lại bài trên LeetCode mà không nhìn lời giải.

## Tóm tắt

1. Sliding window chỉ dùng cho đoạn **liên tiếp**; có n − k + 1 cửa sổ dài k.
2. Tính lại từng cửa sổ là O(n·k); cập nhật "thêm vào, bỏ ra" là O(n).
3. Phần tử vào là `nums[i]`, phần tử ra là `nums[i - k]`.
4. Bất biến: `window` luôn bằng tổng của đúng k phần tử hiện tại.
5. Khởi tạo kết quả bằng cửa sổ đầu, không phải 0.
