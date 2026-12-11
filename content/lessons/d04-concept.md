## Mục tiêu hôm nay

Học kỹ thuật **two pointers** (hai con trỏ): dùng hai index di chuyển trên cùng một list/chuỗi để giải bài trong O(n) mà không cần bộ nhớ thêm. Kèm theo là vài hàm xử lý chuỗi hay dùng.

## 1. Chuỗi trong Python (string)

```python
s = "Hello, World 7"
print(s[0], s[-1])          # H 7
print(len(s))               # 14
print(s.lower())            # hello, world 7
print("a".isalnum(), "7".isalnum(), ",".isalnum(), " ".isalnum())  # True True False False
print(s[::-1])              # đảo chuỗi: '7 dlroW ,olleH' (tạo chuỗi MỚI, tốn O(n) bộ nhớ)
chars = [c for c in s if c.isalpha()]   # list comprehension: lọc chữ cái
print("".join(chars))       # HelloWorld
```

Chuỗi là **immutable** (không sửa tại chỗ được): mọi thao tác "sửa" đều tạo chuỗi mới.

## 2. Two pointers từ hai đầu

Đặt `left` ở đầu, `right` ở cuối, rồi **di chuyển vào giữa** theo một quy tắc.

```text
index:   0   1   2   3   4   5
value:   1   3   4   6   8  11
         L                   R
```

Khuôn mẫu:

```python
# khung (template)
left, right = 0, len(arr) - 1      # chú ý: right = len - 1, KHÔNG phải len
while left < right:                # dừng khi hai con trỏ gặp nhau
    # so sánh arr[left] và arr[right], quyết định di chuyển con trỏ nào
    left += 1      # hoặc
    right -= 1
```

**Invariant** (điều luôn đúng): mọi phần tử bên ngoài đoạn `[left, right]` đã được xử lý xong. Nói được câu này là giải thích được vì sao thuật toán đúng.

## 3. Ví dụ chi tiết: list đã sắp xếp, có hai số tổng bằng target không?

(Giống LeetCode 167 "Two Sum II", khác bài Two Sum thường vì list **đã sắp xếp**.)

Ý tưởng: tổng hiện tại `arr[left] + arr[right]`:
- **nhỏ hơn** target → cần số lớn hơn → `left += 1`
- **lớn hơn** target → cần số nhỏ hơn → `right -= 1`
- **bằng** → tìm thấy

```python
def has_pair_sorted(arr, target):
    left, right = 0, len(arr) - 1
    while left < right:
        total = arr[left] + arr[right]
        if total == target:
            return True
        if total < target:
            left += 1
        else:
            right -= 1
    return False

print(has_pair_sorted([1, 3, 4, 6, 8, 11], 10))   # True (4 + 6)
print(has_pair_sorted([1, 3, 4, 6, 8, 11], 2))    # False
```

Chạy từng bước với target = 10:

| left | right | arr[left] + arr[right] | so với 10 | di chuyển |
|---|---|---|---|---|
| 0 | 5 | 1 + 11 = 12 | lớn hơn | right → 4 |
| 0 | 4 | 1 + 8 = 9 | nhỏ hơn | left → 1 |
| 1 | 4 | 3 + 8 = 11 | lớn hơn | right → 3 |
| 1 | 3 | 3 + 6 = 9 | nhỏ hơn | left → 2 |
| 2 | 3 | 4 + 6 = 10 | **bằng** | return True |

Mỗi bước một con trỏ tiến vào ít nhất 1 ô → tối đa n bước → **O(n) time, O(1) space**.

## 4. Bỏ qua phần tử không cần xét

Nhiều bài yêu cầu bỏ qua một số ký tự (dấu câu, khoảng trắng). Quy tắc an toàn: **mỗi vòng chỉ làm một việc** — hoặc bỏ qua bên trái, hoặc bỏ qua bên phải, hoặc so sánh — rồi quay lại kiểm tra `left < right`.

```python
# ví dụ: đếm số cặp đối xứng trùng nhau, chỉ xét chữ số
s = "1a2-2b1"
left, right = 0, len(s) - 1
matches = 0
while left < right:
    if not s[left].isdigit():
        left += 1
    elif not s[right].isdigit():
        right -= 1
    else:
        if s[left] == s[right]:
            matches += 1
        left += 1
        right -= 1
print(matches)   # 2  ('1' với '1', '2' với '2')
```

Vì mỗi vòng đều kiểm tra lại `left < right` nên không bao giờ đọc ra ngoài biên.

## 5. Phương án đơn giản hơn (cũng được chấp nhận)

Tạo chuỗi "sạch" trước rồi mới so sánh: dễ viết đúng hơn nhưng tốn **O(n) bộ nhớ** thêm. Trong phỏng vấn: viết phiên bản đúng trước, sau đó nói "tôi có thể giảm bộ nhớ xuống O(1) bằng two pointers".

## Lỗi hay gặp (off-by-one)

- `right = len(s)` → `s[right]` lỗi IndexError.
- Dùng `while left <= right` khi không cần → so sánh phần tử giữa với chính nó (thường vô hại nhưng thể hiện chưa hiểu điều kiện dừng).
- Trong vòng bỏ qua ký tự, dùng `while` lồng mà quên kiểm tra `left < right` → chạy vượt nhau.
- Quên đổi chữ hoa/thường (`"A" != "a"`).

## Tóm tắt

1. Two pointers: `left = 0`, `right = len - 1`, `while left < right`.
2. Mỗi bước loại bỏ ít nhất một phần tử → O(n).
3. Không tạo bản sao → O(1) bộ nhớ.
4. Invariant: phần bên ngoài [left, right] đã xử lý xong.
5. `isalnum()`, `lower()`, `[::-1]`, `"".join(...)` là các công cụ chuỗi hay dùng.
