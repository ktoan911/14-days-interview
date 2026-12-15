## Mục tiêu hôm nay

Hai công cụ đi cùng nhau trong rất nhiều bài: **sắp xếp** (`sorted`, `list.sort`, `key=`, tính ổn định) và **trộn (merge) hai dãy đã sắp xếp** bằng hai con trỏ. Bài LeetCode Easy mổ xẻ hôm nay: **88. Merge Sorted Array** — trộn tại chỗ bằng cách **điền từ cuối lên**.

## 1. sorted() và list.sort()

```python
nums = [5, 2, 9, 1]
print(sorted(nums))                # [1, 2, 5, 9]
print(nums)                        # [5, 2, 9, 1]
print(sorted(nums, reverse=True))  # [9, 5, 2, 1]
result = nums.sort()               # sắp xếp TẠI CHỖ
print(nums, result)                # [1, 2, 5, 9] None
print(sorted("banana"))            # ['a', 'a', 'a', 'b', 'n', 'n']
```

| | `sorted(x)` | `x.sort()` |
|---|---|---|
| Dùng cho | mọi iterable (list, str, tuple, dict...) | chỉ list |
| Kết quả | trả về **list mới** | sửa list gốc, trả về **None** |
| Bộ nhớ thêm | O(n) cho list mới | ít hơn (vẫn cần bộ nhớ phụ khi merge) |

Cả hai dùng thuật toán **Timsort**: **O(n log n)** trong trường hợp xấu nhất, và gần O(n) nếu dữ liệu gần như đã sắp xếp. Trong phỏng vấn, cứ nói "sorting costs O(n log n)".

Vì sao O(n log n) là "đắt hơn" O(n)? Với n = 10⁶, n ≈ 10⁶ phép tính còn n log₂ n ≈ 2·10⁷. Vẫn nhanh, nhưng nếu đề cho **sẵn** dữ liệu đã sắp xếp thì sắp xếp lại là lãng phí.

## 2. key= và stability

`key=` nhận một hàm: Python gọi hàm đó cho mỗi phần tử và so sánh **kết quả** thay vì phần tử.

```python
words = ["pear", "fig", "apple", "kiwi"]
print(sorted(words, key=len))      # ['fig', 'pear', 'kiwi', 'apple']
people = [("An", 31), ("Binh", 25), ("Chi", 31)]
print(sorted(people, key=lambda p: p[1]))
# [('Binh', 25), ('An', 31), ('Chi', 31)]
print(sorted(people, key=lambda p: (-p[1], p[0])))
# [('An', 31), ('Chi', 31), ('Binh', 25)]
```

- **Stable** (ổn định): phần tử có key bằng nhau **giữ thứ tự ban đầu**. Ở trên, `pear` và `kiwi` cùng dài 4 nên `pear` (đứng trước trong input) vẫn đứng trước; `An` vẫn trước `Chi`.
- Muốn sắp theo nhiều tiêu chí: trả về **tuple** từ `key` — so sánh phần tử đầu, bằng nhau thì so phần tử sau. Dấu `-` để đảo chiều một tiêu chí số.

## 3. Trộn hai dãy đã sắp xếp bằng hai con trỏ

Cho hai list **đã sắp xếp** `a` và `b`. Muốn một list sắp xếp chứa tất cả phần tử.

- Cách lười: `sorted(a + b)` → O((m + n) log(m + n)), bỏ phí thông tin "đã sắp xếp".
- Cách tốt: hai con trỏ `i`, `j` ở đầu mỗi list. Phần tử nhỏ nhất còn lại **chắc chắn** là `a[i]` hoặc `b[j]` → lấy cái nhỏ hơn, tiến con trỏ đó. Hết một list thì chép phần còn lại của list kia.

```python
def merge_lists(a, b):
    out = []
    i = j = 0
    while i < len(a) and j < len(b):
        if a[i] <= b[j]:          # <= giữ tính ổn định: bằng nhau thì lấy từ a trước
            out.append(a[i])
            i += 1
        else:
            out.append(b[j])
            j += 1
    out.extend(a[i:])             # một trong hai phần này rỗng
    out.extend(b[j:])
    return out

print(merge_lists([1, 4, 7], [2, 3, 9]))   # [1, 2, 3, 4, 7, 9]
print(merge_lists([], [5]))                # [5]
```

Trace với `a = [1, 4, 7]`, `b = [2, 3, 9]`:

