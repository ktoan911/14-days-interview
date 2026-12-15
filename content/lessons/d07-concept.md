## Mục tiêu hôm nay

Học cách **duyệt một lượt (one pass) với trạng thái chạy (running state)**: vừa đi qua list vừa cập nhật vài biến tóm tắt những gì đã thấy — tổng tới giờ, lớn nhất tới giờ, nhỏ nhất tới giờ. Từ đó ta trả lời các câu hỏi dạng "cặp tốt nhất với i < j" mà không cần thử mọi cặp O(n²), và làm quen với trực giác **greedy**. Cuối bài ta mổ xẻ bài LeetCode Easy **121. Best Time to Buy and Sell Stock**, rồi ôn lại cách nhận diện các pattern của Day 1–7.

## 1. Running state là gì?

Nhiều bài không cần nhớ **toàn bộ** quá khứ, chỉ cần nhớ **một con số tóm tắt** quá khứ. Khi gặp phần tử mới, ta cập nhật con số đó trong O(1).

| Câu hỏi về phần đã đi qua | Biến trạng thái | Cập nhật khi gặp x |
|---|---|---|
| Tổng tới giờ | `total` | `total += x` |
| Lớn nhất tới giờ | `max_so_far` | `max_so_far = max(max_so_far, x)` |
| Nhỏ nhất tới giờ | `min_so_far` | `min_so_far = min(min_so_far, x)` |
| Đã gặp những giá trị nào | `seen` (set, Day 2) | `seen.add(x)` |
| Mỗi giá trị gặp mấy lần | `counts` (dict, Day 1) | `counts[x] = counts.get(x, 0) + 1` |

Ba dòng đầu chỉ tốn **O(1) bộ nhớ** — đó là sức mạnh của running state.

## 2. Ví dụ chi tiết: đếm "ngày kỷ lục"

Cho nhiệt độ từng ngày. Một ngày là **kỷ lục** nếu nóng hơn **mọi ngày trước nó** (ngày đầu tiên luôn là kỷ lục). Đếm số ngày kỷ lục.

Brute force: với mỗi ngày j, so với mọi ngày i < j → O(n²). Nhưng "nóng hơn mọi ngày trước" chỉ cần so với **một** con số: nhiệt độ cao nhất trước đó.

```python
def count_records(temps):
    max_so_far = float("-inf")     # chưa có ngày nào: nhỏ hơn mọi số
    records = 0
    for t in temps:
        if t > max_so_far:         # 1) so với quá khứ (chưa gồm ngày hôm nay)
            records += 1
        max_so_far = max(max_so_far, t)   # 2) rồi mới đưa hôm nay vào quá khứ
    return records

print(count_records([3, 1, 4, 4, 2, 6]))   # 3
print(count_records([5, 4, 3]))            # 1
print(count_records([]))                   # 0
```

Chạy từng bước với `[3, 1, 4, 4, 2, 6]`:

| t | max_so_far trước | t > max? | records | max_so_far sau |
|---|---|---|---|---|
| 3 | −∞ | có | 1 | 3 |
| 1 | 3 | không | 1 | 3 |
| 4 | 3 | có | 2 | 4 |
| 4 | 4 | không (bằng) | 2 | 4 |
| 2 | 4 | không | 2 | 4 |
| 6 | 4 | có | 3 | 6 |

Để ý thứ tự **so sánh trước, cập nhật sau** — giống "hỏi trước, ghi sau" của Two Sum (Day 3). Lý do cũng giống: lúc so sánh, trạng thái chỉ được phép tóm tắt các phần tử **đứng trước**.

## 3. "Cặp tốt nhất với i < j" mà không cần O(n²)

Rất nhiều bài có dạng: chọn i < j sao cho một giá trị `f(nums[i], nums[j])` lớn nhất. Brute force thử n(n − 1)/2 cặp. Mẹo tư duy:

1. **Cố định j** (phần tử bên phải), coi như đang đứng ở j trong vòng lặp.
2. Hỏi: trong các i < j, **i nào tốt nhất** cho j này?
3. Nếu câu trả lời chỉ phụ thuộc vào **một con số tóm tắt** phần đã đi qua (min, max, tổng...), hãy giữ con số đó làm running state.

| Mục tiêu (i < j) | i tốt nhất cho mỗi j | Running state |
|---|---|---|
| max `nums[j] − nums[i]` | `nums[i]` nhỏ nhất phía trước | `min_so_far` |
| max `nums[i] − nums[j]` | `nums[i]` lớn nhất phía trước | `max_so_far` |
| max `nums[i] + nums[j]` | `nums[i]` lớn nhất phía trước | `max_so_far` |
| có cặp `nums[i] + nums[j] == target` | đúng giá trị `target − nums[j]` | dict/set (Day 3) |

