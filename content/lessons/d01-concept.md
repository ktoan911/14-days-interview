## Mục tiêu hôm nay

Hiểu **Big O** để nói được một đoạn code chạy nhanh hay chậm khi input lớn dần, nắm chi phí của các thao tác hay dùng trên list, dict, set trong Python, và học kỹ thuật **đếm bằng dict** (frequency map). Cuối bài ta mổ xẻ bài LeetCode Easy **242. Valid Anagram**: so sánh lời giải sắp xếp O(n log n) với lời giải đếm O(n), và giải thích vì sao cách đếm là đúng.

## 1. Big O đo cái gì?

Big O trả lời một câu hỏi: **khi input lớn lên, số bước mà thuật toán phải làm tăng theo kiểu nào?** Ta không đo bằng giây (giây phụ thuộc máy, ngôn ngữ, lúc máy bận hay rảnh), mà đếm **số bước cơ bản** (một phép so sánh, một phép cộng, một lần đọc `nums[i]`...) theo **n** — kích thước input, ví dụ số phần tử của list hoặc độ dài chuỗi.

Khi phân tích, ta thường nói về **worst case**: input khiến code làm nhiều việc nhất. Ví dụ hàm tìm số âm đầu tiên: nếu số âm nằm ngay đầu list thì dừng sau 1 bước, nhưng nếu không có số âm nào thì phải duyệt hết n phần tử → ta nói **O(n)**.

```python
def has_negative(values):
    for v in values:      # chạy tối đa n lần
        if v < 0:         # mỗi lần: 1 phép so sánh
            return True
    return False

print(has_negative([3, 1, -2]))   # True
print(has_negative([4, 5, 6]))    # False
```

### Vì sao bỏ hằng số?

Big O mô tả **hình dạng của đường tăng**, không phải con số chính xác. Một hàm làm 2n bước và một hàm làm n bước đều có tính chất: n tăng gấp đôi thì thời gian tăng gấp đôi. Hằng số 2 phụ thuộc chi tiết cài đặt và máy, còn "kiểu tăng" thì không. Ngược lại, n² và n khác nhau về bản chất: với n = 1.000.000, không hằng số hợp lý nào cứu được n².

Quy tắc rút gọn:

- Bỏ hằng số: O(2n) → O(n); O(n/2) → O(n); O(500) → O(1).
- Giữ số hạng tăng nhanh nhất: O(n² + n) → O(n²).
- Các bước **nối tiếp** thì **cộng**; các vòng **lồng nhau** thì **nhân**.
- Hai input độc lập thì giữ hai biến: O(n + m), không gộp thành O(n).

## 2. Bảng các độ phức tạp thường gặp

| Big O | Tên gọi | Ví dụ | n = 1.000 thì khoảng |
|---|---|---|---|
| O(1) | hằng số | `nums[0]`, `d["apple"]` | 1 bước |
| O(log n) | logarit | binary search (Day 6) | 10 bước |
| O(n) | tuyến tính | một vòng `for` qua list | 1.000 bước |
| O(n log n) | n log n | `sorted(nums)` | 10.000 bước |
| O(n²) | bình phương | hai vòng `for` lồng nhau | 1.000.000 bước |
| O(2ⁿ) | hàm mũ | thử mọi tập con | không chạy nổi |

Mẹo khi đọc ràng buộc trên LeetCode: Python làm được khoảng 10⁷ bước đơn giản mỗi giây. Nếu n ≤ 10⁴ thì O(n²) thường còn chạy kịp; nếu n ≤ 10⁵ trở lên thì gần như bắt buộc O(n) hoặc O(n log n).

## 3. Time và auxiliary space

- **Time complexity**: số bước tăng theo n thế nào.
- **Auxiliary space**: bộ nhớ **thêm** mà hàm tạo ra, **không tính input**. Vài biến đơn lẻ (`count`, `i`) → O(1). Tạo list/dict/set lớn dần theo input → O(n).

```python
def doubled(values):
    result = []            # list mới, dài bằng input
    for v in values:
        result.append(v * 2)
    return result          # time O(n), auxiliary space O(n)

print(doubled([1, 2, 3]))   # [2, 4, 6]
```

Rất nhiều lần tối ưu trong phỏng vấn là **đổi bộ nhớ lấy thời gian**: tốn thêm O(n) cho một dict/set để giảm thời gian từ O(n²) xuống O(n).

## 4. Chi phí thao tác trên list, dict, set trong Python

