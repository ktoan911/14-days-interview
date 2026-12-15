## Mục tiêu hôm nay

Học kỹ thuật **two pointers** (hai con trỏ) đi từ **hai đầu** vào giữa: giải bài trên list/chuỗi trong O(n) mà chỉ tốn O(1) bộ nhớ thêm. Kèm theo là các công cụ **làm sạch chuỗi** hay dùng: `isalnum()`, `lower()`, `join`. Cuối bài ta mổ xẻ bài LeetCode Easy **125. Valid Palindrome**.

## 1. Chuỗi trong Python

```python
s = "Hello, World 7"
print(s[0], s[-1])          # H 7
print(len(s))               # 14
print(s.lower())            # hello, world 7
print("a".isalnum(), "7".isalnum(), ",".isalnum(), " ".isalnum())   # True True False False
print(s[::-1])              # 7 dlroW ,olleH
chars = [c for c in s if c.isalnum()]
print("".join(chars))       # HelloWorld7
```

- `c.isalnum()` → `True` nếu `c` là chữ cái hoặc chữ số; dấu câu, khoảng trắng → `False`.
- `c.lower()` → đổi về chữ thường; chữ số và dấu câu giữ nguyên.
- Chuỗi là **immutable** (không sửa tại chỗ được): `s[::-1]`, `s.lower()`, `"".join(...)` đều tạo **chuỗi mới**, tốn O(n) thời gian và O(n) bộ nhớ.
- Ghép chuỗi bằng `+=` trong vòng lặp có thể tốn O(n²) ở worst case; gom vào list rồi `"".join(list)` một lần là O(n).

## 2. Two pointers từ hai đầu

Đặt `left` ở đầu, `right` ở cuối, rồi **di chuyển dần vào giữa** theo một quy tắc. Mỗi bước, ít nhất một con trỏ nhích vào trong, nên sau tối đa n bước hai con trỏ gặp nhau.

```text
index:   0   1   2   3   4   5
value:   1   3   4   6   8  11
         L                   R
```

```python
# khung (template)
left, right = 0, len(arr) - 1      # right = len - 1, KHÔNG phải len
while left < right:                # dừng khi hai con trỏ gặp nhau
    # so sánh arr[left] và arr[right], quyết định di chuyển con trỏ nào
    left += 1                      # hoặc right -= 1, hoặc cả hai
```

**Invariant** (điều luôn đúng): mọi phần tử **bên ngoài** đoạn `[left, right]` đã được xử lý xong và không cần xem lại. Nói được câu này là giải thích được vì sao thuật toán đúng.

**Khi nào nghĩ tới two pointers từ hai đầu?**

- Dữ liệu **đã sắp xếp** và cần tìm cặp (tổng, hiệu).
- Bài về **đối xứng**: palindrome, đảo ngược tại chỗ.
- Đề yêu cầu **O(1) bộ nhớ thêm** cho bài trên list/chuỗi.

## 3. Ví dụ chi tiết: list đã sắp xếp có cặp nào tổng bằng target?

List **tăng dần**. Nhìn tổng `arr[left] + arr[right]`:

- **nhỏ hơn** target → cần số lớn hơn → `left += 1` (bỏ `arr[left]`: nó cộng với số lớn nhất còn lại vẫn chưa đủ, nên không thể thuộc cặp nào).
- **lớn hơn** target → cần số nhỏ hơn → `right -= 1` (lý luận đối xứng).
- **bằng** → tìm thấy.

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

