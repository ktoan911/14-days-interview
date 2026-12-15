## Mục tiêu hôm nay

Hiểu **set** (tập hợp), trực giác về **hashing** — lý do vì sao `x in set` trung bình chỉ tốn O(1) — và thói quen **return sớm** khi đã đủ thông tin để kết luận. Cuối bài ta mổ xẻ bài LeetCode Easy **217. Contains Duplicate**, ví dụ kinh điển nhất của mẫu "đã gặp chưa?".

## 1. Set là gì?

Set là một "túi" chứa các giá trị **không trùng nhau** và **không có thứ tự**.

```python
colors = {"red", "blue"}
colors.add("green")         # thêm
colors.add("red")           # đã có -> không thay đổi gì
print(len(colors))          # 3
print("blue" in colors)     # True
colors.discard("pink")      # xóa nếu có; .remove() sẽ báo lỗi nếu không có
print(sorted(set([3, 1, 3, 2])))   # [1, 2, 3]
empty = set()               # set rỗng; còn {} là dict rỗng!
print(isinstance({}, set))  # False
```

`set(list)` là cách nhanh nhất để bỏ phần tử trùng, nhưng **mất thứ tự** ban đầu.

## 2. Hashing: vì sao `x in set` nhanh?

- **List**: muốn biết `x` có trong list không, Python so sánh `x` với từng phần tử → tới n lần so sánh → **O(n)**.
- **Set/dict**: Python tính `hash(x)` — một con số suy ra từ giá trị `x` — rồi dùng nó để chọn **ngăn (bucket)** cần mở. Chỉ cần nhìn vào một ngăn thay vì cả list.

Hình dung: list như chồng giấy phải lật từng tờ; set như tủ có ngăn đánh số — biết tên là biết mở ngăn nào.

Một set "đồ chơi" tự viết để thấy cơ chế (set thật của Python phức tạp và tối ưu hơn nhiều, nhưng ý tưởng giống vậy):

```python
class TinySet:
    def __init__(self, size=8):
        self.buckets = [[] for _ in range(size)]

    def _bucket(self, x):
        return self.buckets[hash(x) % len(self.buckets)]   # chọn ngăn từ hash

    def add(self, x):
        b = self._bucket(x)
        if x not in b:          # chỉ dò trong MỘT ngăn nhỏ
            b.append(x)

    def contains(self, x):
        return x in self._bucket(x)

ts = TinySet()
for x in [3, 13, 21, 8]:
    ts.add(x)
print(ts.buckets[5])     # [13, 21]
print(ts.contains(21))   # True
print(ts.contains(5))    # False
```

Với số nguyên nhỏ, `hash(x) == x`, nên các số rơi vào ngăn như sau:

| x | hash(x) % 8 | ngăn |
|---|---|---|
| 3 | 3 | 3 |
| 13 | 5 | 5 |
| 21 | 5 | 5 (đụng với 13) |
| 8 | 0 | 0 |

13 và 21 rơi cùng một ngăn — gọi là **collision** (va chạm). Khi đó phải dò vài phần tử trong ngăn. Hash table thật giữ cho mỗi ngăn rất ít phần tử (tự **mở rộng** khi đầy), nên **trung bình** mỗi lần tra là O(1). Worst case (mọi thứ dồn vào một ngăn) là O(n), nhưng trong phỏng vấn ta nói "O(1) on average".

**Hashable:** phần tử của set (và key của dict) phải có hash cố định. Số, chuỗi, tuple được; list thì **không** (`{[1, 2]}` báo `TypeError`), vì list có thể bị sửa sau khi cất vào, làm hash thay đổi và "lạc ngăn". Muốn cất một cặp, dùng tuple `(1, 2)`.

## 3. So sánh list và set

| Thao tác | list | set |
|---|---|---|
| `x in ...` | O(n) | O(1) trung bình |
| thêm phần tử | `append` O(1) | `add` O(1) trung bình |
| giữ thứ tự | có | không |
| cho phép trùng | có | không |
| đọc theo vị trí `[i]` | có, O(1) | không có |