| Thao tác | Big O | Vì sao |
|---|---|---|
| `nums[i]`, `len(nums)` | O(1) | list biết vị trí ô thứ i và lưu sẵn độ dài |
| `nums.append(x)`, `nums.pop()` | O(1) trung bình | thêm/bớt ở **cuối** |
| `nums.insert(0, x)`, `nums.pop(0)` | O(n) | phải dời mọi phần tử phía sau |
| `x in nums`, `nums.index(x)`, `nums.count(x)` | O(n) | so từng phần tử |
| `nums[a:b]` (slicing) | O(b − a) | tạo list mới |
| `sorted(nums)`, `nums.sort()` | O(n log n) | thuật toán sắp xếp |
| `d[k]`, `d[k] = v`, `k in d`, `d.get(k)` | O(1) trung bình | dict dùng hash để đi thẳng tới key |
| `s.add(x)`, `x in s` (set) | O(1) trung bình | cũng dựa trên hash (Day 2) |
| `s1 == s2` (hai chuỗi) | O(n) | so từng ký tự |

Ghi nhớ: **đọc theo vị trí** (`nums[3]`) khác hẳn **tìm theo giá trị** (`3 in nums`). Một `x in nums` nằm trong vòng lặp là một vòng lặp ẩn → O(n²).

## 5. Đếm bằng dict (frequency map)

Rất nhiều bài chỉ cần biết **mỗi giá trị xuất hiện bao nhiêu lần**. Dict `giá trị → số lần` làm việc này trong một lượt duyệt:

```python
def count_chars(s):
    counts = {}
    for ch in s:
        counts[ch] = counts.get(ch, 0) + 1   # chưa có thì coi như 0
    return counts

print(count_chars("banana"))   # {'b': 1, 'a': 3, 'n': 2}
```

Chạy từng bước với `"banana"`:

| ch | counts.get(ch, 0) | counts sau bước này |
|---|---|---|
| b | 0 | {b: 1} |
| a | 0 | {b: 1, a: 1} |
| n | 0 | {b: 1, a: 1, n: 1} |
| a | 1 | {b: 1, a: 2, n: 1} |
| n | 1 | {b: 1, a: 2, n: 2} |
| a | 2 | {b: 1, a: 3, n: 2} |

Mỗi ký tự: một lần `get` + một lần gán, đều O(1) trung bình → **O(n) time**. Dict chứa tối đa k key (k = số giá trị khác nhau) → **O(k) space**.

Hai điều hữu ích: so sánh hai dict bằng `==` **không quan tâm thứ tự key**, và thư viện chuẩn có sẵn `collections.Counter` làm đúng việc đếm này.

```python
from collections import Counter

print({"a": 1, "b": 2} == {"b": 2, "a": 1})   # True
print(Counter("banana")["a"])                 # 3
print(Counter("listen") == Counter("silent")) # True
```

## Ví dụ LeetCode: 242. Valid Anagram (Easy)