Mỗi j chỉ tốn O(1) để tìm partner tốt nhất → cả bài O(n).

## 4. Trực giác greedy

**Greedy** (tham lam) = tại mỗi bước chọn phương án **tốt nhất ở thời điểm đó**, không quay lại sửa. Greedy không phải lúc nào cũng đúng, nên luôn phải có một lý do vì sao lựa chọn cục bộ **không làm mất** đáp án tối ưu.

Ở bảng trên, việc "luôn giữ giá trị nhỏ nhất phía trước" là greedy an toàn: với một j cố định, đổi i sang bất kỳ vị trí nào có `nums[i]` lớn hơn chỉ làm hiệu nhỏ đi. Đó là một **sự thật toán học**, không phải một canh bạc — và chính câu lý giải này là điều phỏng vấn viên muốn nghe.

## Ví dụ LeetCode: 121. Best Time to Buy and Sell Stock (Easy)

[Mở đề trên LeetCode](https://leetcode.com/problems/best-time-to-buy-and-sell-stock/)

### Đề bài nói gì

Cho list `prices`, `prices[i]` là giá một cổ phiếu ở ngày i. Bạn được **mua một lần** vào một ngày và **bán một lần** vào một ngày **sau đó**. Trả về lợi nhuận lớn nhất có thể; nếu không có cách nào lời thì trả `0` (tức là không giao dịch). Độ dài tới 10⁵.

- `prices = [7, 1, 5, 3, 6, 4]` → `5` (mua giá 1 ở ngày 1, bán giá 6 ở ngày 4). Không được "mua 7 bán 1" vì đó là lỗ, và không được bán trước khi mua.
- `prices = [7, 6, 4, 3, 1]` → `0` (giá chỉ giảm, không giao dịch).

### Nhận diện pattern

- "Mua trước, bán sau" = chọn cặp **i < j**, tối đa hóa `prices[j] − prices[i]` → đúng dòng đầu của bảng ở mục 3.
- n tới 10⁵ → thử mọi cặp (khoảng 5 × 10⁹) là quá chậm; cần O(n).
- Với mỗi ngày bán j, ngày mua tốt nhất là ngày **rẻ nhất trước j** → running state `min_price`.

### Cách 1: brute force

```python
def max_profit_slow(prices):
    best = 0
    for i in range(len(prices)):              # ngày mua
        for j in range(i + 1, len(prices)):   # ngày bán, luôn sau ngày mua
            best = max(best, prices[j] - prices[i])
    return best

print(max_profit_slow([7, 1, 5, 3, 6, 4]))   # 5
```

Time **O(n²)**, space O(1). Lãng phí ở đâu? Với mỗi ngày bán j, vòng trong thực chất đang đi tìm **giá nhỏ nhất trước j** — một thứ mà ta có thể mang theo trong một biến, thay vì tính lại từ đầu.

### Cách 2: lời giải tối ưu

```python
class Solution:
    def maxProfit(self, prices: list[int]) -> int:
        min_price = float("inf")     # giá mua rẻ nhất trong các ngày đã qua
        best = 0                     # lợi nhuận tốt nhất tới giờ; 0 = không giao dịch
        for p in prices:
            if p < min_price:
                min_price = p        # ngày mua tốt hơn cho các ngày bán về sau
            else:
                best = max(best, p - min_price)   # thử bán hôm nay
        return best

sol = Solution()
print(sol.maxProfit([7, 1, 5, 3, 6, 4]))   # 5
print(sol.maxProfit([7, 6, 4, 3, 1]))      # 0
print(sol.maxProfit([2, 4, 1]))            # 2
print(sol.maxProfit([3]))                  # 0
print(sol.maxProfit([1, 2]))               # 1
```

### Vì sao lời giải đúng

**Invariant:** sau khi xử lý ngày j, `min_price` là giá thấp nhất trong các ngày 0..j, và `best` là lợi nhuận lớn nhất trong mọi cặp (mua i, bán k) với i < k ≤ j (hoặc 0).

- Đáp án tối ưu bán vào một ngày j nào đó. Với ngày j cố định, lợi nhuận `prices[j] − prices[i]` lớn nhất khi `prices[i]` **nhỏ nhất** trong các ngày trước j — đó chính là `min_price` lúc vòng lặp tới j. Vậy ở mỗi ngày ta đã thử **ngày mua tốt nhất có thể**, không bỏ sót cặp tối ưu nào.
- Nếu `p < min_price`, bán hôm nay chắc chắn lỗ (giá hôm nay thấp hơn mọi ngày trước), nên chỉ cần cập nhật `min_price`. Ngược lại `min_price` vẫn là của một ngày **trước** hôm nay → luôn đúng thứ tự "mua trước, bán sau".
- `best` bắt đầu từ 0 nên khi giá chỉ giảm, kết quả là 0 đúng như đề.

Chạy từng bước với `[7, 1, 5, 3, 6, 4]`:

| ngày | p | min_price trước | hành động | min_price sau | best |
|---|---|---|---|---|---|
| 0 | 7 | ∞ | 7 < ∞ → cập nhật min | 7 | 0 |
| 1 | 1 | 7 | 1 < 7 → cập nhật min | 1 | 0 |
| 2 | 5 | 1 | bán thử: 5 − 1 = 4 | 1 | 4 |
| 3 | 3 | 1 | bán thử: 3 − 1 = 2 | 1 | 4 |
| 4 | 6 | 1 | bán thử: 6 − 1 = 5 | 1 | 5 |
| 5 | 4 | 1 | bán thử: 4 − 1 = 3 | 1 | 5 |

Với `[2, 4, 1]`: lợi nhuận 2 (mua 2 bán 4) được ghi nhận **trước khi** giá 1 xuất hiện; giá 1 ở cuối chỉ làm `min_price` giảm, không có ngày bán nào sau nó, nên `best` vẫn là 2. Một ngày duy nhất → không có cặp nào → 0.

### Độ phức tạp

- **Time O(n)**: duyệt một lần, mỗi ngày O(1).
- **Space O(1)**: chỉ hai biến `min_price` và `best`.

### Lỗi hay gặp

- Lấy `max(prices) − min(prices)` → sai khi ngày giá thấp nhất nằm **sau** ngày giá cao nhất (`[2, 4, 1]` sẽ ra 3).
- Cập nhật `min_price` bằng giá hôm nay rồi mới tính `p − min_price`: vẫn đúng, vì nếu hôm nay là giá rẻ nhất thì đó là "mua và bán cùng ngày" với lợi nhuận 0 — nhưng phải giải thích được điều này khi bị hỏi.
- Khởi tạo `best = float("-inf")` hoặc `prices[1] − prices[0]` → trả số âm thay vì 0.
- Truy cập `prices[0]` khi chưa chắc list khác rỗng (đề này có ít nhất 1 phần tử, nhưng nên nhắc khi phỏng vấn).

### Nói thế nào khi phỏng vấn

> "The brute force tries every buy day and every later sell day, which is O(n²). If I fix the sell day, the best buy day is simply the cheapest day before it, so I only need to carry the minimum price seen so far. I scan the prices once: each day I either update the running minimum or compute the profit of selling today against that minimum and keep the best. Because the minimum always comes from an earlier day, buy-before-sell is respected, and starting the answer at zero handles prices that only go down. This is O(n) time and O(1) space."

## Nhận diện pattern Day 1–7

| Dấu hiệu trong đề | Pattern | Ví dụ LeetCode |
|---|---|---|
| "cùng ký tự / cùng số lần", "tần suất" | Frequency map (dict đếm) | 242. Valid Anagram |
| "có trùng không", "đã xuất hiện chưa" | Set membership + return sớm | 217. Contains Duplicate |
| "hai phần tử có tổng = target", cần index | Hash map + phần bù | 1. Two Sum |
| đối xứng, đã sắp xếp, yêu cầu O(1) bộ nhớ | Two pointers từ hai đầu | 125. Valid Palindrome |
| cặp mở/đóng lồng nhau, "gần nhất chưa xong" | Stack | 20. Valid Parentheses |
| đã sắp xếp / đơn điệu, yêu cầu O(log n) | Binary search | 704. Binary Search |
| cặp tốt nhất i < j, "trước đó", "tới giờ" | One pass + running state | 121. Best Time to Buy and Sell Stock |

Sau khi đọc, hãy tự làm lại cả bảy bài trên LeetCode mà không nhìn lời giải; với mỗi bài, nói thành lời câu "vì sao đúng" trước khi chạy code.

## Tóm tắt

1. Running state: tóm tắt quá khứ bằng vài biến (tổng, min, max), cập nhật O(1) mỗi bước.
2. So sánh với trạng thái trước, rồi mới đưa phần tử hiện tại vào trạng thái.
3. "Cặp tốt nhất i < j": cố định j, hỏi i tốt nhất là gì, giữ nó làm running state → O(n).
4. Greedy chỉ đáng tin khi giải thích được vì sao lựa chọn cục bộ không làm mất đáp án.
5. Best Time to Buy and Sell Stock: giữ `min_price` và `best`, O(n) time, O(1) space.
