## Mục tiêu hôm nay

Hiểu **recursion** (đệ quy): một hàm gọi chính nó trên dữ liệu nhỏ hơn. Áp dụng vào **binary tree** (cây nhị phân), nơi đệ quy tự nhiên nhất.

## 1. Đệ quy gồm hai phần

1. **Base case** — trường hợp nhỏ nhất, trả lời ngay, **không gọi lại**.
2. **Recursive case** — chia bài thành bài **nhỏ hơn**, gọi lại chính hàm đó, rồi ghép kết quả.

```python
def total(values):
    if not values:                       # base case: list rỗng
        return 0
    return values[0] + total(values[1:]) # phần tử đầu + tổng phần còn lại

print(total([3, 1, 4]))   # 8
```

## 2. Call stack — đệ quy chạy như thế nào?

Mỗi lời gọi chưa kết thúc nằm chờ trên **call stack**:

```text
total([3, 1, 4])
 = 3 + total([1, 4])
         = 1 + total([4])
                 = 4 + total([])
                         = 0            ← base case, bắt đầu trả về
                 = 4 + 0 = 4
         = 1 + 4 = 5
 = 3 + 5 = 8
```

- Lúc sâu nhất có **4** lời gọi đang chờ → bộ nhớ call stack tỉ lệ với **độ sâu** đệ quy.
- Python giới hạn độ sâu khoảng 1000 → quá sâu sẽ báo `RecursionError`.
- Thiếu base case → gọi mãi → `RecursionError`.

## 3. Binary tree

```python
class TreeNode:
    def __init__(self, value=0, left=None, right=None):
        self.value = value
        self.left = left
        self.right = right

#        1
#       / \
#      2   3
#     /
#    4
root = TreeNode(1, TreeNode(2, TreeNode(4)), TreeNode(3))
```

Thuật ngữ: **root** (gốc), **leaf** (lá — không có con), **subtree** (cây con), **height/depth** (số node trên đường dài nhất từ gốc tới lá). Cây rỗng là `None`.

Mỗi node là gốc của một cây con nhỏ hơn → đệ quy rất hợp.

## 4. Ví dụ chi tiết: đếm số node của cây

Câu hỏi then chốt: *"Nếu tôi đã biết đáp án của cây con trái và cây con phải, đáp án của cả cây là gì?"*

- Base case: cây rỗng (`None`) có **0** node.
- Recursive case: `1` (node hiện tại) + số node cây trái + số node cây phải.

```python
def count_nodes(node):
    if node is None:
        return 0
    return 1 + count_nodes(node.left) + count_nodes(node.right)

print(count_nodes(root))   # 4
print(count_nodes(None))   # 0
```

Dòng gọi với cây trên:

| Lời gọi | trái | phải | trả về |
|---|---|---|---|
| count(4) | count(None)=0 | count(None)=0 | 1 |
| count(2) | count(4)=1 | count(None)=0 | 2 |
| count(3) | 0 | 0 | 1 |
| count(1) | count(2)=2 | count(3)=1 | 1 + 2 + 1 = **4** |

Độ phức tạp: mỗi node được thăm đúng 1 lần → **O(n) time**; call stack sâu bằng chiều cao h của cây → **O(h) space** (cây cân bằng h ≈ log n; cây lệch về một phía h = n).

## 5. Từ "đếm" sang các câu hỏi khác

Cùng khung, chỉ đổi cách **ghép** kết quả hai cây con:

| Câu hỏi | Base case (None) | Ghép |
|---|---|---|
| Đếm node | 0 | 1 + trái + phải |
| Tổng giá trị | 0 | node.value + trái + phải |
| Có giá trị x không | False | node.value == x **or** trái **or** phải |

Bài code hôm nay hỏi **độ sâu lớn nhất**: hãy tự quyết định base case trả gì và ghép hai cây con bằng phép nào. Đọc kỹ định nghĩa đề: độ sâu tính bằng **số node**, không phải số cạnh.

## 6. Ba câu tự hỏi khi viết đệ quy

1. Trường hợp nhỏ nhất là gì, trả lời bao nhiêu?
2. Bài toán con nhỏ hơn là gì?
3. Ghép đáp án bài con thế nào?

## Lỗi hay gặp

- Base case trả sai giá trị (ví dụ trả 1 cho `None` → lệch 1).
- Chỉ đi một nhánh (quên `right`).
- Truy cập `node.left` khi `node` là `None` (kiểm tra base case trước).
- Nói space O(1) — quên call stack.

## Tóm tắt

1. Đệ quy = base case + bài con nhỏ hơn + ghép.
2. Call stack tốn bộ nhớ theo độ sâu.
3. Cây: `None` là base case tự nhiên.
4. Duyệt cây đệ quy: O(n) time, O(h) space.
5. Vẽ cây 3–4 node và lần theo từng lời gọi.
