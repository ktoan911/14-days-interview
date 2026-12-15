## Mục tiêu hôm nay

Hiểu **binary search** (tìm kiếm nhị phân): khi dữ liệu **đã sắp xếp** (hoặc có tính **đơn điệu**), mỗi lần so sánh loại bỏ được **một nửa** số ứng viên → chỉ cần khoảng log₂ n bước. Trọng tâm hôm nay là viết đúng `lo`, `hi`, `mid` và điều kiện vòng lặp, vì đây là chỗ dễ sai off-by-one và lặp vô hạn nhất. Cuối bài ta mổ xẻ bài LeetCode Easy **704. Binary Search**.

## 1. Trực giác

Trò chơi đoán số từ 1 đến 100, mỗi lần đoán được trả lời "lớn hơn" hoặc "nhỏ hơn". Cách tốt nhất: đoán 50 → còn 50 khả năng → đoán 25 hoặc 75 → ... Chỉ cần tối đa 7 lần, vì 2⁷ = 128 ≥ 100.

| n | số lần chia đôi tối đa ≈ log₂ n |
|---|---|
| 16 | 4 |
| 1.000 | 10 |
| 1.000.000 | 20 |
| 1.000.000.000 | 30 |

Tìm tuần tự (linear search) trên 1 tỷ phần tử cần tới 1 tỷ bước; binary search cần khoảng 30.

**Vì sao là O(log n)?** Sau mỗi bước, số ứng viên còn lại giảm một nửa: n → n/2 → n/4 → … → n/2ᵏ. Quá trình dừng khi còn khoảng 1 ứng viên, tức 2ᵏ ≈ n, nghĩa là k ≈ log₂ n.

## 2. Điều kiện bắt buộc: có thứ tự hoặc đơn điệu

Binary search chỉ đúng khi nhìn một phần tử ở giữa là **biết chắc** đáp án nằm ở nửa nào.

- List **đã sắp xếp**: nếu `nums[mid] < target` thì mọi phần tử bên trái `mid` còn nhỏ hơn nữa → bỏ cả nửa trái.
- Tổng quát hơn, **tính đơn điệu**: một điều kiện `ok(x)` sai với mọi x nhỏ và đúng với mọi x lớn (hoặc ngược lại), ví dụ `F F F F T T T`. Ta đi tìm "ranh giới" giữa F và T.

Nếu dữ liệu chưa sắp xếp: sắp xếp tốn O(n log n) — chỉ đáng khi phải tìm nhiều lần. Tìm một lần thì duyệt tuần tự O(n) còn rẻ hơn.

## 3. lo, hi, mid với khoảng đóng [lo, hi]

Chọn **một** quy ước và giữ nhất quán từ đầu tới cuối. Khuyên dùng **khoảng đóng**: mọi index trong `[lo, hi]` (kể cả hai đầu) đều **vẫn có thể** là đáp án.

```python
# khung (template)
lo, hi = 0, len(nums) - 1          # cả hai đầu đều là ứng viên
while lo <= hi:                    # khoảng còn ít nhất 1 phần tử
    mid = (lo + hi) // 2
    if nums[mid] == target:
        return mid
    elif nums[mid] < target:
        lo = mid + 1               # mid đã xét xong -> loại luôn mid
    else:
        hi = mid - 1
return -1                          # khoảng rỗng: không có
```

Ba quy tắc ăn khớp với nhau:

| Quy tắc | Vì sao |
|---|---|
| `hi = len(nums) - 1`, không phải `len(nums)` | khoảng đóng: `hi` phải là một index hợp lệ |
| `while lo <= hi` | khi `lo == hi` khoảng vẫn còn 1 phần tử cần xét; dùng `<` sẽ bỏ sót nó |
| `lo = mid + 1` / `hi = mid - 1` | `mid` đã xét xong; giữ lại `mid` có thể khiến khoảng không nhỏ đi → **lặp vô hạn** |

**Tại sao `lo = mid` gây lặp vô hạn?** Khi `lo = 3, hi = 4` thì `mid = 3`. Nếu nhánh đó gán `lo = mid = 3`, khoảng vẫn là `[3, 4]` — vòng sau y hệt vòng trước, mãi mãi.

**`mid = (lo + hi) // 2`** luôn nằm trong `[lo, hi]` và làm tròn xuống. Trong Java/C++ người ta viết `lo + (hi - lo) / 2` để tránh tràn số nguyên; Python không bị tràn số, nhưng biết điều này sẽ có ích khi phỏng vấn.

