## Mục tiêu hôm nay

Hiểu **stack** (ngăn xếp, LIFO) và **queue** (hàng đợi, FIFO), biết dùng `list` và `collections.deque` trong Python, và nhận ra khi nào một bài cần stack.

## 1. Stack — vào sau, ra trước (LIFO)

Hình ảnh: chồng đĩa. Đặt đĩa lên trên cùng, lấy đĩa trên cùng ra trước. Hoặc nút **Undo**: thao tác vừa làm sau cùng được hoàn tác đầu tiên.

```python
stack = []
stack.append("A")     # push
stack.append("B")
stack.append("C")
print(stack[-1])      # "C" -> xem đỉnh (peek), không lấy ra
print(stack.pop())    # "C" -> lấy đỉnh ra
print(stack)          # ['A', 'B']
print(len(stack) == 0, not stack)   # cách kiểm tra rỗng: `not stack` là True khi rỗng
```

`append` và `pop()` ở **cuối** list đều O(1).

**Cẩn thận:** `[].pop()` gây `IndexError`. Luôn kiểm tra `if stack:` trước khi pop khi stack có thể rỗng.

## 2. Queue — vào trước, ra trước (FIFO)

Hình ảnh: hàng người xếp hàng. Ai đến trước được phục vụ trước.

```python
from collections import deque
q = deque()
q.append("job1")      # vào cuối hàng
q.append("job2")
print(q.popleft())    # "job1" -> người đầu hàng ra trước, O(1)
print(q)              # deque(['job2'])
```

Đừng dùng `list.pop(0)` làm queue: mỗi lần phải dời mọi phần tử còn lại → **O(n)**.

## 3. Khi nào nghĩ tới stack?

- Cần xử lý **phần tử mới nhất chưa hoàn tất** trước (cấu trúc lồng nhau, undo, quay lui).
- Có cặp "mở/đóng", "bắt đầu/kết thúc".
- Phải "nhớ tạm" rồi xử lý khi gặp phần tử sau.

## 4. Ví dụ chi tiết: tính biểu thức hậu tố (Reverse Polish Notation)

(Giống LeetCode 150.) Biểu thức `["2", "3", "+", "4", "*"]` nghĩa là `(2 + 3) * 4 = 20`. Quy tắc: gặp **số** thì cất vào stack; gặp **phép toán** thì lấy **hai số trên cùng** ra, tính, rồi cất kết quả lại.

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

Chạy từng bước với `["2", "3", "+", "4", "*"]`:

| token | hành động | stack sau đó |
|---|---|---|
| "2" | push 2 | [2] |
| "3" | push 3 | [2, 3] |
| "+" | pop 3, pop 2, push 2+3 | [5] |
| "4" | push 4 | [5, 4] |
| "*" | pop 4, pop 5, push 5*4 | [20] |

**Stack đang giữ gì?** Các giá trị **đã tính xong nhưng chưa được dùng**. Câu hỏi "stack đang giữ gì tại mỗi thời điểm" là câu phỏng vấn viên rất hay hỏi.

Độ phức tạp: mỗi token push/pop hằng số lần → **O(n) time**, stack tối đa n phần tử → **O(n) space**.

## 5. Ba câu hỏi luôn tự hỏi khi dùng stack

1. **Push cái gì?** (giá trị, ký tự, index?)
2. **Khi nào pop?** Có thể pop khi stack rỗng không → xử lý thế nào?
3. **Hết input thì stack phải ở trạng thái nào?** (rỗng? còn đúng 1 phần tử?)

Câu 2 và 3 là nơi sinh ra hầu hết bug với stack.

## 6. Dict ánh xạ cặp

Khi có các cặp tương ứng, dùng dict cho gọn thay vì nhiều `if`:

```python
closing_of = {"<": ">", "«": "»"}
print(closing_of["<"])   # ">"
```

## Lỗi hay gặp

- Pop khi stack rỗng.
- Lấy nhầm thứ tự toán hạng (`left - right` vs `right - left`).
- Quên kiểm tra trạng thái stack sau vòng lặp.
- Chỉ **đếm** số lượng thay vì dùng stack khi bài cần **thứ tự lồng nhau** (đếm không phân biệt được `([)]` với `([])`).

## Tóm tắt

1. Stack = LIFO, dùng list: `append`, `pop()`, `[-1]`, `if stack`.
2. Queue = FIFO, dùng `deque`: `append`, `popleft()`.
3. Stack giữ những thứ "đang chờ" được xử lý.
4. Ba câu hỏi: push gì, pop khi nào (rỗng?), cuối cùng còn gì.
5. Thường O(n) time, O(n) space.