| i | j | so sánh | lấy | out |
|---|---|---|---|---|
| 0 | 0 | 1 vs 2 | 1 | [1] |
| 1 | 0 | 4 vs 2 | 2 | [1, 2] |
| 1 | 1 | 4 vs 3 | 3 | [1, 2, 3] |
| 1 | 2 | 4 vs 9 | 4 | [1, 2, 3, 4] |
| 2 | 2 | 7 vs 9 | 7 | [1, 2, 3, 4, 7] |
| 3 | 2 | a hết | chép 9 | [1, 2, 3, 4, 7, 9] |

Mỗi bước đưa đúng 1 phần tử vào `out` → **O(m + n) time**. Đây cũng là bước "merge" trong merge sort.

Nhận diện pattern: đề nói **two sorted arrays / lists**, "merge", "kết hợp giữ thứ tự", "phần tử chung của hai list đã sắp xếp" → hai con trỏ chạy song song. Còn nếu dữ liệu **chưa** sắp xếp và việc sắp xếp làm bài dễ hơn (tìm trùng, ghép cặp, xếp lịch) → sort trước, trả giá O(n log n).

## Ví dụ LeetCode: 88. Merge Sorted Array (Easy)

[Mở đề trên LeetCode](https://leetcode.com/problems/merge-sorted-array/)

### Đề bài nói gì

Cho hai list đã sắp xếp tăng dần `nums1` và `nums2`, cùng hai số `m`, `n`: `nums1` có `m` phần tử thật ở đầu, theo sau là `n` số `0` để chừa chỗ; `nums2` có `n` phần tử. Hãy trộn `nums2` vào `nums1` để `nums1` (dài m + n) được sắp xếp tăng dần. Hàm **không trả về gì** — phải sửa **tại chỗ** `nums1`.

- `nums1 = [1, 2, 3, 0, 0, 0]`, `m = 3`, `nums2 = [2, 5, 6]`, `n = 3` → `nums1` thành `[1, 2, 2, 3, 5, 6]`.
- `nums1 = [0]`, `m = 0`, `nums2 = [1]`, `n = 1` → `[1]`.

### Nhận diện pattern

- "hai mảng **đã sắp xếp**" + "trộn" → hai con trỏ như mục 3.
- "sửa **tại chỗ**" + "đã có sẵn chỗ trống ở **cuối** `nums1`" → gợi ý điền từ cuối lên. Phần tử **lớn nhất** còn lại luôn là `nums1[i]` hoặc `nums2[j]` ở cuối mỗi phần → đặt nó vào ô trống cuối cùng.

### Cách 1: brute force

Chép `nums2` vào phần đuôi rồi sắp xếp lại:

```python
def merge_brute(nums1, m, nums2, n):
    nums1[m:] = nums2
    nums1.sort()

a = [1, 2, 3, 0, 0, 0]
merge_brute(a, 3, [2, 5, 6], 3)
print(a)   # [1, 2, 2, 3, 5, 6]
```

Đúng và ngắn, nhưng **O((m + n) log(m + n))** — bỏ phí việc hai mảng đã sắp xếp. Cách khác là trộn từ đầu vào một list mới (mục 3) rồi chép lại: O(m + n) time nhưng O(m + n) bộ nhớ thêm. Người phỏng vấn thường hỏi tiếp: *"làm được với O(1) bộ nhớ thêm không?"*

Vì sao không trộn từ đầu ngay trong `nums1`? Nếu `nums2[0]` nhỏ hơn `nums1[0]`, ta phải ghi nó vào `nums1[0]` — **đè mất** một giá trị chưa đọc, hoặc phải dời cả mảng (O(m) mỗi lần).

### Cách 2: lời giải tối ưu

```python
class Solution:
    def merge(self, nums1: list[int], m: int, nums2: list[int], n: int) -> None:
        i = m - 1          # phần tử thật cuối cùng của nums1
        j = n - 1          # phần tử cuối cùng của nums2
        write = m + n - 1  # ô sẽ được ghi tiếp theo (từ cuối lên)
        while j >= 0:      # còn phần tử nums2 chưa đặt
            if i >= 0 and nums1[i] > nums2[j]:
                nums1[write] = nums1[i]
                i -= 1
            else:
                nums1[write] = nums2[j]
                j -= 1
            write -= 1

s = Solution()
a = [1, 2, 3, 0, 0, 0]
s.merge(a, 3, [2, 5, 6], 3)
print(a)   # [1, 2, 2, 3, 5, 6]
b = [0]
s.merge(b, 0, [1], 1)
print(b)   # [1]
c = [4, 5, 6, 0, 0, 0]
s.merge(c, 3, [1, 2, 3], 3)
print(c)   # [1, 2, 3, 4, 5, 6]
d = [1]
s.merge(d, 1, [], 0)
print(d)   # [1]
```

### Vì sao lời giải đúng

**Vì sao điền từ cuối không bao giờ đè giá trị chưa đọc?** Tại mọi thời điểm, các ô từ `write + 1` tới cuối đã được ghi xong. Số ô chưa ghi trong đoạn `nums1[0 .. write]` là `write + 1`, và đúng bằng số phần tử chưa xử lý: `(i + 1) + (j + 1)`. Vậy `write = i + j + 1`, tức là **`write ≥ i`**, và `write > i` chừng nào `j ≥ 0`. Ta chỉ ghi vào ô `write`, luôn ở **bên phải** (hoặc chính là) ô `i` — không bao giờ đè lên `nums1[0 .. i]`, phần thật chưa đọc. Khoảng trống `n` số 0 ở cuối chính là "vùng đệm" cho phép điều này.

**Vì sao thứ tự đúng?** Mỗi bước chọn phần tử **lớn nhất** trong những phần tử còn lại (lớn hơn giữa `nums1[i]` và `nums2[j]`, vì cả hai mảng tăng dần) và đặt vào ô lớn nhất còn trống. Đây là merge của mục 3, chỉ chạy ngược chiều.

**Vì sao dừng khi `j < 0`?** Khi `nums2` hết, các phần tử còn lại `nums1[0 .. i]` đã nằm đúng chỗ (`write == i` lúc đó) và đã sắp xếp sẵn → không cần chép. Ngược lại nếu `nums1` hết trước (`i < 0`), điều kiện `i >= 0 and ...` sai nên ta chép nốt `nums2`.

Trace với `nums1 = [1, 2, 3, 0, 0, 0]`, `nums2 = [2, 5, 6]`:

| i | j | write | so sánh | ghi | nums1 sau bước |
|---|---|---|---|---|---|
| 2 | 2 | 5 | 3 vs 6 | 6 (nums2) | [1, 2, 3, 0, 0, 6] |
| 2 | 1 | 4 | 3 vs 5 | 5 (nums2) | [1, 2, 3, 0, 5, 6] |
| 2 | 0 | 3 | 3 vs 2 | 3 (nums1) | [1, 2, 3, 3, 5, 6] |
| 1 | 0 | 2 | 2 vs 2 | 2 (nums2, vì không `>`) | [1, 2, 2, 3, 5, 6] |
| 1 | −1 | 1 | dừng | — | [1, 2, 2, 3, 5, 6] |

Edge cases: `m = 0` → `i = -1`, chỉ chép `nums2`. `n = 0` → vòng lặp không chạy, `nums1` giữ nguyên.

### Độ phức tạp

- **Time O(m + n):** mỗi bước đặt đúng một phần tử vào chỗ cuối cùng của nó.
- **Space O(1):** chỉ ba con trỏ; ghi thẳng vào `nums1`.

### Lỗi hay gặp

- Trộn từ đầu trong `nums1` → đè giá trị chưa đọc.
- Quên kiểm tra `i >= 0` → `nums1[-1]` hợp lệ trong Python nên **không báo lỗi**, chỉ cho kết quả sai.
- Dùng điều kiện `while i >= 0 and j >= 0` rồi quên chép phần còn lại của `nums2`.
- `return nums1` hoặc gán `nums1 = sorted(...)` — gán lại tên biến không sửa list mà LeetCode kiểm tra.

### Nói thế nào khi phỏng vấn

> Both arrays are already sorted, so this is the merge step of merge sort. Merging from the front would overwrite values of nums1 I have not read yet, so I merge from the back: three pointers, i at the last real element of nums1, j at the end of nums2, and write at the last slot. At each step I place the larger of nums1[i] and nums2[j] at write and move that pointer left. Because write always equals i + j + 1, it never passes i, so no unread value is overwritten, and when nums2 runs out the rest of nums1 is already in place. It's O(m + n) time and O(1) extra space.

Sau khi đọc, tự làm lại bài trên LeetCode mà không nhìn lời giải.

## Tóm tắt

1. `sorted()` trả list mới; `.sort()` sửa tại chỗ và trả `None`; cả hai O(n log n) và stable.
2. `key=` sắp theo tiêu chí; trả tuple để sắp nhiều tiêu chí.
3. Hai dãy đã sắp xếp → merge bằng hai con trỏ, O(m + n), không cần sort lại.
4. Trộn tại chỗ khi chỗ trống ở cuối → điền từ cuối lên, lấy phần tử lớn hơn.
5. `write = i + j + 1` nên không bao giờ đè giá trị chưa đọc.
