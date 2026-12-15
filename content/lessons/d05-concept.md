## Mục tiêu hôm nay

Hiểu **stack** (ngăn xếp, LIFO) và **queue** (hàng đợi, FIFO), biết khi nào dùng `list` và khi nào phải dùng `collections.deque` trong Python, và nhận ra dấu hiệu một bài cần stack. Cuối bài ta mổ xẻ bài LeetCode Easy **20. Valid Parentheses** — bài stack kinh điển nhất.

## 1. Stack — vào sau, ra trước (LIFO)

LIFO = *Last In, First Out*. Hình ảnh: chồng đĩa — đặt đĩa lên trên cùng, lấy đĩa trên cùng ra trước. Hoặc nút **Undo**: thao tác vừa làm sau cùng được hoàn tác đầu tiên.

Trong Python, `list` là một stack tốt, miễn là chỉ thao tác ở **cuối** list:

```python
stack = []
stack.append("A")     # push
stack.append("B")
stack.append("C")
print(stack[-1])      # C
print(stack.pop())    # C
print(stack)          # ['A', 'B']
print(not stack)      # False
```

- `append` (push), `pop()` (lấy đỉnh), `stack[-1]` (peek — xem đỉnh, không lấy ra): đều **O(1)**.
- `not stack` là `True` khi stack rỗng — cách kiểm tra rỗng chuẩn trong Python.
- `[].pop()` gây `IndexError`. Luôn kiểm tra `if stack:` trước khi pop nếu stack có thể rỗng.

## 2. Queue — vào trước, ra trước (FIFO)

FIFO = *First In, First Out*. Hình ảnh: hàng người xếp hàng mua vé — ai đến trước được phục vụ trước.

```python
from collections import deque

q = deque()
q.append("job1")      # vào cuối hàng
q.append("job2")
q.append("job3")
print(q.popleft())    # job1
print(len(q))         # 2
print(q[0])           # job2
```

## 3. list hay deque?

`list` lưu các phần tử liền nhau trong bộ nhớ. Lấy phần tử **đầu** (`pop(0)`) buộc Python dời tất cả phần tử còn lại lên một ô → O(n). `deque` (double-ended queue) được thiết kế để thêm/bớt ở **cả hai đầu** trong O(1).

| Thao tác | list | deque |
|---|---|---|
| thêm/bớt ở cuối: `append`, `pop()` | O(1) | O(1) |
| bớt ở đầu: `pop(0)` / `popleft()` | **O(n)** | O(1) |
| thêm ở đầu: `insert(0, x)` / `appendleft(x)` | **O(n)** | O(1) |
| đọc giữa: `x[i]` | O(1) | O(n) ở giữa, O(1) ở hai đầu |

Quy tắc: **stack → list**; **queue → deque**. Dùng `list.pop(0)` làm queue với n phần tử sẽ tốn O(n²) tổng cộng.

Ví dụ queue: mô phỏng máy in xử lý lần lượt, mỗi lượt in tối đa 2 trang rồi đưa tài liệu chưa xong về **cuối hàng**:

```python
from collections import deque

def print_order(docs):
    q = deque(docs)                # mỗi phần tử: (tên, số trang)
    finished = []
    while q:
        name, pages = q.popleft()
        if pages <= 2:
            finished.append(name)
        else:
            q.append((name, pages - 2))   # chưa xong -> xếp lại cuối hàng
    return finished

print(print_order([("A", 3), ("B", 1), ("C", 5)]))   # ['B', 'A', 'C']
```

## 4. Khi nào nghĩ tới stack?

- Có cặp **mở/đóng**, **bắt đầu/kết thúc** lồng nhau: ngoặc, thẻ HTML, hàm gọi hàm.
- Cần xử lý **phần tử mới nhất chưa hoàn tất** trước (undo, quay lui).
- Phải "nhớ tạm" một giá trị rồi dùng khi gặp phần tử sau.

## 5. Ví dụ chi tiết: tính biểu thức hậu tố (Reverse Polish Notation)

Biểu thức `["2", "3", "+", "4", "*"]` nghĩa là `(2 + 3) * 4 = 20`. Quy tắc: gặp **số** thì cất vào stack; gặp **phép toán** thì lấy **hai số trên cùng** ra, tính, rồi cất kết quả lại.