**Set hay dict?** Chỉ cần biết **có hay không** → set. Cần nhớ **thêm thông tin** cho mỗi phần tử (bao nhiêu lần, ở index nào) → dict (Day 1, Day 3).

## 4. Mẫu "đã gặp chưa" và return sớm

```python
# khung (template)
seen = set()
for item in items:
    if item in seen:
        ...                  # đã gặp trước đó -> thường return ngay
    seen.add(item)
return ...                   # chỉ sau khi duyệt hết mới kết luận "không có"
```

Ví dụ: cho list `emails` và list `blocked`, trả về **email đầu tiên** bị chặn, hoặc `None`.

```python
def first_blocked(emails, blocked):
    blocked_set = set(blocked)          # O(m), làm 1 lần
    for email in emails:                # O(n)
        if email in blocked_set:        # O(1) trung bình
            return email                # dừng sớm: đã đủ kết luận
    return None

print(first_blocked(["a@x.com", "b@x.com", "c@x.com"], ["c@x.com", "b@x.com"]))  # b@x.com
print(first_blocked(["a@x.com"], []))   # None
```

| Bước | email | có trong blocked_set? | hành động |
|---|---|---|---|
| 1 | a@x.com | không | đi tiếp |
| 2 | b@x.com | **có** | return "b@x.com" |

Nếu `blocked` vẫn là list, mỗi lần `in` tốn O(m) → tổng O(n·m). Đổi sang set: O(n + m) time, O(m) space.

**Quy tắc return sớm:**

- Kết luận "**có**" được đưa ra **ngay giữa vòng lặp**, vì một bằng chứng là đủ.
- Kết luận "**không có**" chỉ đưa ra **sau vòng lặp**, vì phải xem hết mới chắc. Lỗi kinh điển: viết `else: return None` bên trong vòng lặp → thoát ngay ở phần tử đầu tiên.

## Ví dụ LeetCode: 217. Contains Duplicate (Easy)

