## Mục tiêu hôm nay

Học kỹ thuật cuối cùng: **sửa mảng tại chỗ bằng hai con trỏ cùng chiều** — một con trỏ **đọc** (read) đi qua mọi phần tử, một con trỏ **ghi** (write) đánh dấu chỗ đặt phần tử "được giữ lại" tiếp theo. Bài LeetCode Easy mổ xẻ hôm nay: **283. Move Zeroes**. Cuối bài là **bảng nhận diện pattern** cho toàn bộ 14 ngày.

## 1. Hai kiểu two pointers

| | Hai đầu tiến vào giữa | Cùng chiều: read / write |
|---|---|---|
| Vị trí bắt đầu | `left = 0`, `right = n - 1` | cả hai ở 0 (hoặc 1) |
| Di chuyển | gặp nhau ở giữa | `read` luôn tiến; `write` chỉ tiến khi giữ một phần tử |
| Dùng cho | palindrome, đảo mảng, cặp tổng trong mảng đã sắp xếp | lọc / xóa / dồn phần tử **tại chỗ**, giữ thứ tự |
| Bất biến | phần ngoài `[left, right]` đã xử lý xong | `nums[0:write]` là kết quả đã giữ lại, đúng thứ tự |

Hôm nay là kiểu thứ hai. Hình dung: `read` là người đọc từng tờ giấy, `write` là chỗ trên bàn để đặt tờ tiếp theo cần giữ. Vì `write` không bao giờ vượt `read`, ta chỉ ghi đè lên những ô **đã đọc xong** → không mất dữ liệu.

## 2. Khuôn mẫu read / write

```python
# khung
write = 0
for read in range(len(nums)):
    if giữ_lại(nums[read]):
        nums[write] = nums[read]
        write += 1
# nums[0:write] là kết quả; phần sau write là "rác" (tùy đề xử lý tiếp)
```

Ví dụ: giữ lại các số dương, **tại chỗ**, giữ nguyên thứ tự, trả về số phần tử được giữ.

```python
def keep_positive(nums):
    write = 0
    for read in range(len(nums)):
        if nums[read] > 0:
            nums[write] = nums[read]
            write += 1
    return write

a = [3, -1, 0, 5, -2, 4]
k = keep_positive(a)
print(k)          # 3
print(a[:k])      # [3, 5, 4]
print(keep_positive([]))   # 0
```

Trace với `a = [3, -1, 0, 5, -2, 4]`:

| read | nums[read] | giữ? | ghi vào | write sau | a sau bước |
|---|---|---|---|---|---|
| 0 | 3 | có | a[0] | 1 | [3, -1, 0, 5, -2, 4] |
| 1 | -1 | không | — | 1 | không đổi |
| 2 | 0 | không | — | 1 | không đổi |
| 3 | 5 | có | a[1] | 2 | [3, 5, 0, 5, -2, 4] |
| 4 | -2 | không | — | 2 | không đổi |
| 5 | 4 | có | a[2] | 3 | [3, 5, 4, 5, -2, 4] |

Mỗi phần tử được đọc đúng một lần → **O(n) time, O(1) space**. So với cách tạo list mới (`[x for x in nums if x > 0]`) thì cùng O(n) time nhưng tốn O(n) bộ nhớ; còn `nums.remove(x)` trong vòng lặp là O(n) mỗi lần → O(n²).

## 3. Khi nào nghĩ tới read / write?

- Đề nói **in-place**, **O(1) extra space**, "do not allocate another array".
- Yêu cầu **xóa / lọc / dồn** phần tử thỏa điều kiện và **giữ thứ tự tương đối** (relative order).
- Đề trả về "số phần tử còn lại k, và k phần tử đầu của mảng phải là kết quả".
- Mảng đã sắp xếp và cần bỏ trùng: điều kiện giữ là "khác phần tử vừa ghi".

## Ví dụ LeetCode: 283. Move Zeroes (Easy)