```python
def eval_rpn(tokens):
    stack = []
    for t in tokens:
        if t in {"+", "-", "*"}:
            right = stack.pop()      # số trên cùng là toán hạng BÊN PHẢI
            left = stack.pop()
            if t == "+":
                stack.append(left + right)
            elif t == "-":
                stack.append(left - right)
            else:
                stack.append(left * right)
        else:
            stack.append(int(t))
    return stack[-1]

print(eval_rpn(["2", "3", "+", "4", "*"]))   # 20
print(eval_rpn(["10", "4", "-"]))            # 6
```

| token | hành động | stack sau đó |
|---|---|---|
| "2" | push 2 | [2] |
| "3" | push 3 | [2, 3] |
| "+" | pop 3, pop 2, push 2 + 3 | [5] |
| "4" | push 4 | [5, 4] |
| "*" | pop 4, pop 5, push 5 × 4 | [20] |

**Stack đang giữ gì?** Các giá trị **đã tính xong nhưng chưa được dùng**. "Tại mỗi thời điểm stack đang giữ gì?" là câu phỏng vấn viên rất hay hỏi — trả lời được câu này là hiểu thuật toán.

**Ba câu hỏi luôn tự hỏi khi dùng stack:**

1. **Push cái gì?** (giá trị, ký tự, index?)
2. **Khi nào pop?** Có thể pop khi stack rỗng không → xử lý thế nào?
3. **Hết input thì stack phải ở trạng thái nào?** (rỗng? còn đúng 1 phần tử?)

Câu 2 và 3 là nơi sinh ra hầu hết bug với stack.

## Ví dụ LeetCode: 20. Valid Parentheses (Easy)

