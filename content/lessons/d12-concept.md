## Mục tiêu hôm nay

Ngày cuối trước mock: **tổng hợp cách nhận diện pattern** từ đề bài, ôn các lỗi hay gặp, và (tùy chọn) làm quen ý tưởng **Dynamic Programming (DP)**. Không học thêm chủ đề lớn mới.

## 1. Bảng "đọc đề → chọn pattern" (toàn khóa)

| Đề có từ khóa / đặc điểm | Nghĩ tới | Day |
|---|---|---|
| đếm, tần suất, nhiều nhất | dict đếm | 1 |
| trùng lặp, đã xuất hiện, duy nhất, giữ thứ tự xuất hiện | set (+ list) | 2, 12 |
| cặp có tổng/hiệu, cần index | dict + phần bù | 3 |
| đã sắp xếp, đối xứng, hai đầu, đảo tại chỗ | two pointers | 4 |
| ngoặc, lồng nhau, undo, gần nhất chưa xử lý | stack | 5 |
| đã sắp xếp + tìm vị trí, "nhỏ nhất thỏa điều kiện" | binary search | 6 |
| đoạn liên tiếp độ dài k | sliding window | 8 |
| node, next, head | linked list, biến tạm, fast/slow | 9 |
| cây, root, left/right | đệ quy: base case + ghép | 10 |
| gom nhóm theo đặc điểm chung, anagram, sắp theo tiêu chí | `sorted(key=…)` + dict key → list | 11 |
| "có bao nhiêu cách", bài con lặp lại | DP | 12 |

**Mẹo:** nếu brute force là hai vòng lặp lồng nhau, hãy hỏi *"vòng trong đang tìm gì? Dict/set có trả lời câu đó trong O(1) không?"*. Phần lớn bài phỏng vấn dễ–trung bình được cải tiến theo đúng cách này.

## 2. Ví dụ nhận diện nhanh

1. *"Cho list giá cổ phiếu theo ngày, tìm lợi nhuận lớn nhất nếu mua một ngày và bán ngày sau."* → duyệt một lần, giữ **giá thấp nhất tới giờ** (trạng thái chạy), O(n).
2. *"Cho chuỗi, độ dài đoạn con liên tiếp dài 5 có nhiều chữ 'a' nhất."* → sliding window cố định.
3. *"Kiểm tra hai chuỗi có phải hoán vị của nhau."* → dict đếm (hoặc sort), O(n).
4. *"Trả về các phần tử không trùng, giữ thứ tự xuất hiện đầu tiên."* → set để kiểm tra + list để giữ thứ tự.

Ví dụ 1 viết ra:

```python
def max_profit(prices):
    lowest = float("inf")     # giá thấp nhất đã thấy
    best = 0
    for p in prices:
        lowest = min(lowest, p)
        best = max(best, p - lowest)
    return best

print(max_profit([7, 1, 5, 3, 6, 4]))   # 5 (mua 1, bán 6)
print(max_profit([7, 6, 4]))            # 0 (không giao dịch)
```

## 3. Dynamic Programming — ý tưởng (tùy chọn)

DP dùng khi bài toán lớn được tạo từ **các bài con lặp lại**. Ta lưu kết quả bài con để không tính lại.

Ví dụ: số cách đặt gạch **1 ô** hoặc **3 ô** để phủ kín đúng n ô (thứ tự quan trọng).
- **State:** `ways[i]` = số cách phủ đúng i ô.
- **Base case:** `ways[0] = 1` (không đặt gì là 1 cách), `ways[1] = 1`, `ways[2] = 1` (chỉ 1+1).
- **Chuyển trạng thái:** viên cuối là 1 ô → từ `ways[i-1]`; là 3 ô → từ `ways[i-3]`. Vậy `ways[i] = ways[i-1] + ways[i-3]`.

```python
def tilings(n):
    ways = [0] * (n + 1)
    ways[0] = 1
    for i in range(1, n + 1):
        ways[i] = ways[i - 1] + (ways[i - 3] if i >= 3 else 0)
    return ways[n]

print([tilings(n) for n in range(1, 7)])   # [1, 1, 2, 3, 4, 6]
```

Kiểm tra tay với n = 4: các cách là 1+1+1+1, 1+3, 3+1 → **3** ✓. Không có DP (đệ quy thuần) thì cùng một `ways[i]` bị tính lại rất nhiều lần → thời gian tăng theo cấp số mũ; có bảng thì O(n).

Ba câu cho mọi bài DP: **state là gì? base case? công thức chuyển?**

## 4. Checklist trước khi nói "tôi xong rồi"

- [ ] Đã chạy tay ví dụ trong đề.
- [ ] Đã thử input rỗng / 1 phần tử.
- [ ] Đã thử trùng lặp, số âm, đáp án ở cuối.
- [ ] Không sửa input nếu đề không cho phép.
- [ ] Nói được time và auxiliary space, kèm "n là gì".

## Tóm tắt

1. Đọc đề → tìm từ khóa → chọn pattern theo bảng.
2. Hai vòng lồng → hỏi "vòng trong tìm gì" → dict/set.
3. Trạng thái chạy (min/max tới giờ) giải nhiều bài một lượt.
4. DP: state, base case, công thức; lưu bài con.
5. Checklist 5 mục trước khi kết thúc.
