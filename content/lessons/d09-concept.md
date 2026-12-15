## Mục tiêu hôm nay

Hiểu **linked list** (danh sách liên kết): các node nối với nhau bằng tham chiếu `next`. Kỹ năng quan trọng nhất là **đổi mũi tên mà không làm mất phần còn lại của danh sách**, và luôn **vẽ con trỏ ra giấy**. Bài LeetCode Easy mổ xẻ hôm nay: **206. Reverse Linked List** — bài linked list được hỏi nhiều nhất.

## 1. Node, next, head, None

Một node gồm hai phần: **giá trị** (`val`) và **tham chiếu tới node kế tiếp** (`next`). Node cuối có `next = None`. Biến `head` giữ node đầu tiên; danh sách rỗng thì `head is None`.

```text
head
 │
 ▼
[1|•]──▶[2|•]──▶[3|•]──▶ None
```

LeetCode dùng class `ListNode` như dưới. Hai hàm phụ `build` và `to_list` giúp tạo danh sách từ list Python và in ra cho dễ đọc (chỉ là helper để thử code, không phải một phần của lời giải).

```python
class ListNode:
    def __init__(self, val=0, next=None):
        self.val = val
        self.next = next

def build(values):
    head = None
    for v in reversed(values):      # xây từ cuối lên: node mới trỏ vào head cũ
        head = ListNode(v, head)
    return head

def to_list(head):
    out = []
    node = head
    while node is not None:         # khung duyệt chuẩn
        out.append(node.val)
        node = node.next
    return out

head = build([1, 2, 3])
print(to_list(head))        # [1, 2, 3]
print(head.next.val)        # 2
print(to_list(build([])))   # []
```

## 2. Big O của các thao tác

| Thao tác | Python list | Linked list |
|---|---|---|
| Truy cập phần tử thứ k | O(1) | O(k) — phải đi qua k node |
| Chèn / xóa ở đầu | O(n) — dời mọi phần tử | O(1) — đổi một mũi tên |
| Chèn / xóa sau một node đang cầm | O(n) | O(1) |
| Tìm một giá trị | O(n) | O(n) |

Linked list không có index. Bù lại, chèn/xóa khi đã đứng ở đúng chỗ chỉ là đổi vài mũi tên.

## 3. Tham chiếu (reference) chứ không phải bản sao (copy)

Trong Python, `a = b` với object **không copy** node — cả hai tên cùng trỏ vào **một** node. Sửa qua tên này thì nhìn thấy qua tên kia.

```python
a = build([1, 2, 3])
b = a                    # b và a cùng trỏ vào node 1
b.val = 99
print(a.val)             # 99
print(a is b)            # True
c = ListNode(99)
print(a.val == c.val, a is c)   # True False
```

Hệ quả: `node = node.next` chỉ **dời nhãn** `node` sang node kế, không sửa danh sách. Còn `node.next = ...` mới **thật sự đổi mũi tên** trong danh sách.

## 4. Đổi mũi tên: quy tắc "lưu trước, ghi đè sau"

Xóa node đứng sau `prev`:

```python
head = build([3, 5, 8])
prev = head                     # node 3
prev.next = prev.next.next      # bỏ qua node 5
print(to_list(head))            # [3, 8]
```

**Quy tắc vàng:** trước khi ghi đè `x.next`, hãy hỏi *"phần sau `x` còn ai giữ không?"*. Nếu không, lưu vào biến tạm trước, nếu không phần đó sẽ **mất vĩnh viễn** (không còn đường đi tới).

## 5. Vẽ con trỏ

Với mọi bài linked list: vẽ 3 node, dán nhãn các biến (`prev`, `curr`, `nxt`) lên node chúng đang trỏ, rồi sau **mỗi dòng code** vẽ lại mũi tên. Edge cases luôn thử: danh sách rỗng, 1 node, 2 node.

Nhận diện pattern: đề cho `ListNode`, `head`, `next`; yêu cầu đảo, xóa, chèn, ghép, tìm node giữa... mà không được dùng index.

## Ví dụ LeetCode: 206. Reverse Linked List (Easy)