## 4. Ví dụ chi tiết: tìm trên khoảng đáp án — căn bậc hai làm tròn xuống

Cho số nguyên `x ≥ 0`, trả về số nguyên lớn nhất `r` sao cho `r * r <= x`. Ví dụ `x = 20 → 4` (vì 4² = 16 ≤ 20 < 25 = 5²).

Không có list nào cả! Ta tìm trên **khoảng đáp án** `[0, x]`: điều kiện `m * m <= x` đúng với m nhỏ và sai với m lớn (`T T T T F F F`) — đơn điệu, nên chia đôi được.

```python
def floor_sqrt(x):
    lo, hi = 0, x
    best = 0                      # đáp án tốt nhất tìm được tới giờ
    while lo <= hi:
        mid = (lo + hi) // 2
        if mid * mid <= x:
            best = mid            # mid hợp lệ, thử số lớn hơn
            lo = mid + 1
        else:
            hi = mid - 1          # mid quá lớn
    return best

print(floor_sqrt(20))   # 4
print(floor_sqrt(25))   # 5
print(floor_sqrt(0))    # 0
print(floor_sqrt(1))    # 1
```

Chạy từng bước với `x = 20`:

| lo | hi | mid | mid² | ≤ 20? | best | khoảng mới |
|---|---|---|---|---|---|---|
| 0 | 20 | 10 | 100 | không | 0 | hi = 9 |
| 0 | 9 | 4 | 16 | có | 4 | lo = 5 |
| 5 | 9 | 7 | 49 | không | 4 | hi = 6 |
| 5 | 6 | 5 | 25 | không | 4 | hi = 4 |
| 5 | 4 | — | — | — | 4 | dừng (lo > hi) |

Mỗi vòng khoảng `[lo, hi]` nhỏ đi ít nhất 1, và không bao giờ loại nhầm đáp án. Time **O(log x)**, space **O(1)**.

Thư viện chuẩn có module `bisect` làm sẵn binary search trên list đã sắp xếp:

```python
from bisect import bisect_left

a = [1, 3, 5, 7]
print(bisect_left(a, 5))   # 2
print(bisect_left(a, 4))   # 2
print(bisect_left(a, 9))   # 4
```

`bisect_left` trả về vị trí **đầu tiên** có thể chèn giá trị mà list vẫn sắp xếp. Trong phỏng vấn thường được yêu cầu tự viết, nhưng biết `bisect` là điểm cộng.

## Ví dụ LeetCode: 704. Binary Search (Easy)