[Mở đề trên LeetCode](https://leetcode.com/problems/valid-parentheses/)

### Đề bài nói gì

Cho chuỗi `s` chỉ gồm sáu ký tự `( ) [ ] { }`. Chuỗi **hợp lệ** khi: mỗi ngoặc mở được đóng bởi ngoặc **cùng loại**, ngoặc được đóng **theo đúng thứ tự** (mở sau thì đóng trước), và mỗi ngoặc đóng đều có ngoặc mở tương ứng. Độ dài tới 10⁴.

- `"()[]{}"` → `True`.
- `"{[()]}"` → `True` (lồng nhau đúng thứ tự).
- `"([)]"` → `False` (`[` mở sau nhưng `)` lại đóng trước nó).
- `"(]"` → `False`.

### Nhận diện pattern

- Cặp **mở/đóng lồng nhau** → stack.
- "Mở sau thì đóng trước" chính là LIFO: ngoặc đóng gặp được phải khớp với ngoặc mở **gần nhất chưa được đóng** — đúng là đỉnh stack.
- Chỉ **đếm** số ngoặc mở/đóng là không đủ: `"([)]"` có số lượng cân bằng nhưng sai thứ tự.

### Cách 1: brute force

Một cặp hợp lệ trong cùng luôn có dạng `()`, `[]` hoặc `{}` đứng sát nhau. Xóa chúng lặp đi lặp lại; chuỗi hợp lệ khi và chỉ khi cuối cùng rỗng:

```python
def is_valid_slow(s):
    while "()" in s or "[]" in s or "{}" in s:
        s = s.replace("()", "").replace("[]", "").replace("{}", "")
    return s == ""

print(is_valid_slow("{[()]}"))   # True
print(is_valid_slow("([)]"))     # False
```

Mỗi vòng `while` quét và tạo lại chuỗi O(n), và với chuỗi lồng sâu như `"((((...))))"` mỗi vòng chỉ xóa được một cặp → tới n/2 vòng → **O(n²)**. Lãng phí ở chỗ ta quét lại cả chuỗi chỉ để tìm "ngoặc mở gần nhất" — thứ mà stack giữ sẵn ở đỉnh.

### Cách 2: lời giải tối ưu

```python
class Solution:
    def isValid(self, s: str) -> bool:
        opening_of = {")": "(", "]": "[", "}": "{"}   # ngoặc đóng -> ngoặc mở tương ứng
        stack = []
        for ch in s:
            if ch in opening_of:                       # ch là ngoặc đóng
                if not stack or stack[-1] != opening_of[ch]:
                    return False
                stack.pop()
            else:                                      # ch là ngoặc mở
                stack.append(ch)
        return not stack                               # còn ngoặc mở chưa đóng -> sai

sol = Solution()
print(sol.isValid("()[]{}"))   # True
print(sol.isValid("{[()]}"))   # True
print(sol.isValid("([)]"))     # False
print(sol.isValid("(]"))       # False
print(sol.isValid("]"))        # False
print(sol.isValid("(("))       # False
```

### Vì sao lời giải đúng

**Invariant:** stack chứa các ngoặc mở **chưa được đóng**, theo đúng thứ tự xuất hiện; đỉnh stack là ngoặc mở **gần nhất** chưa đóng.

- Gặp ngoặc đóng: theo luật "mở sau đóng trước", nó **bắt buộc** phải đóng ngoặc mở gần nhất chưa đóng, tức đỉnh stack. Stack rỗng (không có gì để đóng) hoặc đỉnh khác loại → chuỗi chắc chắn sai, return `False` ngay.
- Khớp thì pop: cặp đó đã hoàn tất, ngoặc mở bên dưới trở thành "gần nhất chưa đóng".
- Hết chuỗi: nếu stack còn phần tử, có ngoặc mở không bao giờ được đóng → `False`. Stack rỗng → mọi ngoặc đều đã ghép đúng cặp → `True`.

Chạy từng bước với `"{[()]}"` và `"([)]"`:

| chuỗi | ch | loại | đỉnh stack | hành động | stack sau |
|---|---|---|---|---|---|
| {[()]} | { | mở | — | push | [{] |
| {[()]} | [ | mở | { | push | [{, [] |
| {[()]} | ( | mở | [ | push | [{, [, (] |
| {[()]} | ) | đóng | ( | khớp, pop | [{, [] |
| {[()]} | ] | đóng | [ | khớp, pop | [{] |
| {[()]} | } | đóng | { | khớp, pop | [] → True |
| ([)] | ( | mở | — | push | [(] |
| ([)] | [ | mở | ( | push | [(, [] |
| ([)] | ) | đóng | [ | **không khớp** | return False |

Trường hợp biên: `"]"` → gặp ngoặc đóng khi stack rỗng → `False` (không pop khi rỗng nên không lỗi). `"(("` → hết chuỗi stack còn 2 phần tử → `False`. Chuỗi độ dài lẻ không bao giờ hợp lệ — có thể thêm `if len(s) % 2: return False` để dừng sớm.

### Độ phức tạp

- **Time O(n)**: mỗi ký tự được push tối đa một lần và pop tối đa một lần, mỗi thao tác O(1).
- **Space O(n)**: worst case toàn ngoặc mở, stack chứa cả n ký tự.

### Lỗi hay gặp

- Pop hoặc đọc `stack[-1]` khi stack rỗng → `IndexError` với input như `"]"`.
- Quên kiểm tra stack rỗng **sau** vòng lặp → `"(("` bị coi là hợp lệ.
- Chỉ dùng bộ đếm thay vì stack → không phân biệt được `"([)]"` và `"([])"`.
- Dict ánh xạ ngược chiều (mở → đóng) rồi tra nhầm chiều khi gặp ngoặc đóng.

### Nói thế nào khi phỏng vấn

> "Brackets must close in the reverse order they were opened, which is exactly last-in, first-out, so I use a stack. I scan the string and push every opening bracket. For a closing bracket, the top of the stack must be the matching opening bracket; if the stack is empty or the top does not match, I return false, otherwise I pop. At the end, the string is valid only if the stack is empty, meaning every opening bracket was closed. Each character is pushed and popped at most once, so it is O(n) time and O(n) space."

## Tóm tắt

1. Stack = LIFO, dùng list: `append`, `pop()`, `[-1]`, `if stack`.
2. Queue = FIFO, dùng `deque`: `append`, `popleft()`; không dùng `list.pop(0)` (O(n)).
3. Stack giữ những thứ "đang chờ" được hoàn tất; đỉnh là thứ mới nhất.
4. Ba câu hỏi: push gì, pop khi nào (rỗng thì sao), cuối cùng stack còn gì.
5. Valid Parentheses: ngoặc đóng phải khớp đỉnh stack, cuối cùng stack rỗng; O(n) time, O(n) space.