[Mở đề trên LeetCode](https://leetcode.com/problems/valid-anagram/)

### Đề bài nói gì

Cho hai chuỗi `s` và `t`. Trả về `True` nếu `t` là **anagram** của `s`, tức là `t` dùng **đúng các ký tự của `s`, mỗi ký tự đúng số lần**, chỉ khác thứ tự. Ngược lại trả về `False`. Ràng buộc quan trọng: độ dài tới 5 × 10⁴, chỉ gồm chữ cái thường a–z.

- `s = "anagram"`, `t = "nagaram"` → `True` (cả hai đều có a×3, n×1, g×1, r×1, m×1).
- `s = "rat"`, `t = "car"` → `False` (`t` có `c`, không có `t`).

### Nhận diện pattern

- "Cùng ký tự, **cùng số lần**" → câu hỏi về **tần suất** → frequency map.
- "Thứ tự không quan trọng" → hoặc đưa cả hai về cùng một thứ tự (sắp xếp), hoặc bỏ hẳn thứ tự đi bằng cách chỉ giữ **số lần đếm**.
- n tới 5 × 10⁴ → O(n²) là quá chậm, cần O(n log n) hoặc O(n).

### Cách 1: brute force

**Ngây thơ nhất:** với mỗi ký tự của `s`, tìm và xóa một ký tự giống nó trong list các ký tự của `t`. Mỗi lần tìm/xóa trong list là O(n) → tổng **O(n²)**.

**Cách đơn giản, đủ tốt:** hai chuỗi là anagram khi và chỉ khi **sắp xếp xong thì giống nhau** — sắp xếp xóa đi thông tin thứ tự, chỉ còn lại "có những ký tự nào, mỗi loại bao nhiêu".

```python
def is_anagram_sort(s, t):
    return sorted(s) == sorted(t)

print(sorted("rat"))                          # ['a', 'r', 't']
print(is_anagram_sort("anagram", "nagaram"))  # True
print(is_anagram_sort("rat", "car"))          # False
```

Time **O(n log n)** vì sắp xếp, space **O(n)** vì `sorted` tạo list mới. Đúng và gọn, nhưng ta đang làm thừa việc: sắp xếp tạo ra cả một thứ tự hoàn chỉnh, trong khi ta chỉ cần **số lần** của mỗi ký tự.

### Cách 2: lời giải tối ưu

Đếm ký tự của `s`, rồi mỗi ký tự của `t` "tiêu" đi một đơn vị. Nếu `t` cần một ký tự mà `s` đã hết (hoặc không có) → không phải anagram.

```python
class Solution:
    def isAnagram(self, s: str, t: str) -> bool:
        if len(s) != len(t):
            return False
        counts = {}
        for ch in s:
            counts[ch] = counts.get(ch, 0) + 1
        for ch in t:
            if counts.get(ch, 0) == 0:   # t cần ch nhưng s không còn
                return False
            counts[ch] -= 1
        return True

sol = Solution()
print(sol.isAnagram("anagram", "nagaram"))   # True
print(sol.isAnagram("rat", "car"))           # False
print(sol.isAnagram("aab", "abb"))           # False
print(sol.isAnagram("", ""))                 # True
print(sol.isAnagram("ab", "a"))              # False
```

### Vì sao lời giải đúng

Ý chính: `counts[ch]` luôn bằng **số ký tự `ch` của `s` chưa được ghép cặp** với ký tự nào của `t`.

- Mỗi ký tự của `t` được ghép với **một ký tự riêng** của `s` (vì ta trừ 1 mỗi lần ghép). Nếu có lúc `counts[ch]` đã là 0 mà `t` còn cần `ch`, thì `t` có nhiều `ch` hơn `s` → chắc chắn `False`.
- Nếu duyệt hết `t` mà không bị dừng: đã ghép được len(t) cặp, mỗi cặp dùng một ký tự khác nhau của `s`. Vì đã kiểm tra `len(s) == len(t)`, **mọi** ký tự của `s` đều đã được dùng → mọi count về 0 → hai chuỗi có cùng tần suất → `True`.

Chính bước kiểm tra độ dài làm cho lập luận thứ hai đúng. Bỏ nó đi thì `"ab"` và `"a"` sẽ trả `True` sai.

Chạy từng bước với `s = "rat"`, `t = "tar"`. Sau vòng đếm, `counts = {r: 1, a: 1, t: 1}`.

| ch của t | counts.get(ch, 0) | hành động | counts sau bước |
|---|---|---|---|
| t | 1 | trừ 1 | {r: 1, a: 1, t: 0} |
| a | 1 | trừ 1 | {r: 1, a: 0, t: 0} |
| r | 1 | trừ 1 | {r: 0, a: 0, t: 0} |
| (hết) | — | return True | mọi count = 0 |

Với `t = "car"`: ký tự đầu là `c`, `counts.get("c", 0) == 0` → `False` ngay. Chuỗi rỗng: hai vòng không chạy → `True` (hai chuỗi rỗng là anagram của nhau).

### Độ phức tạp

- **Time O(n)**: hai vòng lặp, mỗi vòng n bước, mỗi bước O(1) trung bình.
- **Space O(k)**: dict chứa k ký tự khác nhau. Với chữ thường a–z thì k ≤ 26 → có thể nói **O(1)**. Nếu đề mở rộng sang Unicode (follow-up của bài), dict vẫn dùng được nguyên vẹn, còn mảng 26 ô thì không.

### Lỗi hay gặp

- So sánh `set(s) == set(t)`: set bỏ mất số lần → `"aab"` và `"abb"` bị coi là anagram.
- Quên kiểm tra độ dài trong cách "tiêu" count.
- Viết `counts[ch] -= 1` khi `ch` chưa có trong dict → `KeyError`.
- Dùng `s.count(ch)` cho từng ký tự → mỗi lần O(n), tổng O(n²).

### Nói thế nào khi phỏng vấn

> "Two strings are anagrams if every character appears the same number of times in both. A simple solution is to sort both strings and compare, which is O(n log n). I can do better by counting characters of s in a hash map, then decrementing for each character of t and returning false if a count would go below zero. Because I first check that the lengths are equal, finishing the second loop means every count is exactly zero. This is O(n) time, and O(1) extra space since there are at most 26 lowercase letters."

## Tóm tắt

1. Big O mô tả số bước tăng theo n thế nào; thường nói về worst case.
2. Bỏ hằng số, giữ số hạng lớn nhất; nối tiếp thì cộng, lồng nhau thì nhân.
3. List: đọc theo index O(1), tìm theo giá trị O(n); dict/set: tra theo key O(1) trung bình.
4. Frequency map `counts[x] = counts.get(x, 0) + 1` đếm mọi thứ trong O(n).
5. Valid Anagram: sắp xếp O(n log n), đếm bằng dict O(n); kiểm tra độ dài + không count nào âm ⇒ cùng tần suất.