[Mở đề trên LeetCode](https://leetcode.com/problems/contains-duplicate/)

### Đề bài nói gì

Cho một list số nguyên `nums`. Trả về `True` nếu **có ít nhất một giá trị xuất hiện từ hai lần trở lên**, `False` nếu mọi phần tử đều khác nhau. Ràng buộc quan trọng: độ dài tới 10⁵, giá trị có thể âm và rất lớn (±10⁹), nên không thể dùng mảng đánh dấu theo giá trị.

- `nums = [1, 2, 3, 1]` → `True` (số 1 lặp lại).
- `nums = [1, 2, 3, 4]` → `False`.

### Nhận diện pattern

- "Có giá trị nào **xuất hiện hai lần**" = với mỗi phần tử, hỏi "**đã gặp giá trị này chưa?**" → câu hỏi membership → set.
- Chỉ cần có/không, không cần đếm hay vị trí → set là đủ, không cần dict.
- Chỉ cần **một** cặp trùng là đủ kết luận → return sớm.
- n tới 10⁵ → O(n²) (khoảng 5 × 10⁹ phép so sánh) là quá chậm.

### Cách 1: brute force

So sánh mọi cặp (i, j) với i < j:

```python
def contains_duplicate_slow(nums):
    for i in range(len(nums)):
        for j in range(i + 1, len(nums)):
            if nums[i] == nums[j]:
                return True
    return False

print(contains_duplicate_slow([1, 2, 3, 1]))   # True
```

Time **O(n²)**, space O(1). Một cải tiến trung gian là **sắp xếp** rồi xem hai phần tử kề nhau có bằng nhau không: O(n log n) time. Nhưng ta có thể làm tốt hơn: điều ta thật sự cần là trả lời nhanh câu "giá trị này đã xuất hiện ở phía trước chưa?" — đúng việc của set.

### Cách 2: lời giải tối ưu

```python
class Solution:
    def containsDuplicate(self, nums: list[int]) -> bool:
        seen = set()
        for x in nums:
            if x in seen:        # đã gặp x ở phía trước
                return True
            seen.add(x)
        return False             # duyệt hết, không có trùng

sol = Solution()
print(sol.containsDuplicate([1, 2, 3, 1]))                     # True
print(sol.containsDuplicate([1, 2, 3, 4]))                     # False
print(sol.containsDuplicate([1, 1, 1, 3, 3, 4, 3, 2, 4, 2]))   # True
print(sol.containsDuplicate([7]))                              # False
print(sol.containsDuplicate([-5, 10, -5]))                     # True
```

Cách viết một dòng `len(set(nums)) != len(nums)` cũng đúng và cũng O(n), nhưng luôn duyệt hết list kể cả khi phần tử trùng nằm ngay đầu; vòng lặp có return sớm thì dừng ngay.

### Vì sao lời giải đúng

**Invariant:** ở đầu mỗi vòng, `seen` chứa **đúng** các giá trị đứng trước vị trí hiện tại, và các giá trị đó đôi một khác nhau (nếu không, ta đã return từ trước).

- Nếu `x in seen` → có một phần tử phía trước bằng `x` → tồn tại cặp trùng → `True` là đúng.
- Nếu duyệt hết mà chưa return: mỗi phần tử khi được xét đều **không** bằng bất kỳ phần tử nào trước nó. Mọi cặp trùng (i < j) đều sẽ bị phát hiện tại j, nên không có cặp trùng nào → `False` là đúng.

Chạy từng bước với `nums = [1, 2, 3, 1]`:

| i | x | seen trước khi xét | x in seen? | hành động |
|---|---|---|---|---|
| 0 | 1 | {} | không | add 1 |
| 1 | 2 | {1} | không | add 2 |
| 2 | 3 | {1, 2} | không | add 3 |
| 3 | 1 | {1, 2, 3} | **có** | return True |

Trường hợp biên: list một phần tử → không bao giờ trùng → `False`. Số âm hay số lớn không ảnh hưởng gì vì set chỉ cần giá trị hashable.

### Độ phức tạp

- **Time O(n)**: mỗi phần tử một lần `in` và một lần `add`, đều O(1) trung bình.
- **Space O(n)**: worst case (không có trùng) set chứa cả n phần tử.

### Lỗi hay gặp

- Dùng list làm `seen` → mỗi `in` O(n), tổng quay về O(n²).
- `add(x)` **trước** khi kiểm tra `x in seen` → mọi phần tử đều "đã gặp chính nó" → luôn trả `True`.
- Viết `else: return False` bên trong vòng lặp → kết luận sai ngay ở phần tử đầu.
- Sắp xếp tại chỗ `nums.sort()` khi người phỏng vấn không cho sửa input — hãy hỏi trước.
- Tạo set rỗng bằng `{}` (đó là dict).

### Nói thế nào khi phỏng vấn

> "The brute force compares every pair, which is O(n²). Instead, I scan the array once and keep a hash set of the values I have already seen. For each number, if it is already in the set, I have found a duplicate and can return true immediately; otherwise I add it. If the loop finishes, no number matched an earlier one, so there are no duplicates. This is O(n) time on average and O(n) extra space for the set."

## Tóm tắt

1. Set = không trùng, không thứ tự; `in` và `add` trung bình O(1) nhờ hash.
2. Hash chọn ngăn để tra; collision khiến worst case là O(n), nhưng trung bình O(1). Phần tử phải hashable.
3. "Đã gặp chưa?" → set; "bao nhiêu lần / ở đâu?" → dict.
4. Mẫu `seen`: kiểm tra trước, rồi `add`. "Có" thì return sớm; "không" thì return sau vòng lặp.
5. Contains Duplicate: một lượt duyệt với set, O(n) time, O(n) space.
