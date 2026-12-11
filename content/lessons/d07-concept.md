## Mục tiêu hôm nay

Hôm nay **không học pattern mới**. Ta tổng hợp lại toàn bộ tuần 1 thành một bảng "nhìn đề → chọn cách làm", rồi làm lại bài yếu nhất mà không nhìn ghi chú.

## 1. Bảng tổng hợp tuần 1

| Dấu hiệu trong đề | Pattern | Cấu trúc giữ | Time / Space |
|---|---|---|---|
| "đếm số lần", "tần suất" | Frequency map | dict giá trị → số lần | O(n) / O(k) |
| "có trùng không", "đã xuất hiện chưa" | Set membership | set đã gặp | O(n) / O(n) |
| "hai phần tử có tổng / hiệu = …", cần index | Hash map + phần bù | dict giá trị → index | O(n) / O(n) |
| list/chuỗi **đã sắp xếp** hoặc so sánh hai đầu, đối xứng | Two pointers | left, right | O(n) / O(1) |
| cặp mở/đóng, lồng nhau, undo | Stack | list làm stack | O(n) / O(n) |
| xử lý theo thứ tự đến | Queue | deque | O(n) / O(n) |
| dữ liệu **đã sắp xếp**, tìm vị trí / giá trị | Binary search | left, right, mid | O(log n) / O(1) |

## 2. Mỗi pattern một khung code để nhớ

```python
# khung (template)
# Frequency map
counts = {}
for x in items:
    counts[x] = counts.get(x, 0) + 1

# Set "đã gặp"
seen = set()
for x in items:
    if x in seen:
        pass            # xử lý trùng
    seen.add(x)

# Hash map + phần bù (hỏi trước, ghi sau)
index_of = {}
for i, x in enumerate(items):
    need = 10 - x       # ví dụ target = 10
    if need in index_of:
        pass            # cặp (index_of[need], i)
    index_of[x] = i

# Two pointers
left, right = 0, len(items) - 1
while left < right:
    left += 1           # hoặc right -= 1 tùy điều kiện
```

(Stack và binary search: xem lại khung ở Day 5 và Day 6 trong mục Lộ trình.)

## 3. Quy trình 6 bước cho MỌI bài coding

1. **Đọc và nhắc lại đề bằng lời của mình** (input, output, ràng buộc).
2. **Ví dụ nhỏ bằng tay** — kể cả một edge case.
3. **Brute force** trước, nói độ phức tạp.
4. **Cải tiến**: phần nào đang lặp lại? Cấu trúc nào trả lời câu hỏi đó trong O(1)?
5. **Code** theo khung: khởi tạo → duyệt → cập nhật → trả về.
6. **Dry run + test biên**: rỗng, 1 phần tử, trùng lặp, số âm, đáp án ở cuối.

## 4. Ví dụ áp dụng quy trình: "phần tử xuất hiện nhiều hơn n/2 lần"

Đề (giống LeetCode 169): list luôn có một phần tử chiếm **hơn một nửa**; trả về phần tử đó.

1. Input list số nguyên, output một số; chắc chắn tồn tại.
2. `[2, 2, 1, 2, 3] → 2`.
3. Brute force: với mỗi phần tử, đếm lại toàn bộ list → O(n²).
4. Phần lặp lại là "đếm" → frequency map, O(n).
5. Code:

```python
def majority(nums):
    counts = {}
    for x in nums:
        counts[x] = counts.get(x, 0) + 1
        if counts[x] > len(nums) // 2:
            return x
    return None   # không xảy ra theo đề, nhưng viết rõ cho an toàn

print(majority([2, 2, 1, 2, 3]))   # 2
print(majority([7]))               # 7
```

6. Dry run `[2, 2, 1, 2, 3]`: n // 2 = 2; đếm 2 → 1, 2 → 2, 1 → 1, 2 → **3 > 2** → trả 2. Time O(n), space O(k).

## 5. Cách làm lại bài yếu nhất (hôm nay)

- Mở **Lịch sử & ôn tập** xem bài nào cần nhiều gợi ý nhất.
- Làm biến thể của bài đó **trên editor trống**, không mở code cũ.
- Hết giờ mà chưa xong: lưu nháp + ghi điểm kẹt, không kéo dài buổi.

## Tóm tắt

1. 6 pattern tuần 1: frequency map, set, hash map + phần bù, two pointers, stack/queue, binary search.
2. Dấu hiệu "đã sắp xếp" → two pointers hoặc binary search.
3. Dấu hiệu "đã gặp / bao nhiêu lần / ở đâu" → set hoặc dict.
4. Quy trình 6 bước, luôn có brute force và dry run.
5. Nếu list/dict/vòng lặp còn yếu: ôn lại Day 1–3 trước khi sang tuần 2.
