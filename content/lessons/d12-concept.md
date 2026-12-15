## Mục tiêu hôm nay

Làm quen **Dynamic Programming (DP)**: khi một bài toán được ghép từ **các bài con lặp lại** (overlapping subproblems), ta lưu đáp án bài con để không tính lại. Học ba cách viết: đệ quy + **memoization**, **bottom-up** bằng bảng, và tối ưu còn **hai biến**. Bài LeetCode Easy mổ xẻ hôm nay: **70. Climbing Stairs** — "Hello world" của DP.

## 1. Ba câu hỏi của mọi bài DP

1. **State** (trạng thái): `f(i)` nghĩa là gì? Phải nói được bằng một câu tiếng Việt rõ ràng.
2. **Base case**: những `f(i)` nhỏ nhất, biết ngay đáp án.
3. **Recurrence** (công thức truy hồi): `f(i)` tính từ các `f` nhỏ hơn thế nào?

Recurrence chính là "tin vào đệ quy" của Day 10: giả sử đã biết đáp án các bài con, ghép ra đáp án bài lớn.

## 2. Vì sao đệ quy thuần lại chậm?

Ví dụ: `f(n)` = số Fibonacci, `f(n) = f(n-1) + f(n-2)`. Vẽ cây lời gọi của `f(5)`:

```text
                 f(5)
              /        \
          f(4)          f(3)
         /    \        /    \
      f(3)    f(2)   f(2)   f(1)
     /    \
   f(2)  f(1)
```

`f(3)` bị tính **2 lần**, `f(2)` **3 lần**. Đó là **overlapping subproblems**: cùng một bài con xuất hiện ở nhiều nhánh. Số lời gọi tăng gần như **gấp đôi** mỗi khi n tăng 1 → khoảng **O(2ⁿ)**.

```python
calls = 0

def fib_naive(n):
    global calls
    calls += 1
    if n <= 1:
        return n
    return fib_naive(n - 1) + fib_naive(n - 2)

print(fib_naive(20))   # 6765
print(calls)           # 21891
```

Chỉ có 21 giá trị khác nhau (`f(0)` … `f(20)`) mà phải gọi hàm 21 891 lần!

## 3. Memoization (top-down): nhớ đáp án đã tính

Giữ nguyên code đệ quy, thêm một **cache**: trước khi tính, xem đã có đáp án chưa.

```python
memo = {}

def fib_memo(n):
    if n <= 1:
        return n
    if n in memo:                    # đã tính rồi → trả ngay O(1)
        return memo[n]
    memo[n] = fib_memo(n - 1) + fib_memo(n - 2)
    return memo[n]

print(fib_memo(50))   # 12586269025
```

Python có sẵn decorator `functools.lru_cache` (hoặc `functools.cache`) làm đúng việc này:

```python
from functools import lru_cache

@lru_cache(maxsize=None)
def fib_cached(n):
    if n <= 1:
        return n
    return fib_cached(n - 1) + fib_cached(n - 2)

print(fib_cached(80))   # 23416728348467685
```

Mỗi state chỉ được **tính thật** một lần → O(n) time, O(n) space (cache + call stack).

## 4. Bottom-up (tabulation): điền bảng từ nhỏ đến lớn

Thay vì đi từ trên xuống rồi nhớ, ta tính **từ base case trở lên**, theo thứ tự sao cho khi cần `f(i-1)`, `f(i-2)` thì chúng đã có sẵn. Không đệ quy → không lo `RecursionError`.

```python
def fib_table(n):
    if n <= 1:
        return n
    dp = [0] * (n + 1)
    dp[1] = 1
    for i in range(2, n + 1):
        dp[i] = dp[i - 1] + dp[i - 2]
    return dp[n]

print(fib_table(10))   # 55
```

**Tối ưu bộ nhớ:** `dp[i]` chỉ cần **hai** giá trị ngay trước → giữ hai biến thay vì cả bảng → O(1) space.

| Cách | Time | Space | Ghi chú |
|---|---|---|---|
| Đệ quy thuần | O(2ⁿ) | O(n) stack | tính lặp bài con |
| Memoization | O(n) | O(n) | dễ viết từ recurrence |
| Bottom-up bảng | O(n) | O(n) | không đệ quy |
| Hai biến | O(n) | O(1) | khi chỉ cần vài state trước |

Nhận diện pattern: đề hỏi **"có bao nhiêu cách"**, **"nhỏ nhất / lớn nhất"** để đi tới bước n; mỗi lựa chọn đưa về một **bài nhỏ hơn cùng dạng**; brute force đệ quy có các nhánh lặp lại.

## Ví dụ LeetCode: 70. Climbing Stairs (Easy)