print(has_pair_sorted([1, 3, 4, 6, 8, 11], 10))   # True
print(has_pair_sorted([1, 3, 4, 6, 8, 11], 2))    # False
```

| left | right | arr[left] + arr[right] | so với 10 | di chuyển |
|---|---|---|---|---|
| 0 | 5 | 1 + 11 = 12 | lớn hơn | right → 4 |
| 0 | 4 | 1 + 8 = 9 | nhỏ hơn | left → 1 |
| 1 | 4 | 3 + 8 = 11 | lớn hơn | right → 3 |
| 1 | 3 | 3 + 6 = 9 | nhỏ hơn | left → 2 |
| 2 | 3 | 4 + 6 = 10 | **bằng** | return True |

Mỗi bước một con trỏ tiến vào một ô → tối đa n bước → **O(n) time, O(1) space**. So với thử mọi cặp O(n²), ta loại được cả một "hàng" cặp chỉ bằng một phép so sánh.

## 4. Bỏ qua phần tử không cần xét

Nhiều bài yêu cầu bỏ qua một số ký tự (dấu câu, khoảng trắng). Quy tắc an toàn: **mỗi vòng chỉ làm một việc** — hoặc bỏ qua bên trái, hoặc bỏ qua bên phải, hoặc so sánh — rồi quay lại kiểm tra `left < right`.

```python
s = "1a2-2b1"                 # chỉ xét chữ số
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
print(matches)   # 2
```

Vì mỗi vòng đều kiểm tra lại `left < right`, con trỏ không bao giờ đi ra ngoài biên hay vượt qua nhau.

## Ví dụ LeetCode: 125. Valid Palindrome (Easy)

[Mở đề trên LeetCode](https://leetcode.com/problems/valid-palindrome/)

### Đề bài nói gì

Cho chuỗi `s`. Hãy đổi mọi chữ hoa thành chữ thường và **bỏ mọi ký tự không phải chữ cái hay chữ số**. Nếu chuỗi còn lại đọc xuôi và đọc ngược giống nhau thì trả `True`, ngược lại `False`. Ràng buộc: độ dài tới 2 × 10⁵, chỉ gồm ký tự ASCII in được. Chuỗi rỗng sau khi làm sạch được coi là palindrome.

- `"A man, a plan, a canal: Panama"` → làm sạch thành `"amanaplanacanalpanama"` → `True`.
- `"race a car"` → `"raceacar"`, đọc ngược là `"racaecar"` → `False`.
- `" "` → làm sạch thành `""` → `True`.

### Nhận diện pattern

- **Palindrome** = so ký tự thứ k từ đầu với ký tự thứ k từ cuối → hai con trỏ từ hai đầu đi vào.
- "Bỏ ký tự không phải chữ/số" → bước **bỏ qua** trong two pointers, dùng `isalnum()`.
- "Không phân biệt hoa thường" → so sánh sau khi `lower()`.

### Cách 1: brute force

Làm sạch chuỗi trước, rồi so với bản đảo ngược:

```python
def is_palindrome_simple(s):
    cleaned = "".join(c.lower() for c in s if c.isalnum())
    return cleaned == cleaned[::-1]

print(is_palindrome_simple("A man, a plan, a canal: Panama"))   # True
print(is_palindrome_simple("race a car"))                       # False
```

Time **O(n)**, space **O(n)** vì tạo hai chuỗi mới (`cleaned` và bản đảo). Cách này **đúng và dễ đọc** — trong phỏng vấn, viết nó trước là hoàn toàn ổn. Câu hỏi tiếp theo thường là: "Bạn có làm được với O(1) bộ nhớ thêm không?" Two pointers trả lời câu đó: so trực tiếp trên chuỗi gốc, không tạo bản sao.

### Cách 2: lời giải tối ưu

```python
class Solution:
    def isPalindrome(self, s: str) -> bool:
        left, right = 0, len(s) - 1
        while left < right:
            if not s[left].isalnum():
                left += 1                       # bỏ qua rác bên trái
            elif not s[right].isalnum():
                right -= 1                      # bỏ qua rác bên phải
            elif s[left].lower() != s[right].lower():
                return False                    # một cặp lệch là đủ kết luận
            else:
                left += 1
                right -= 1
        return True

