## Mục tiêu hôm nay

Dùng **dict (hash map)** để trả lời nhanh câu hỏi *"giá trị tôi cần đã xuất hiện chưa, và ở đâu?"*. Hai ý tưởng chính: **phần bù (complement)** — thay vì đi tìm cặp, hãy tính ra số còn thiếu — và quy tắc **"hỏi trước, ghi sau"**. Cuối bài ta mổ xẻ bài nổi tiếng nhất LeetCode: **1. Two Sum** (Easy).

## 1. Ôn dict: key → value

Dict lưu các cặp **key → value**. Tra, thêm, sửa theo key đều O(1) trung bình nhờ hash (Day 2).

```python
where = {}                     # thành phố -> vị trí trong list
for i, city in enumerate(["Hue", "Hanoi", "Da Nang"]):
    where[city] = i
print(where)                   # {'Hue': 0, 'Hanoi': 1, 'Da Nang': 2}
print(where["Hanoi"])          # 1
print("Hue" in where)          # True
print(where.get("Vinh", -1))   # -1
```

Hai điều cần nhớ:

- Gán vào key đã có sẽ **ghi đè** value cũ.
- `d[k]` báo `KeyError` nếu chưa có key; `d.get(k, mặc_định)` thì không.

```python
d = {}
d["an"] = 0
d["an"] = 2
print(d)   # {'an': 2}
```

| Thao tác | Big O |
|---|---|
| `d[k]`, `d.get(k)`, `k in d` | O(1) trung bình |
| `d[k] = v`, `del d[k]` | O(1) trung bình |
| duyệt `for k, v in d.items()` | O(n) |
| `v in d.values()` | O(n) — tìm theo **value** thì không nhanh! |

Chỉ **key** được hash. Muốn tra nhanh thứ gì, thứ đó phải là key.

## 2. Ý tưởng phần bù (complement)

Bài toán dạng "tìm hai phần tử có tổng = target": cách tự nhiên là thử mọi cặp → O(n²). Đổi góc nhìn: khi đứng ở số `x`, ta **biết chính xác** số còn thiếu là `need = target - x`. Câu hỏi "có cặp nào không?" biến thành câu hỏi tra cứu "**đã gặp `need` chưa?**" — đúng việc dict làm trong O(1).

```text
target = 6, đang đứng ở x = 5  →  need = 6 − 5 = 1  →  "đã gặp số 1 chưa?"
```

Nếu ta **ghi nhớ những số đã đi qua** vào dict, mỗi phần tử chỉ cần một lần tra.

## 3. Ví dụ chi tiết: đếm số cặp có tổng bằng target

Đề: đếm số cặp chỉ số (i, j) với i < j sao cho `nums[i] + nums[j] == target`. Dùng dict `giá trị → số lần đã gặp`:

```python
def count_pairs(nums, target):
    seen_count = {}                              # giá trị đã gặp -> số lần
    pairs = 0
    for x in nums:
        need = target - x
        pairs += seen_count.get(need, 0)         # 1) HỎI trước
        seen_count[x] = seen_count.get(x, 0) + 1 # 2) rồi mới GHI x
    return pairs

print(count_pairs([1, 5, 3, 3, 7], 6))   # 2
print(count_pairs([2, 2, 2], 4))         # 3
```

Chạy từng bước với `nums = [1, 5, 3, 3, 7]`, `target = 6`:

| x | need = 6 − x | seen_count trước khi xét | cộng thêm | pairs |
|---|---|---|---|---|
| 1 | 5 | {} | 0 | 0 |
| 5 | 1 | {1: 1} | 1 | 1 |
| 3 | 3 | {1: 1, 5: 1} | 0 | 1 |
| 3 | 3 | {1: 1, 5: 1, 3: 1} | 1 | 2 |
| 7 | −1 | {1: 1, 5: 1, 3: 2} | 0 | 2 |

Kiểm tra bằng tay: các cặp có tổng 6 là (1, 5) và (3, 3) → **2**. Luôn **dry run** như vậy trước khi tin vào code.