[Mở đề trên LeetCode](https://leetcode.com/problems/climbing-stairs/)

### Đề bài nói gì

Cầu thang có `n` bậc (1 ≤ n ≤ 45). Mỗi lần bạn bước lên **1** hoặc **2** bậc. Hỏi có bao nhiêu **cách khác nhau** (thứ tự các bước có ý nghĩa) để lên tới đúng bậc n?

- `n = 2` → `2` cách: (1+1), (2).
- `n = 3` → `3` cách: (1+1+1), (1+2), (2+1).

### Nhận diện pattern

- "**có bao nhiêu cách**" + mỗi bước có vài lựa chọn → nghĩ tới DP.
- Nhìn vào **bước cuối cùng**: để đứng ở bậc n, bước cuối hoặc là 1 bậc (trước đó đứng ở n − 1), hoặc là 2 bậc (trước đó đứng ở n − 2). Hai nhóm này không trùng nhau và phủ hết mọi cách.
- Vậy: state `ways(i)` = số cách lên đúng bậc i; recurrence `ways(i) = ways(i-1) + ways(i-2)`; base case `ways(1) = 1`, `ways(2) = 2`.

### Cách 1: brute force

Đệ quy thẳng theo recurrence:

```python
def climb_naive(n):
    if n <= 2:
        return n
    return climb_naive(n - 1) + climb_naive(n - 2)

print(climb_naive(5))   # 8
```

Đúng, nhưng giống Fibonacci ở mục 2: số lời gọi tăng theo cấp số mũ, **O(2ⁿ)**. Với n = 30 đã cần khoảng 1,6 triệu lời gọi; n = 45 thì timeout.

### Cách 2: lời giải tối ưu

Bottom-up với hai biến: `prev2 = ways(i-2)`, `prev1 = ways(i-1)`.

```python
class Solution:
    def climbStairs(self, n: int) -> int:
        if n <= 2:
            return n
        prev2, prev1 = 1, 2               # ways(1), ways(2)
        for i in range(3, n + 1):
            prev2, prev1 = prev1, prev1 + prev2   # dời cửa sổ lên một bậc
        return prev1

s = Solution()
print(s.climbStairs(1))    # 1
print(s.climbStairs(2))    # 2
print(s.climbStairs(3))    # 3
print(s.climbStairs(5))    # 8
print(s.climbStairs(45))   # 1836311903
```

Bản memoization (cũng được chấp nhận, dễ viết hơn khi recurrence phức tạp):

```python
class SolutionMemo:
    def climbStairs(self, n: int) -> int:
        @lru_cache(maxsize=None)
        def ways(i):
            if i <= 2:
                return i
            return ways(i - 1) + ways(i - 2)
        return ways(n)

print(SolutionMemo().climbStairs(45))   # 1836311903
```

### Vì sao lời giải đúng

- **Recurrence đúng:** mọi cách lên bậc i kết thúc bằng bước 1 (từ bậc i − 1) **hoặc** bước 2 (từ bậc i − 2), không có cách nào thuộc cả hai nhóm. Số cách trong nhóm đầu là `ways(i-1)`, nhóm sau là `ways(i-2)` → cộng lại.
- **Base case đúng:** bậc 1 có 1 cách (1); bậc 2 có 2 cách (1+1, 2).
- **Thứ tự tính đúng:** vòng lặp đi từ i = 3 lên n, nên khi tính `ways(i)` hai giá trị cần dùng đã có trong `prev1`, `prev2`.
- **Bất biến** của vòng lặp: sau bước i, `prev1 = ways(i)` và `prev2 = ways(i-1)`. Phép gán đồng thời `prev2, prev1 = prev1, prev1 + prev2` dùng giá trị **cũ** ở vế phải, nên không bị đè lẫn nhau.

Trace với n = 5:

| i | prev2 trước | prev1 trước | ways(i) = prev1 + prev2 | prev2 sau | prev1 sau |
|---|---|---|---|---|---|
| (khởi tạo) | — | — | — | 1 | 2 |
| 3 | 1 | 2 | 3 | 2 | 3 |
| 4 | 2 | 3 | 5 | 3 | 5 |
| 5 | 3 | 5 | 8 | 5 | **8** |

Edge cases: n = 1 và n = 2 trả ngay qua `if n <= 2`, không vào vòng lặp.

### Độ phức tạp

- **Time O(n):** một vòng lặp từ 3 đến n, mỗi bước O(1).
- **Space O(1):** chỉ hai biến (bản memoization là O(n) cho cache và call stack).

### Lỗi hay gặp

- Viết đệ quy thuần không cache → timeout với n lớn.
- Base case sai: `ways(2) = 1` hoặc quên xử lý n = 1 (`prev1` trả 2 cho n = 1).
- Cập nhật hai biến bằng hai dòng riêng (`prev2 = prev1` rồi `prev1 = prev1 + prev2`) → dùng nhầm giá trị đã bị đè.
- Không nói được state nghĩa là gì → người phỏng vấn khó tin vào recurrence.

### Nói thế nào khi phỏng vấn

> Let ways(i) be the number of distinct ways to reach step i. The last move is either one step from i − 1 or two steps from i − 2, and these cases don't overlap, so ways(i) = ways(i − 1) + ways(i − 2), with ways(1) = 1 and ways(2) = 2. Plain recursion recomputes the same subproblems and is exponential, so I either memoize it or build the answers bottom-up. Since each value only depends on the previous two, I keep just two variables. That gives O(n) time and O(1) space.

Sau khi đọc, tự làm lại bài trên LeetCode mà không nhìn lời giải.

## Tóm tắt

1. DP = bài con lặp lại + lưu đáp án bài con.
2. Luôn nói rõ: state, base case, recurrence.
3. Memoization (top-down, `lru_cache`/dict) và bottom-up (bảng) đều O(n) cho bài kiểu này.
4. Nếu state chỉ phụ thuộc vài state trước → giữ vài biến, O(1) space.
5. Climbing Stairs: `ways(i) = ways(i-1) + ways(i-2)`, nghĩ từ **bước cuối cùng**.
