## Mục tiêu hôm nay

Hai công cụ dùng trong rất nhiều bài LeetCode mức easy–medium: **sắp xếp** (`sorted`, `key=`) và **gom nhóm bằng dict** (key → list). Ghép hai thứ này lại là giải được bài kinh điển *Group Anagrams* (mức medium).

## 1. Sắp xếp trong Python

```python
nums = [5, 2, 9, 1]
print(sorted(nums))                # [1, 2, 5, 9] -> list MỚI, nums giữ nguyên
print(sorted(nums, reverse=True))  # [9, 5, 2, 1]
nums.sort()                        # sắp xếp TẠI CHỖ, trả về None
print(nums)                        # [1, 2, 5, 9]

print(sorted("banana"))            # ['a', 'a', 'a', 'b', 'n', 'n'] -> sort chuỗi ra list ký tự
print("".join(sorted("banana")))   # 'aaabnn'
```

**Sắp xếp theo tiêu chí** với `key=` (một hàm nhận phần tử, trả về giá trị dùng để so sánh):

```python
words = ["pear", "fig", "apple", "kiwi"]
print(sorted(words, key=len))                  # ['fig', 'pear', 'kiwi', 'apple']
people = [("An", 31), ("Binh", 25), ("Chi", 31)]
print(sorted(people, key=lambda p: p[1]))      # theo tuổi: Binh 25, An 31, Chi 31
print(sorted(people, key=lambda p: (-p[1], p[0])))  # tuổi giảm dần, cùng tuổi thì theo tên
```

- `sorted` **ổn định** (stable): phần tử bằng nhau giữ thứ tự ban đầu (An đứng trước Chi).
- Chi phí: **O(n log n)**. Sắp xếp một từ dài k ký tự: **O(k log k)**.

## 2. Hai từ có phải anagram của nhau?

Anagram = cùng các chữ cái, cùng số lần, khác thứ tự: `listen` ↔ `silent`.

**Cách 1 — sắp xếp rồi so sánh:**

```python
def is_anagram_sort(a, b):
    return sorted(a) == sorted(b)          # O(k log k)
```

**Cách 2 — đếm ký tự (frequency map, Day 1):**

```python
def is_anagram_count(a, b):
    if len(a) != len(b):
        return False
    counts = {}
    for ch in a:
        counts[ch] = counts.get(ch, 0) + 1
    for ch in b:
        if counts.get(ch, 0) == 0:
            return False
        counts[ch] -= 1
    return True                            # O(k)

print(is_anagram_sort("listen", "silent"), is_anagram_count("rat", "car"))   # True False
```

(Đây là LeetCode 242 *Valid Anagram*, mức easy.)

## 3. Gom nhóm bằng dict: key → list

Mẫu: với mỗi phần tử, tính **key nhóm**, rồi bỏ phần tử vào list của key đó.

**Ví dụ chi tiết:** gom các từ theo **chữ cái đầu**.

```python
def group_by_first_letter(words):
    groups = {}                            # chữ cái đầu -> list các từ
    for w in words:
        key = w[0]
        if key not in groups:
            groups[key] = []               # lần đầu gặp key: tạo list rỗng
        groups[key].append(w)
    return groups

print(group_by_first_letter(["apple", "bean", "avocado", "beet", "corn"]))
# {'a': ['apple', 'avocado'], 'b': ['bean', 'beet'], 'c': ['corn']}
```

Chạy từng bước:

| w | key | groups sau bước |
|---|---|---|
| apple | a | {a: [apple]} |
| bean | b | {a: [apple], b: [bean]} |
| avocado | a | {a: [apple, avocado], b: [bean]} |
| beet | b | {…, b: [bean, beet]} |
| corn | c | {…, c: [corn]} |

Cách viết gọn tương đương: `groups.setdefault(key, []).append(w)`.

- Dict giữ **thứ tự chèn** → các nhóm xuất hiện theo thứ tự gặp key lần đầu; `list(groups.values())` cho list các nhóm.
- Time **O(n)** (mỗi từ O(1) nếu key tính nhanh), space **O(n)**.

## 4. Key phải hashable

Key dict phải là **str, số, tuple** — **không** dùng list (Day 1, Day 3). Nếu key tự nhiên của bạn là một list (ví dụ `sorted(w)` trả về list), hãy đổi sang chuỗi bằng `"".join(...)` hoặc sang `tuple(...)`.

## 5. Ghép lại cho bài hôm nay

Bài code hôm nay: gom các từ là anagram của nhau. Câu hỏi để tự trả lời trước khi code:
1. Hai từ anagram có **chung đặc điểm gì** có thể làm key? (gợi ý: mục 2)
2. Key đó có hashable không?
3. Chi phí tính key cho mỗi từ là bao nhiêu → tổng độ phức tạp?

## Lỗi hay gặp

- `nums.sort()` rồi dùng giá trị trả về (là `None`).
- Dùng list làm key dict → `TypeError: unhashable type: 'list'`.
- Quên tạo list rỗng cho key mới → `KeyError`.
- Sắp xếp input khi đề yêu cầu giữ nguyên thứ tự.

## Tóm tắt

1. `sorted()` tạo list mới; `.sort()` sửa tại chỗ; `key=` để sắp theo tiêu chí.
2. Anagram: so `sorted(a) == sorted(b)` hoặc đếm ký tự.
3. Gom nhóm: `groups.setdefault(key, []).append(x)`.
4. Key phải hashable: chuỗi hoặc tuple.
5. Sắp xếp O(n log n); gom nhóm O(n) cộng chi phí tính key.
