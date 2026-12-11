## Mục tiêu hôm nay

Dùng **dict (hash map)** để tra cứu nhanh "giá trị tôi cần đã xuất hiện chưa, và ở đâu?". Đây là ý tưởng của bài nổi tiếng nhất LeetCode: **Two Sum**. Hôm nay học ý tưởng qua một bài khác, rồi tự áp dụng vào bài code.

## 1. Ôn dict: key → value

```python
where = {}                     # value -> index
for i, city in enumerate(["Hue", "Hanoi", "Da Nang"]):
    where[city] = i
print(where)                   # {'Hue': 0, 'Hanoi': 1, 'Da Nang': 2}
print(where["Hanoi"])          # 1   -> tra "Hanoi ở đâu?" trong O(1)
print("Hue" in where)          # True
```

Ghi nhớ: gán vào key đã có sẽ **ghi đè** value cũ.

```python
d = {}
d["an"] = 0
d["an"] = 2
print(d)   # {'an': 2}
```

## 2. Từ brute force đến hash map

**Brute force** (vét cạn) = thử mọi khả năng. Đúng nhưng thường chậm. Trong phỏng vấn, nói brute force trước rồi cải tiến là cách trình bày tốt.

Bài ví dụ: **Đếm số cặp (i, j) với i < j sao cho `nums[i] + nums[j] == target`.**

### Cách 1 — hai vòng lặp: O(n²)

```python
def count_pairs_slow(nums, target):
    count = 0
    for i in range(len(nums)):
        for j in range(i + 1, len(nums)):    # j > i: không dùng lại chính i
            if nums[i] + nums[j] == target:
                count += 1
    return count
```

### Cách 2 — "phần bù" (complement) + dict: O(n)

Ý tưởng: khi đứng ở số `x`, số còn thiếu là `target - x`. Nếu ta **nhớ những số đã đi qua** thì chỉ cần hỏi: "đã gặp `target - x` chưa, gặp mấy lần?"

```python
def count_pairs_fast(nums, target):
    seen_count = {}                    # giá trị đã gặp -> số lần gặp
    pairs = 0
    for x in nums:
        need = target - x
        pairs += seen_count.get(need, 0)        # 1) hỏi TRƯỚC
        seen_count[x] = seen_count.get(x, 0) + 1  # 2) rồi mới ghi x vào
    return pairs

print(count_pairs_fast([1, 5, 3, 3, 7], 6))   # 2
```

Chạy từng bước với `nums = [1, 5, 3, 3, 7]`, `target = 6`:

| x | need = 6 − x | seen_count trước khi xét | cộng thêm | pairs | seen_count sau |
|---|---|---|---|---|---|
| 1 | 5 | {} | 0 | 0 | {1:1} |
| 5 | 1 | {1:1} | 1 | 1 | {1:1, 5:1} |
| 3 | 3 | {1:1, 5:1} | 0 | 1 | {…, 3:1} |
| 3 | 3 | {…, 3:1} | 1 | 2 | {…, 3:2} |
| 7 | −1 | … | 0 | 2 | … |

Kiểm tra lại bằng tay: các cặp có tổng 6 là (1, 5) và (3, 3) → **2** cặp, khớp với bảng. Luôn **dry run** như vậy trước khi tin vào code.

### Vì sao phải "hỏi trước, ghi sau"?

Nếu ghi `x` vào dict **trước** rồi mới hỏi, thì với `x = 3`, `need = 3` sẽ tìm thấy **chính nó** → đếm sai cặp (i, i). Thứ tự *hỏi → ghi* đảm bảo dict chỉ chứa các phần tử **đứng trước**.

## 3. Khi đề cần **index** thay vì số lượng

Thay `value -> số lần` bằng `value -> index`:

```python
index_of = {}          # giá trị -> index đã gặp
# khi gặp need trong index_of: cặp là (index_of[need], i hiện tại)
```

Đây là phần bạn sẽ tự ráp trong bài code hôm nay. Tự hỏi: *nếu hai số bằng nhau (ví dụ [5, 5], target 10) thì thứ tự hỏi/ghi có còn quan trọng không?*

## 4. Time–space trade-off

| Cách | Time | Auxiliary space |
|---|---|---|
| Hai vòng lặp | O(n²) | O(1) |
| Dict | O(n) | O(n) |

Đổi thêm bộ nhớ để lấy tốc độ — câu này nên nói thành lời trong phỏng vấn.

## 5. Hợp đồng của hàm

Trước khi code, nói rõ: trả về **index** hay **giá trị**? Có chắc chắn tồn tại đáp án không? Được dùng một phần tử hai lần không? Input có được sửa không? Bài Two Sum: trả về **2 index khác nhau**, đúng **một** cặp hợp lệ, không sửa input.

## Lỗi hay gặp

- Ghi vào dict trước khi hỏi → ghép một phần tử với chính nó.
- Trả về giá trị thay vì index.
- `sort()` input để làm two pointers → mất index gốc.
- Dùng `list.index(x)` bên trong vòng lặp → mỗi lần O(n), tổng O(n²).

## Tóm tắt

1. Brute force trước, rồi tối ưu.
2. "Phần bù": `need = target - x`, tra trong dict những gì đã gặp.
3. Hỏi trước, ghi sau.
4. Dict `value -> count` để đếm; `value -> index` để trả vị trí.
5. O(n²)/O(1) ↔ O(n)/O(n).