[Mở đề trên LeetCode](https://leetcode.com/problems/reverse-linked-list/)

### Đề bài nói gì

Cho `head` của một singly linked list (có thể rỗng, tối đa 5000 node). Đảo ngược chiều mọi mũi tên và trả về **head mới**.

- `1 → 2 → 3 → 4 → 5` → `5 → 4 → 3 → 2 → 1` (trả về node 5).
- Danh sách rỗng → trả `None`.

### Nhận diện pattern

- Đầu vào là `ListNode`/`head` → thao tác con trỏ trên linked list.
- "Đảo ngược" = mỗi node phải trỏ về node **đứng trước** nó. Nhưng singly linked list không có mũi tên ngược → ta phải **tự nhớ** node trước bằng một biến `prev` khi đi dọc danh sách.
- Mỗi lần đổi `curr.next` ta làm mất đường tới phần sau → cần biến tạm `nxt` (quy tắc mục 4).

### Cách 1: brute force

Đọc mọi giá trị vào list Python, rồi tạo danh sách mới theo thứ tự ngược.

```python
def reverse_copy(head):
    values = to_list(head)
    return build(values[::-1])

print(to_list(reverse_copy(build([1, 2, 3]))))   # [3, 2, 1]
```

Time O(n) nhưng **space O(n)** và tạo node mới thay vì đảo danh sách gốc. Người phỏng vấn gần như luôn muốn đảo **tại chỗ** với O(1) bộ nhớ thêm.

### Cách 2: lời giải tối ưu

```python
class Solution:
    def reverseList(self, head):
        prev = None                 # phần đã đảo (lúc đầu rỗng)
        curr = head                 # node đang xử lý
        while curr is not None:
            nxt = curr.next         # 1) lưu phần còn lại
            curr.next = prev        # 2) đảo mũi tên của curr
            prev = curr             # 3) phần đã đảo giờ bắt đầu ở curr
            curr = nxt              # 4) đi tiếp sang phần chưa đảo
        return prev                 # prev là head mới

s = Solution()
print(to_list(s.reverseList(build([1, 2, 3, 4, 5]))))   # [5, 4, 3, 2, 1]
print(to_list(s.reverseList(build([1, 2]))))            # [2, 1]
print(to_list(s.reverseList(build([7]))))               # [7]
print(s.reverseList(None))                              # None
```

Bản đệ quy (biết để nói, không bắt buộc): đảo phần sau `head` trước, rồi cho node kế trỏ ngược về `head`. Tốn **O(n) call stack**, và với 5000 node vẫn chạy được nhưng danh sách quá dài có thể gặp `RecursionError` trong Python.

```python
def reverse_rec(head):
    if head is None or head.next is None:
        return head
    new_head = reverse_rec(head.next)   # đảo phần sau
    head.next.next = head               # node kế trỏ ngược về head
    head.next = None                    # head giờ là node cuối
    return new_head

print(to_list(reverse_rec(build([1, 2, 3]))))   # [3, 2, 1]
```

### Vì sao lời giải đúng

**Bất biến:** ở đầu mỗi vòng lặp, danh sách bị tách thành hai mảnh rời nhau:

- `prev` là head của phần **đã đảo** (gồm các node đã đi qua, theo thứ tự ngược);
- `curr` là head của phần **chưa đảo** (vẫn đúng chiều cũ).

Mỗi vòng chuyển đúng một node (`curr`) từ mảnh "chưa đảo" sang đầu mảnh "đã đảo". Nhờ lưu `nxt` **trước** khi ghi đè `curr.next`, ta không bao giờ mất mảnh chưa đảo. Khi `curr is None`, mảnh chưa đảo rỗng → `prev` giữ toàn bộ danh sách đã đảo.

Trace với `1 → 2 → 3` (trạng thái **cuối** mỗi vòng):

| vòng | nxt | đổi mũi tên | prev (đã đảo) | curr (chưa đảo) |
|---|---|---|---|---|
| bắt đầu | — | — | None | 1 → 2 → 3 |
| 1 | 2 | 1 → None | 1 | 2 → 3 |
| 2 | 3 | 2 → 1 | 2 → 1 | 3 |
| 3 | None | 3 → 2 | 3 → 2 → 1 | None |

Edge cases: `head is None` → vòng lặp không chạy, trả `prev = None`. Một node → một vòng, node đó trỏ về `None` và được trả về.

### Độ phức tạp

- **Time O(n):** mỗi node được xử lý đúng một lần, mỗi lần O(1).
- **Space O(1):** chỉ ba biến `prev`, `curr`, `nxt`; không tạo node mới.

### Lỗi hay gặp

- Gán `curr.next = prev` trước khi lưu `nxt` → mất toàn bộ phần sau.
- Trả về `head` (giờ là node cuối) thay vì `prev`.
- Quên rằng node đầu cũ phải trỏ về `None` → tạo vòng (cycle) giữa node 1 và node 2 (hay gặp trong bản đệ quy nếu thiếu `head.next = None`).
- Viết điều kiện `while curr.next is not None` → bỏ sót node cuối và lỗi với danh sách rỗng.

### Nói thế nào khi phỏng vấn

> I walk through the list once with two pointers: prev, the head of the part that is already reversed, and curr, the head of the part that is not reversed yet. For each node I first save curr.next, then point curr.next back to prev, and then move both pointers one step forward. Saving the next node before overwriting the pointer is what keeps the rest of the list reachable. When curr becomes None, prev is the new head. This is O(n) time and O(1) extra space; a recursive version also works but uses O(n) stack space.

Sau khi đọc, tự làm lại bài trên LeetCode mà không nhìn lời giải — và vẽ trace ra giấy trước.

## Tóm tắt

1. Node = `val` + `next`; danh sách kết thúc ở `None`; `head is None` là danh sách rỗng.
2. Gán biến là chia sẻ tham chiếu, không copy; `node = node.next` dời nhãn, `node.next = ...` đổi mũi tên.
3. Trước khi ghi đè `next`, lưu phần còn lại vào biến tạm.
4. Đảo danh sách: `prev`, `curr`, `nxt` — O(n) time, O(1) space; trả về `prev`.
5. Luôn vẽ con trỏ và thử rỗng / 1 node / 2 node.