## 4. Vì sao phải "hỏi trước, ghi sau"?

Nếu ghi `x` vào dict **trước** rồi mới hỏi, thì ở `x = 3` (need = 3) dict đã chứa chính phần tử này → ta ghép một phần tử với **chính nó**, tức cặp (i, i). Thứ tự *hỏi → ghi* đảm bảo một bất biến quan trọng:

> Tại thời điểm hỏi, dict chỉ chứa các phần tử **đứng trước** vị trí hiện tại.

Nhờ vậy mọi cặp tìm được đều có i < j, và mỗi cặp được đếm **đúng một lần** — tại phần tử đứng sau của cặp.

```python
def count_pairs_wrong(nums, target):
    seen_count, pairs = {}, 0
    for x in nums:
        seen_count[x] = seen_count.get(x, 0) + 1   # ghi TRƯỚC: sai
        pairs += seen_count.get(target - x, 0)
    return pairs

print(count_pairs_wrong([3], 6))   # 1
```

Chỉ có một phần tử mà lại "tìm ra" một cặp — bug kinh điển.

## 5. Khi đề cần vị trí thay vì số lượng

Đổi `value → số lần` thành `value → index`. Ví dụ: tìm cặp **đầu tiên** có hiệu `nums[j] - nums[i] == k` (i < j), trả về hai index:

```python
def first_pair_with_diff(nums, k):
    index_of = {}                       # giá trị -> index đã gặp
    for j, x in enumerate(nums):
        need = x - k                    # cần nums[i] = x - k
        if need in index_of:
            return [index_of[need], j]
        index_of[x] = j
    return []

print(first_pair_with_diff([4, 1, 7, 3], 3))   # [0, 2]
print(first_pair_with_diff([1, 2], 5))         # []
```

**Time–space trade-off:** hai vòng lặp tốn O(n²) time, O(1) space; dict tốn O(n) time, O(n) space. Đổi bộ nhớ lấy tốc độ — câu này nên nói thành lời trong phỏng vấn.

## Ví dụ LeetCode: 1. Two Sum (Easy)