[Mở đề trên LeetCode](https://leetcode.com/problems/binary-search/)

### Đề bài nói gì

Cho list số nguyên `nums` **đã sắp xếp tăng dần**, các phần tử **khác nhau**, và một số `target`. Trả về **index** của `target` nếu có, ngược lại trả `-1`. Đề **yêu cầu** thuật toán O(log n). Độ dài tới 10⁴.

- `nums = [-1, 0, 3, 5, 9, 12]`, `target = 9` → `4`.
- `nums = [-1, 0, 3, 5, 9, 12]`, `target = 2` → `-1`.

### Nhận diện pattern

- "**Đã sắp xếp**" + "tìm vị trí" → binary search gần như chắc chắn.
- Đề ghi rõ "**O(log n)**" → chỉ có chia đôi mới đạt được.
- Phần tử khác nhau → nếu tìm thấy thì index là duy nhất, không phải lo tìm vị trí đầu/cuối.

### Cách 1: brute force

```python
def search_linear(nums, target):
    for i, x in enumerate(nums):
        if x == target:
            return i
    return -1

print(search_linear([-1, 0, 3, 5, 9, 12], 9))   # 4
```

Time **O(n)**. Đúng, nhưng **không dùng** thông tin "đã sắp xếp": khi thấy `nums[i] < target`, ta chỉ loại được một phần tử, trong khi thứ tự cho phép loại cả một nửa. Và đề yêu cầu O(log n), nên cách này không đạt.

### Cách 2: lời giải tối ưu

```python
class Solution:
    def search(self, nums: list[int], target: int) -> int:
        lo, hi = 0, len(nums) - 1
        while lo <= hi:
            mid = (lo + hi) // 2
            if nums[mid] == target:
                return mid
            if nums[mid] < target:
                lo = mid + 1        # target chỉ có thể ở bên phải mid
            else:
                hi = mid - 1        # target chỉ có thể ở bên trái mid
        return -1

sol = Solution()
print(sol.search([-1, 0, 3, 5, 9, 12], 9))   # 4
print(sol.search([-1, 0, 3, 5, 9, 12], 2))   # -1
print(sol.search([5], 5))                    # 0
print(sol.search([5], 4))                    # -1
print(sol.search([], 1))                     # -1
print(sol.search([1, 3, 5, 7], 1))           # 0
print(sol.search([1, 3, 5, 7], 7))           # 3
```

### Vì sao lời giải đúng

**Invariant:** nếu `target` có trong `nums`, thì index của nó luôn nằm trong `[lo, hi]`.

- Ban đầu `[lo, hi] = [0, n − 1]` là cả list → đúng.
- Nếu `nums[mid] < target`: list tăng dần nên mọi index ≤ mid đều có giá trị < target → bỏ chúng an toàn bằng `lo = mid + 1`. Trường hợp `nums[mid] > target` đối xứng.
- Mỗi vòng khoảng nhỏ đi ít nhất 1 (vì luôn loại `mid`) → vòng lặp chắc chắn dừng.
- Khi `lo > hi`, khoảng rỗng; theo invariant, nếu target có trong list thì nó phải nằm trong khoảng rỗng — vô lý → không có → trả `-1`.

Chạy từng bước với `nums = [-1, 0, 3, 5, 9, 12]`, `target = 2` (trường hợp không tìm thấy, khó hơn):

| lo | hi | mid | nums[mid] | so với 2 | cập nhật |
|---|---|---|---|---|---|
| 0 | 5 | 2 | 3 | lớn hơn | hi = 1 |
| 0 | 1 | 0 | −1 | nhỏ hơn | lo = 1 |
| 1 | 1 | 1 | 0 | nhỏ hơn | lo = 2 |
| 2 | 1 | — | — | lo > hi | return −1 |

Chú ý dòng thứ ba: `lo == hi == 1` vẫn phải xét — đó là lý do dùng `lo <= hi`. Với `target = 9`: vòng đầu `mid = 2` (3 < 9) → `lo = 3`; vòng hai `mid = 4`, `nums[4] = 9` → trả `4`.

Trường hợp biên: list rỗng → `hi = -1`, không vào vòng lặp → `-1`. Một phần tử → `lo = hi = 0`, xét đúng một lần. Target ở đầu hoặc cuối → khoảng co dần về đúng vị trí đó.

### Độ phức tạp

- **Time O(log n)**: mỗi vòng loại ít nhất một nửa khoảng.
- **Space O(1)**: chỉ có ba biến `lo`, `hi`, `mid`.

### Lỗi hay gặp

- `while lo < hi` với khoảng đóng → bỏ sót phần tử cuối cùng (`[5]` tìm 5 trả `-1`).
- `lo = mid` hoặc `hi = mid` với khoảng đóng → lặp vô hạn khi khoảng còn 2 phần tử.
- `hi = len(nums)` → `nums[mid]` có thể `IndexError`.
- Trả về giá trị `nums[mid]` thay vì index `mid`.
- Áp dụng lên list chưa sắp xếp → kết quả sai mà không báo lỗi.

### Nói thế nào khi phỏng vấn

> "Since the array is sorted, comparing the target with the middle element tells me which half can still contain it, so I can discard the other half. I keep a closed range lo to hi with the invariant that if the target exists, its index is inside this range. While lo is at most hi, I check mid; if it is smaller than the target I move lo to mid plus one, otherwise I move hi to mid minus one. Every step removes at least half of the candidates, so the time is O(log n), and the space is O(1)."

## Tóm tắt

1. Điều kiện bắt buộc: dữ liệu có thứ tự hoặc điều kiện đơn điệu (`F F F T T T`).
2. Khoảng đóng: `lo = 0`, `hi = n - 1`, `while lo <= hi`, luôn loại `mid` (`mid ± 1`).
3. Invariant: nếu đáp án tồn tại thì nó nằm trong `[lo, hi]`.
4. Mỗi bước chia đôi → O(log n) time, O(1) space.
5. Luôn thử: rỗng, 1 phần tử, đáp án ở đầu, ở cuối, và không có.
