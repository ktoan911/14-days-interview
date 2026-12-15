## Mục tiêu hôm nay

Học cách **thiết kế một cấu trúc dữ liệu từ những cấu trúc khác** — dạng câu hỏi "implement X using Y" rất hay gặp — và cách nói về **amortized analysis** (độ phức tạp trung bình trên một chuỗi thao tác). Ví dụ trung tâm: dựng **queue từ hai stack**. Bài LeetCode Easy mổ xẻ hôm nay: **232. Implement Queue using Stacks**.

## 1. Nhắc lại: stack và queue

| | Stack (ngăn xếp) | Queue (hàng đợi) |
|---|---|---|
| Nguyên tắc | **LIFO** — vào sau, ra trước | **FIFO** — vào trước, ra trước |
| Hình dung | chồng đĩa: chỉ lấy đĩa trên cùng | hàng người xếp mua vé |
| Thêm | `push` vào đỉnh | `push` / enqueue vào **cuối** |
| Lấy | `pop` từ đỉnh | `pop` / dequeue từ **đầu** |
| Trong Python | `list`: `append`, `pop()` — O(1) | `collections.deque`: `append`, `popleft()` — O(1) |

```python
stack = []
for x in [1, 2, 3]:
    stack.append(x)
print(stack.pop())      # 3

from collections import deque
queue = deque()
for x in [1, 2, 3]:
    queue.append(x)
print(queue.popleft())  # 1
```

Lưu ý: `list.pop(0)` cũng lấy phần tử đầu, nhưng tốn **O(n)** vì mọi phần tử phía sau phải dời sang trái một ô. Dùng list làm queue là một lỗi hay gặp.

## 2. Thiết kế cấu trúc dữ liệu từ cấu trúc khác

Đề dạng "implement X using only Y" kiểm tra xem bạn có hiểu **thao tác nào rẻ, thao tác nào đắt** của Y không. Cách tiếp cận chung:

1. Liệt kê các thao tác X cần và thao tác Y được phép (ví dụ stack chỉ có: push lên đỉnh, xem/lấy đỉnh, kiểm tra rỗng, đếm size).
2. Tìm **một phép biến đổi** giữa hai thứ tự. Mấu chốt hôm nay: **đổ một stack sang stack khác sẽ đảo ngược thứ tự**.
3. Quyết định lúc nào làm việc đắt (lười — chỉ làm khi cần — thường là cách tốt nhất).
4. Phân tích độ phức tạp: worst case của **một** thao tác và amortized trên **cả chuỗi** thao tác.

```python
a = [1, 2, 3]          # đỉnh là 3
b = []
while a:
    b.append(a.pop())  # đổ từng phần tử
print(b)               # [3, 2, 1]
print(b[-1])           # 1
```

Sau khi đổ, đỉnh của `b` là **phần tử vào đầu tiên** (1) — đúng phần tử queue cần lấy ra trước. Hai lần đảo ngược (LIFO rồi LIFO) cho ra FIFO.

## 3. Amortized analysis là gì?

**Worst case của một thao tác** trả lời: "lần gọi tệ nhất tốn bao nhiêu?". **Amortized** trả lời: "chia đều tổng chi phí của **m thao tác liên tiếp** cho m, mỗi thao tác tốn bao nhiêu?".

Ví dụ quen thuộc: `list.append` của Python. Thỉnh thoảng list hết chỗ, Python cấp vùng nhớ lớn hơn và chép **toàn bộ** phần tử sang — lần đó tốn O(n). Nhưng vì mỗi lần cấp lại thì sức chứa tăng theo **tỉ lệ**, những lần chép đắt rất hiếm; tổng chi phí của n lần append vẫn là O(n) → **amortized O(1)** mỗi lần.

Cách lập luận đơn giản nhất là **đếm xem mỗi phần tử bị "đụng" bao nhiêu lần trong cả đời của nó**. Nếu mỗi phần tử chỉ bị đụng một số hằng lần, thì m thao tác tốn O(m) tổng cộng, tức O(1) amortized — dù có một vài thao tác đơn lẻ rất đắt.

Amortized **khác** average case: average case giả định input ngẫu nhiên; amortized là **bảo đảm** cho mọi chuỗi thao tác, không cần may mắn.

Nhận diện pattern: đề nói **"implement ... using ..."**, **"design a class with methods ..."**, hoặc hỏi "each operation in amortized O(1)" → nghĩ tới việc kết hợp cấu trúc có sẵn và làm việc đắt một cách **lười**, rồi chứng minh bằng cách đếm số lần mỗi phần tử bị di chuyển.