[Mở đề trên LeetCode](https://leetcode.com/problems/two-sum/)

### Đề bài nói gì

Cho list số nguyên `nums` và số `target`. Trả về **index của hai phần tử khác nhau** có tổng bằng `target`. Đề đảm bảo **có đúng một đáp án**, không được dùng một phần tử hai lần, trả về theo thứ tự nào cũng được. Ràng buộc: độ dài tới 10⁴, giá trị có thể âm; follow-up hỏi có làm được nhanh hơn O(n²) không.

- `nums = [2, 7, 11, 15]`, `target = 9` → `[0, 1]` (2 + 7 = 9).
- `nums = [3, 2, 4]`, `target = 6` → `[1, 2]` (không được trả `[0, 0]` dù 3 + 3 = 6).

### Nhận diện pattern

- "Hai phần tử có **tổng** bằng target" → phần bù: `need = target - x`.
- Cần trả về **index** → dict `giá trị → index`, không phải set.
- List **chưa sắp xếp** và cần index gốc → không sắp xếp để dùng two pointers (sắp xếp làm mất index).
- "Không dùng một phần tử hai lần" → nhắc ta nhớ quy tắc hỏi trước, ghi sau.

### Cách 1: brute force

```python
def two_sum_slow(nums, target):
    for i in range(len(nums)):
        for j in range(i + 1, len(nums)):   # j > i: không dùng lại chính i
            if nums[i] + nums[j] == target:
                return [i, j]
    return []

print(two_sum_slow([2, 7, 11, 15], 9))   # [0, 1]
```

Time **O(n²)**, space O(1). Phần lãng phí: với mỗi `i`, vòng trong **dò lại cả list** để tìm một giá trị cụ thể (`target - nums[i]`). Dò theo giá trị là việc dict làm trong O(1).

### Cách 2: lời giải tối ưu

```python
class Solution:
    def twoSum(self, nums: list[int], target: int) -> list[int]:
        index_of = {}                        # giá trị -> index đã gặp
        for i, x in enumerate(nums):
            need = target - x
            if need in index_of:             # hỏi trước
                return [index_of[need], i]
            index_of[x] = i                  # ghi sau
        return []                            # đề đảm bảo không tới đây

sol = Solution()
print(sol.twoSum([2, 7, 11, 15], 9))   # [0, 1]
print(sol.twoSum([3, 2, 4], 6))        # [1, 2]
print(sol.twoSum([3, 3], 6))           # [0, 1]
print(sol.twoSum([-1, -2, -3, -4, -5], -8))   # [2, 4]
```

### Vì sao lời giải đúng

**Bất biến:** khi xét vị trí `i`, `index_of` chứa đúng các giá trị ở vị trí 0..i−1 (kèm index của chúng).

- Gọi cặp đáp án là (a, b) với a < b. Khi vòng lặp tới `i = b`, phần tử ở `a` đã được ghi vào dict (vì a < b), và `need = target - nums[b] = nums[a]` → tìm thấy. Vậy ta **không bao giờ bỏ lỡ** đáp án.
- Vì hỏi **trước** khi ghi `nums[i]`, dict chưa chứa chính `i` → không thể ghép một phần tử với chính nó. Đó là lý do `[3, 2, 4], 6` không trả `[0, 0]`.
- Hai số bằng nhau như `[3, 3]`: ở i = 1, số 3 ở index 0 đã nằm trong dict → `[0, 1]`. Nếu có nhiều giá trị trùng, dict có thể ghi đè index cũ bằng index mới, nhưng vì đề có đúng một đáp án nên điều này không làm sai kết quả.

Chạy từng bước với `nums = [3, 2, 4]`, `target = 6`:

| i | x | need | index_of trước khi hỏi | need có trong dict? | hành động |
|---|---|---|---|---|---|
| 0 | 3 | 3 | {} | không | ghi {3: 0} |
| 1 | 2 | 4 | {3: 0} | không | ghi {3: 0, 2: 1} |
| 2 | 4 | 2 | {3: 0, 2: 1} | **có**, index 1 | return [1, 2] |

### Độ phức tạp

- **Time O(n)**: duyệt một lần, mỗi bước một lần tra và một lần ghi dict, đều O(1) trung bình.
- **Space O(n)**: worst case dict chứa gần hết n phần tử trước khi tìm thấy cặp.

### Lỗi hay gặp

- Ghi vào dict trước khi hỏi → ghép một phần tử với chính nó (`[0, 0]`).
- Trả về **giá trị** thay vì **index**.
- Sắp xếp `nums` để dùng two pointers → mất index gốc.
- Dùng `nums.index(need)` hoặc `need in nums` trong vòng lặp → mỗi lần O(n), tổng O(n²).
- Dựng dict đầy đủ trước rồi mới duyệt lần hai mà quên kiểm tra `index_of[need] != i`.

### Nói thế nào khi phỏng vấn

> "The brute force checks every pair in O(n²). For each number x, the partner I need is exactly target minus x, so the question becomes a lookup: have I already seen that value, and at which index? I keep a hash map from value to index, and for each element I check for the complement before inserting the current element, which prevents using the same element twice. When the loop reaches the second element of the answer pair, the first one is already in the map, so the answer is never missed. This runs in O(n) time with O(n) extra space."

## Tóm tắt

1. Dict tra theo **key** O(1) trung bình; tra theo value thì O(n).
2. Phần bù: `need = target - x` biến bài "tìm cặp" thành bài "tra cứu".
3. Hỏi trước, ghi sau → dict chỉ chứa phần tử phía trước, không ghép phần tử với chính nó.
4. `value → count` để đếm cặp; `value → index` để trả vị trí.
5. Two Sum: O(n²)/O(1) với brute force ↔ O(n)/O(n) với hash map.
