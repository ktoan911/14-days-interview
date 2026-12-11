## Mục tiêu hôm nay

Hiểu **linked list** (danh sách liên kết): các node nối với nhau bằng tham chiếu `next`. Tập trung vào kỹ năng quan trọng nhất: **đổi mũi tên mà không làm mất phần còn lại của danh sách**.

## 1. Node và danh sách

```python
class Node:
    def __init__(self, value, next=None):
        self.value = value
        self.next = next       # tham chiếu tới node kế tiếp, hoặc None

# Tạo danh sách 5 -> 8 -> 1 -> None (xây từ cuối lên)
head = Node(5, Node(8, Node(1)))
```

```text
head
 │
 ▼
[5|•]──▶[8|•]──▶[1|•]──▶ None
```

- `head` là node đầu; danh sách rỗng thì `head is None`.
- Khác list Python: **không truy cập theo index** được. Muốn tới node thứ k phải đi qua k node → O(k).

## 2. Duyệt danh sách (traversal)

```python
def to_python_list(head):
    out = []
    node = head
    while node is not None:     # dừng khi đi qua node cuối
        out.append(node.value)
        node = node.next        # bước sang node kế
    return out

print(to_python_list(head))     # [5, 8, 1]
```

Khung `while node is not None: ...; node = node.next` dùng trong gần như mọi bài linked list.

## 3. Đổi mũi tên — ví dụ chèn và xóa

**Chèn vào đầu** (O(1)):

```python
head = Node(3, head)            # 3 -> 5 -> 8 -> 1
```

**Xóa node đứng sau `prev`:**

```python
prev = head                     # node 3
prev.next = prev.next.next      # bỏ qua node 5: 3 -> 8 -> 1
print(to_python_list(head))     # [3, 8, 1]
```

Node 5 vẫn tồn tại trong bộ nhớ nếu còn biến nào trỏ tới nó, nhưng **không còn đi tới được từ head**.

**Quy tắc vàng:** trước khi ghi đè `x.next`, hãy tự hỏi *"phần sau `x` còn ai giữ không?"*. Nếu không, lưu nó vào một biến tạm trước:

```python
# khung (template)
after = x.next      # giữ lại phần còn lại
x.next = something_else
# ... vẫn đi tiếp được nhờ `after`
```

## 4. Ví dụ chi tiết: tìm node ở giữa (fast & slow)

(Giống LeetCode 876.) Trả về node giữa; nếu có hai node giữa, trả node thứ hai.

Ý tưởng: con trỏ `slow` đi 1 bước, `fast` đi 2 bước. Khi `fast` tới cuối, `slow` ở giữa.

```python
def middle(head):
    slow = fast = head
    while fast is not None and fast.next is not None:
        slow = slow.next
        fast = fast.next.next
    return slow

lst = Node(1, Node(2, Node(3, Node(4, Node(5)))))
print(middle(lst).value)        # 3
lst = Node(1, Node(2, Node(3, Node(4))))
print(middle(lst).value)        # 3
```

Chạy từng bước với `1 → 2 → 3 → 4 → 5`:

| vòng | slow | fast | điều kiện tiếp tục |
|---|---|---|---|
| bắt đầu | 1 | 1 | fast và fast.next tồn tại |
| 1 | 2 | 3 | có |
| 2 | 3 | 5 | fast.next là None → dừng |

Kết quả node 3. Time O(n), space O(1).

**Chú ý điều kiện:** phải kiểm tra `fast is not None` **trước** `fast.next is not None`, nếu không sẽ lỗi `AttributeError: 'NoneType' object has no attribute 'next'`.

## 5. Dry run bằng hình là bắt buộc

Với bài linked list, hãy vẽ 3 node và các biến (`prev`, `current`, `after`…) dưới dạng nhãn dán, rồi sau **mỗi dòng code** vẽ lại mũi tên. Hôm nay bài code yêu cầu **đảo ngược** danh sách: hãy tự nghĩ xem cần bao nhiêu biến tạm và đổi mũi tên theo thứ tự nào để không mất phần chưa duyệt.

## 6. Edge cases luôn thử

- Danh sách rỗng (`head is None`).
- Một node.
- Hai node.
- Giá trị trùng ở các node khác nhau (node khác nhau dù value giống nhau).

## Lỗi hay gặp

- Ghi đè `next` trước khi lưu phần còn lại → mất danh sách.
- Quên cập nhật `head` khi node đầu thay đổi → trả về head cũ.
- Tạo vòng (cycle) ngoài ý muốn: node cuối mới vẫn trỏ ngược vào danh sách.
- Truy cập `.next` của `None`.

## Tóm tắt

1. Node = value + next; danh sách kết thúc ở `None`.
2. Duyệt: `while node is not None: node = node.next`.
3. Đổi mũi tên: lưu phần còn lại vào biến tạm trước.
4. Fast/slow tìm node giữa trong O(n), O(1).
5. Vẽ hình, thử rỗng / 1 node / 2 node.