[Mở đề trên LeetCode](https://leetcode.com/problems/move-zeroes/)

### Đề bài nói gì

Cho list số nguyên `nums` (dài tới 10⁴). Dồn tất cả số `0` về **cuối**, trong khi các số khác 0 **giữ nguyên thứ tự tương đối**. Phải sửa **tại chỗ**, không tạo bản sao của mảng; hàm không trả về gì.

- `[0, 1, 0, 3, 12]` → `[1, 3, 12, 0, 0]`.
- `[0]` → `[0]`.

### Nhận diện pattern

- "**in-place**", "không tạo bản sao" → O(1) bộ nhớ thêm.
- "giữ **thứ tự tương đối** của số khác 0" → lọc giữ thứ tự = read/write: điều kiện giữ là `nums[read] != 0`.
- Phần sau `write` không còn là "rác" như mục 2 mà phải là toàn số 0 → hoặc điền 0 sau khi lọc, hoặc dùng **swap** để số 0 tự trôi về cuối.

### Cách 1: brute force

Tạo list mới gồm các số khác 0, thêm đủ số 0, rồi chép ngược vào `nums`:

```python
def move_zeroes_copy(nums):
    non_zero = [x for x in nums if x != 0]
    nums[:] = non_zero + [0] * (len(nums) - len(non_zero))

a = [0, 1, 0, 3, 12]
move_zeroes_copy(a)
print(a)   # [1, 3, 12, 0, 0]
```

O(n) time nhưng **O(n) bộ nhớ thêm** — vi phạm tinh thần "không tạo bản sao". Một cách "brute force" khác là mỗi lần gặp 0 thì `pop` nó ra rồi `append` vào cuối: mỗi `pop(i)` dời cả đoạn phía sau → O(n²).

### Cách 2: lời giải tối ưu

```python
class Solution:
    def moveZeroes(self, nums: list[int]) -> None:
        write = 0                              # chỗ đặt số khác 0 tiếp theo
        for read in range(len(nums)):
            if nums[read] != 0:
                nums[write], nums[read] = nums[read], nums[write]   # swap
                write += 1

s = Solution()
a = [0, 1, 0, 3, 12]
s.moveZeroes(a)
print(a)   # [1, 3, 12, 0, 0]
b = [0]
s.moveZeroes(b)
print(b)   # [0]
c = [1, 2, 3]
s.moveZeroes(c)
print(c)   # [1, 2, 3]
d = [0, 0, 4, 0, 5]
s.moveZeroes(d)
print(d)   # [4, 5, 0, 0, 0]
```

Biến thể tương đương: vòng 1 chép số khác 0 về đầu (đúng như `keep_positive`), vòng 2 điền 0 vào `nums[write:]`. Cả hai đều O(n), O(1).

### Vì sao lời giải đúng

**Bất biến** ở đầu mỗi vòng (với `read` hiện tại):

- `nums[0:write]` là **mọi** số khác 0 đã gặp trong `nums[0:read]`, đúng thứ tự ban đầu;
- `nums[write:read]` toàn là số **0**.

Kiểm tra từng trường hợp:

- `nums[read] == 0`: chỉ `read` tiến → đoạn số 0 dài thêm một ô. Bất biến giữ.
- `nums[read] != 0`: swap đưa nó tới ô `write` (ngay sau các số khác 0 trước đó → giữ thứ tự), và đưa số 0 ở ô `write` (nếu có) ra ô `read` → đoạn 0 dịch sang phải một ô. Nếu `write == read` thì swap với chính nó, vô hại.
- Kết thúc (`read == n`): `nums[0:write]` là mọi số khác 0 theo thứ tự, `nums[write:n]` toàn 0 — đúng yêu cầu.

`write ≤ read` luôn đúng, nên ta chỉ ghi vào ô đã đọc → không mất số nào.

Trace với `[0, 1, 0, 3, 12]`:

| read | nums[read] | hành động | write sau | nums sau bước |
|---|---|---|---|---|
| 0 | 0 | bỏ qua | 0 | [0, 1, 0, 3, 12] |
| 1 | 1 | swap ô 0 ↔ ô 1 | 1 | [1, 0, 0, 3, 12] |
| 2 | 0 | bỏ qua | 1 | [1, 0, 0, 3, 12] |
| 3 | 3 | swap ô 1 ↔ ô 3 | 2 | [1, 3, 0, 0, 12] |
| 4 | 12 | swap ô 2 ↔ ô 4 | 3 | [1, 3, 12, 0, 0] |

Edge cases: không có số 0 → mọi bước swap với chính nó, mảng không đổi. Toàn số 0 → không swap lần nào. Mảng 1 phần tử → đúng ngay.

### Độ phức tạp

- **Time O(n):** `read` đi qua mỗi phần tử đúng một lần, mỗi bước O(1).
- **Space O(1):** chỉ hai biến chỉ số; swap trực tiếp trong `nums`.

### Lỗi hay gặp

- `nums = [...]` bên trong hàm → chỉ gán lại tên biến, list gốc không đổi (phải dùng `nums[:] = ...` hoặc sửa từng ô).
- Xóa phần tử (`remove`, `pop`) trong lúc đang duyệt bằng `for` → bỏ sót phần tử và O(n²).
- Dùng `sort(key=lambda x: x == 0)`: chạy đúng nhờ sort stable, nhưng O(n log n) và không phải điều người phỏng vấn muốn.
- Dùng hai con trỏ hai đầu (đổi 0 ở đầu với số cuối) → **phá thứ tự tương đối**.

### Nói thế nào khi phỏng vấn

> I use two pointers moving in the same direction. The read pointer scans every element, and the write pointer marks where the next non-zero value should go. Whenever read finds a non-zero, I swap it into position write and advance write. The invariant is that everything before write is the non-zero values seen so far in their original order, and everything between write and read is zero, so at the end all zeros are at the back. It's one pass, O(n) time and O(1) extra space, and it never overwrites unread data because write never passes read.

Sau khi đọc, tự làm lại bài trên LeetCode mà không nhìn lời giải.

## Bảng nhận diện pattern (Days 1–14)

Đọc đề, tìm **tín hiệu**, chọn kỹ thuật, rồi kiểm tra Big O có đạt yêu cầu không.

| Tín hiệu trong đề | Kỹ thuật | Big O điển hình | Bài Easy để luyện |
|---|---|---|---|
| n tới 10⁵ trở lên; brute force là hai vòng lồng nhau | Big O: tìm cách đưa O(n²) về O(n) hoặc O(n log n) | — | áp dụng cho mọi bài |
| "đã gặp chưa", trùng lặp, duy nhất, phần tử chung | set | O(n) time, O(n) space | 217 Contains Duplicate |
| đếm tần suất, cặp có tổng bằng target, cần trả index | hash map (dict) | O(n), O(n) | 1 Two Sum, 242 Valid Anagram |
| mảng đã sắp xếp + tìm cặp; đối xứng; đảo ngược | two pointers hai đầu | O(n), O(1) | 125 Valid Palindrome, 344 Reverse String |
| ngoặc, lồng nhau, "gần nhất chưa xử lý", undo | stack | O(n), O(n) | 20 Valid Parentheses |
| dữ liệu đã sắp xếp + tìm vị trí / giá trị; "log n" | binary search | O(log n), O(1) | 704 Binary Search, 35 Search Insert Position |
| "mua trước bán sau", tốt nhất tới thời điểm hiện tại | running min / max (một lượt) | O(n), O(1) | 121 Best Time to Buy and Sell Stock |
| đoạn **liên tiếp** dài đúng k | sliding window cố định | O(n), O(1) | 643 Maximum Average Subarray I |
| `ListNode`, head, next; đảo / xóa / tìm giữa | linked list: biến tạm, prev/curr, "lưu trước, ghi đè sau" | O(n), O(1) | 206 Reverse Linked List, 203 Remove Linked List Elements |
| `TreeNode`, root, left/right; thuộc tính của cả cây | đệ quy: base case `None` + ghép hai cây con | O(n), O(h) | 104 Maximum Depth of Binary Tree, 226 Invert Binary Tree, 100 Same Tree |
| "implement X using Y", "amortized O(1)" | ghép cấu trúc có sẵn, làm việc đắt một cách lười (queue từ hai stack) | amortized O(1) mỗi thao tác | 232 Implement Queue using Stacks |
| hai dãy **đã sắp xếp** cần trộn; sắp xếp làm bài dễ hơn | sort (`key=`) + merge bằng hai con trỏ | O(n log n) sort; O(m + n) merge | 88 Merge Sorted Array, 21 Merge Two Sorted Lists |
| "có bao nhiêu cách", min/max chi phí tới bước n, bài con lặp lại | DP: state, base case, recurrence | thường O(n), O(1)–O(n) | 70 Climbing Stairs, 746 Min Cost Climbing Stairs |
| **in-place**, xóa/lọc/dồn phần tử, giữ thứ tự tương đối | two pointers cùng chiều (read / write) | O(n), O(1) | 283 Move Zeroes, 26 Remove Duplicates from Sorted Array, 27 Remove Element |

Ba câu tự hỏi khi chưa thấy hướng:

1. Brute force là gì, Big O bao nhiêu? Vòng lặp bên trong đang **tìm** gì — set/dict có trả lời trong O(1) không?
2. Đề có cho sẵn **thứ tự** (đã sắp xếp, liên tiếp) không? Thứ tự là tín hiệu của two pointers, binary search, sliding window, merge.
3. Đáp án bài lớn có ghép được từ đáp án **bài nhỏ hơn cùng dạng** không? → đệ quy; nếu bài con lặp lại → DP.

## Tóm tắt

1. Two pointers cùng chiều: `read` đọc mọi phần tử, `write` chỉ tiến khi giữ một phần tử.
2. Bất biến: `nums[0:write]` là kết quả đã giữ, đúng thứ tự; `write ≤ read` nên không đè dữ liệu chưa đọc.
3. Move Zeroes: swap số khác 0 về ô `write` — O(n) time, O(1) space, giữ thứ tự.
4. "In-place" + "giữ thứ tự" → read/write; "hai đầu" thì phá thứ tự.
5. Dùng bảng nhận diện: tìm tín hiệu → chọn kỹ thuật → kiểm tra Big O.