## Ví dụ LeetCode: 232. Implement Queue using Stacks (Easy)

[Mở đề trên LeetCode](https://leetcode.com/problems/implement-queue-using-stacks/)

### Đề bài nói gì

Viết class `MyQueue` hoạt động như một queue FIFO, nhưng bên trong **chỉ được dùng stack** với các thao tác chuẩn: push lên đỉnh, xem/lấy phần tử ở đỉnh, lấy size, kiểm tra rỗng. Các method:

- `push(x)`: thêm x vào cuối queue.
- `pop()`: lấy ra và trả về phần tử ở đầu queue.
- `peek()`: trả về phần tử ở đầu queue (không lấy ra).
- `empty()`: queue rỗng thì `True`.

Đề bảo đảm `pop`/`peek` chỉ được gọi khi queue không rỗng; tối đa 100 lần gọi. Follow-up: mỗi thao tác **amortized O(1)**.

Ví dụ: push 1, push 2, peek → 1, pop → 1, empty → False.

### Nhận diện pattern

- "implement queue **using stacks**" → bài thiết kế; thao tác rẻ của stack là ở **đỉnh**, còn queue cần lấy ở **đáy** (phần tử cũ nhất).
- Đổ stack này sang stack kia thì đảo thứ tự → phần tử cũ nhất lên đỉnh (mục 2).
- Follow-up "amortized O(1)" → gợi ý: không đổ qua đổ lại mỗi lần, mà đổ **lười** và chứng minh mỗi phần tử chỉ bị đổ một lần.

### Cách 1: brute force

Một stack chính `s` (đáy là phần tử cũ nhất). Mỗi lần `pop`: đổ hết sang stack phụ, lấy đỉnh, rồi đổ ngược lại.

```python
class MyQueueSlow:
    def __init__(self):
        self.s = []

    def push(self, x: int) -> None:
        self.s.append(x)

    def pop(self) -> int:
        tmp = []
        while self.s:
            tmp.append(self.s.pop())   # đổ sang: phần tử cũ nhất lên đỉnh tmp
        front = tmp.pop()
        while tmp:
            self.s.append(tmp.pop())   # đổ ngược lại
        return front

q = MyQueueSlow()
q.push(1)
q.push(2)
q.push(3)
print(q.pop(), q.pop())   # 1 2
```

Đúng, nhưng **mỗi** `pop` tốn O(n): n phần tử bị đổ đi rồi đổ về. Gọi `pop` n lần → O(n²). Lãng phí ở chỗ: ngay sau khi đổ sang `tmp`, thứ tự trong `tmp` đã **đúng thứ tự queue** — ta lại phá nó đi.

### Cách 2: lời giải tối ưu

Hai stack: `inbox` nhận phần tử mới, `outbox` giữ phần tử theo thứ tự lấy ra (đỉnh là phần tử cũ nhất). **Chỉ đổ `inbox` sang `outbox` khi `outbox` rỗng.**

```python
class MyQueue:
    def __init__(self):
        self.inbox = []    # push vào đây
        self.outbox = []   # pop / peek từ đây; đỉnh = phần tử cũ nhất

    def push(self, x: int) -> None:
        self.inbox.append(x)

    def _move(self) -> None:
        if not self.outbox:                 # chỉ đổ khi outbox rỗng
            while self.inbox:
                self.outbox.append(self.inbox.pop())

    def pop(self) -> int:
        self._move()
        return self.outbox.pop()

    def peek(self) -> int:
        self._move()
        return self.outbox[-1]

    def empty(self) -> bool:
        return not self.inbox and not self.outbox

q = MyQueue()
q.push(1)
q.push(2)
print(q.peek())    # 1
print(q.pop())     # 1
print(q.empty())   # False
q.push(3)
print(q.pop())     # 2
print(q.pop())     # 3
print(q.empty())   # True
```

### Vì sao lời giải đúng

**Bất biến:** nếu đọc `outbox` **từ đỉnh xuống đáy**, rồi đọc tiếp `inbox` **từ đáy lên đỉnh**, ta được đúng thứ tự của queue, từ phần tử cũ nhất đến mới nhất.

- `push(x)` đặt x lên đỉnh `inbox` = cuối cùng của thứ tự → bất biến giữ nguyên.
- Đổ khi `outbox` rỗng: `inbox` đọc từ đáy lên là cũ → mới; đổ sang thì đảo lại, nên `outbox` đọc từ đỉnh xuống cũng là cũ → mới. Bất biến giữ nguyên.
- Vì sao **không được** đổ khi `outbox` còn phần tử? Các phần tử trong `outbox` đều cũ hơn mọi phần tử trong `inbox`. Đổ chồng lên sẽ đặt phần tử mới hơn lên trên → `pop` trả sai thứ tự.
- Do bất biến, đỉnh `outbox` (sau `_move`) luôn là phần tử cũ nhất → `pop`/`peek` đúng.

Trace cho chuỗi: push 1, push 2, push 3, pop, push 4, pop, pop, pop (đỉnh stack ở **bên phải**):

| Thao tác | Có đổ? | inbox | outbox | Trả về |
|---|---|---|---|---|
| push 1 | — | [1] | [] | — |
| push 2 | — | [1, 2] | [] | — |
| push 3 | — | [1, 2, 3] | [] | — |
| pop | có, 3 phần tử | [] | [3, 2] | 1 |
| push 4 | — | [4] | [3, 2] | — |
| pop | không (outbox còn) | [4] | [3] | 2 |
| pop | không | [4] | [] | 3 |
| pop | có, 1 phần tử | [] | [] | 4 |

### Độ phức tạp

- **Worst case một thao tác:** `pop`/`peek` khi `outbox` rỗng và `inbox` có n phần tử → O(n) (đổ n phần tử).
- **Amortized O(1) mỗi thao tác:** theo dõi một phần tử trong cả đời của nó: được `append` vào `inbox` **một lần**, được đổ sang `outbox` **nhiều nhất một lần** (đã ở `outbox` thì không bao giờ quay lại `inbox`), và bị `pop` khỏi `outbox` **một lần**. Mỗi phần tử bị di chuyển nhiều nhất hai lần (vào `inbox`, sang `outbox`), tức số thao tác stack trên nó là hằng số. Vậy m thao tác tốn O(m) tổng cộng → O(1) amortized.
- `push` và `empty` luôn O(1). **Space O(n)** cho n phần tử đang ở trong queue.

Có thể kiểm chứng bằng cách đếm số lần đổ trong một chuỗi dài:

```python
class CountingQueue(MyQueue):
    def __init__(self):
        super().__init__()
        self.moves = 0

    def _move(self) -> None:
        if not self.outbox:
            self.moves += len(self.inbox)
        super()._move()

cq = CountingQueue()
for round_ in range(100):
    for x in range(10):
        cq.push(x)
    for _ in range(5):
        cq.pop()
while not cq.empty():
    cq.pop()            # lấy nốt 500 phần tử còn lại
print(cq.moves)   # 1000
```

2000 thao tác (1000 push, 1000 pop), và tổng số lần đổ là đúng 1000 — mỗi phần tử bị đổ đúng một lần, dù có những lần `pop` phải đổ hàng chục, hàng trăm phần tử cùng lúc.

### Lỗi hay gặp

- Đổ `inbox` sang `outbox` khi `outbox` chưa rỗng → sai thứ tự FIFO.
- Đổ qua đổ lại mỗi lần (cách 1) → O(n) mỗi `pop`, mất điểm follow-up.
- `empty()` chỉ kiểm tra một stack → trả `True` trong khi phần tử vẫn còn ở stack kia.
- Dùng `list.pop(0)` hoặc `deque` → vi phạm đề (chỉ được dùng thao tác stack).
- Nói "pop luôn O(1)" — phải phân biệt: worst case O(n), amortized O(1).

### Nói thế nào khi phỏng vấn

> I use two stacks: an inbox for pushes and an outbox for pops and peeks. Popping everything from one stack onto another reverses the order, so after a transfer the oldest element is on top of the outbox. The key is to transfer only when the outbox is empty; otherwise newer elements would end up above older ones. A single pop can be O(n) when it triggers a transfer, but each element is pushed once, moved once and popped once, so any sequence of m operations costs O(m), which is amortized O(1) per operation. Space is O(n) for the stored elements.

Sau khi đọc, tự làm lại bài trên LeetCode mà không nhìn lời giải.

## Tóm tắt

1. Stack là LIFO, queue là FIFO; `list.pop(0)` là O(n), queue thật thì dùng `deque`.
2. "Implement X using Y": tìm thao tác rẻ của Y và một phép biến đổi giữa hai thứ tự.
3. Đổ một stack sang stack khác sẽ đảo thứ tự; hai lần LIFO thành FIFO.
4. Chỉ đổ `inbox` sang `outbox` khi `outbox` rỗng — làm việc đắt một cách lười.
5. Amortized: đếm số lần mỗi phần tử bị di chuyển; worst case một thao tác O(n), amortized O(1).