sol = Solution()
print(sol.isPalindrome("A man, a plan, a canal: Panama"))   # True
print(sol.isPalindrome("race a car"))                       # False
print(sol.isPalindrome(" "))                                # True
print(sol.isPalindrome("0P"))                               # False
print(sol.isPalindrome("ab, c"))                            # False
print(sol.isPalindrome("a, b.A"))                           # True
```

### Vì sao lời giải đúng

**Invariant:** mọi ký tự chữ/số nằm **bên ngoài** `[left, right]` đã được ghép cặp đối xứng và từng cặp đều khớp (không phân biệt hoa thường).

- Bỏ qua ký tự không phải chữ/số không làm sai gì, vì đề bảo bỏ chúng đi.
- Khi cả `s[left]` và `s[right]` đều là chữ/số, chúng chính là ký tự thứ k từ đầu và thứ k từ cuối **của chuỗi đã làm sạch** (mọi chữ/số ở ngoài đã được ghép cặp). Nếu chúng khác nhau thì chuỗi sạch không đối xứng → `False` ngay.
- Vòng lặp dừng khi `left >= right`: phần còn lại có tối đa một ký tự (ký tự giữa), luôn đối xứng với chính nó → `True`.

Chạy từng bước với `s = "a, b.A"` (index: 0 `a`, 1 `,`, 2 khoảng trắng, 3 `b`, 4 `.`, 5 `A`):

| left | right | s[left] | s[right] | hành động |
|---|---|---|---|---|
| 0 | 5 | a | A | khớp (a = a) → left 1, right 4 |
| 1 | 4 | , | . | bên trái không phải chữ/số → left 2 |
| 2 | 4 | (khoảng trắng) | . | bên trái bỏ qua → left 3 |
| 3 | 4 | b | . | bên phải bỏ qua → right 3 |
| 3 | 3 | — | — | left < right sai → return True |

Trường hợp biên: `" "` → vòng đầu bỏ qua khoảng trắng, `left` vượt `right`, trả `True`. `"0P"` → `0` khác `p` → `False` (chú ý chữ số cũng phải so). Chuỗi rỗng → `right = -1`, không vào vòng lặp → `True`.

### Độ phức tạp

- **Time O(n)**: mỗi vòng, ít nhất một con trỏ nhích vào trong một ô, nên tổng số vòng ≤ n.
- **Space O(1)**: chỉ có hai biến index; `s[left].lower()` tạo chuỗi một ký tự, là hằng số.

### Lỗi hay gặp

- `right = len(s)` thay vì `len(s) - 1` → `IndexError`.
- Dùng vòng `while` lồng để bỏ qua ký tự mà quên điều kiện `left < right` trong vòng con → con trỏ chạy vượt nhau hoặc ra ngoài chuỗi.
- Dùng `isalpha()` thay vì `isalnum()` → bỏ mất chữ số (`"0P"` sẽ thành `True` sai).
- Quên `lower()` → `"A"` khác `"a"`.
- Ghép chuỗi sạch bằng `cleaned += c` trong vòng lặp — đúng nhưng kém hiệu quả hơn `"".join(...)`.

### Nói thế nào khi phỏng vấn

> "A simple solution builds a cleaned lowercase string and compares it with its reverse, which is O(n) time but O(n) extra space. To use O(1) extra space, I put one pointer at each end of the original string. If either side is not alphanumeric, I skip it; otherwise I compare the two characters case-insensitively and return false on the first mismatch. Everything outside the two pointers has already been matched, so when the pointers meet the string must be a palindrome. Each step moves at least one pointer, so it is O(n) time."

## Tóm tắt

1. Two pointers từ hai đầu: `left = 0`, `right = len - 1`, `while left < right`.
2. Mỗi bước loại ít nhất một phần tử → O(n) time; không tạo bản sao → O(1) space.
3. Invariant: phần bên ngoài `[left, right]` đã xử lý xong.
4. Bỏ qua ký tự: mỗi vòng chỉ làm một việc, rồi kiểm tra lại `left < right`.
5. Valid Palindrome: làm sạch + đảo chuỗi là O(n) space; two pointers với `isalnum()` và `lower()` là O(1) space.
