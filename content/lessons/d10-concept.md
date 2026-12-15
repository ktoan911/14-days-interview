## Mục tiêu hôm nay

Hiểu **recursion** (đệ quy): một hàm gọi chính nó trên bài toán **nhỏ hơn**, cho tới khi gặp trường hợp đủ nhỏ để trả lời ngay. Sau đó áp dụng vào **binary tree** (cây nhị phân) — nơi đệ quy tự nhiên nhất, vì mỗi cây con lại là một cây. Bài LeetCode Easy mổ xẻ hôm nay: **104. Maximum Depth of Binary Tree**.

## 1. Đệ quy gồm hai phần

1. **Base case** — trường hợp nhỏ nhất, trả lời ngay, **không gọi lại**.
2. **Recursive case** — đưa bài về bài **nhỏ hơn**, gọi lại chính hàm đó, rồi **ghép** kết quả.

```python
def total(values):
    if not values:                         # base case: list rỗng có tổng 0
        return 0
    return values[0] + total(values[1:])   # phần tử đầu + tổng phần còn lại

print(total([3, 1, 4]))   # 8
print(total([]))          # 0
```

Nếu thiếu base case, hoặc bài con **không nhỏ đi**, hàm gọi mãi cho tới khi Python báo `RecursionError`.

## 2. Call stack — đệ quy chạy như thế nào?

Mỗi lời gọi chưa xong nằm chờ trên **call stack** (ngăn xếp lời gọi), giữ biến riêng của nó. Lời gọi sâu nhất trả về trước, rồi từng tầng "mở" ra:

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

- Lúc sâu nhất có 4 lời gọi đang chờ → bộ nhớ call stack tỉ lệ với **độ sâu đệ quy**. Đây là lý do đệ quy **không** phải O(1) space.
- Python giới hạn độ sâu mặc định khoảng 1000 tầng.

## 3. "Tin vào đệ quy" (trust the recursion)

Đừng cố lần theo mọi tầng trong đầu. Hãy viết hàm như sau:

- Giả sử hàm **đã đúng** cho mọi input nhỏ hơn.
- Chỉ cần hỏi: *"Nếu tôi có sẵn đáp án của bài con, tôi ghép ra đáp án của bài lớn thế nào?"*
- Kiểm tra base case đúng, và bài con thật sự nhỏ hơn.

Đây là cách nghĩ quy nạp (induction): đúng ở base case + đúng ở bước ghép ⇒ đúng với mọi input.

## 4. Binary tree: node, left, right, depth, height

Mỗi node có giá trị và tối đa hai con: `left`, `right`. Cây rỗng là `None`. Thuật ngữ:

| Thuật ngữ | Nghĩa |
|---|---|
| root | node gốc, không có cha |
| leaf | node lá, không có con nào |
| subtree | cây con: một node cùng mọi hậu duệ của nó |
| depth của một node | số node trên đường từ root tới node đó (root có depth 1, theo quy ước của LeetCode 104) |
| height / max depth của cây | depth lớn nhất trong cây = số node trên đường dài nhất từ root tới một lá |

LeetCode dùng class `TreeNode` như dưới, và mô tả cây bằng list theo **từng tầng** (level order), với `None` cho chỗ trống. Hàm `build_tree` chỉ là helper để dựng cây từ list đó — đọc lướt là đủ.

```python
from collections import deque

class TreeNode:
    def __init__(self, val=0, left=None, right=None):
        self.val = val
        self.left = left
        self.right = right

def build_tree(values):
    if not values or values[0] is None:
        return None
    root = TreeNode(values[0])
    waiting = deque([root])             # các node đang chờ được gắn con
    i = 1
    while i < len(values):
        node = waiting.popleft()
        for side in ("left", "right"):
            if i < len(values) and values[i] is not None:
                child = TreeNode(values[i])
                setattr(node, side, child)
                waiting.append(child)
            i += 1
    return root

#        3
#       / \
#      9   20
#         /  \
#        15   7
root = build_tree([3, 9, 20, None, None, 15, 7])
print(root.val, root.left.val, root.right.left.val)   # 3 9 15
```

Mỗi node là gốc của một cây con nhỏ hơn → hàm trên cây gần như luôn có dạng: base case `None`, rồi gọi đệ quy cho `left` và `right` và ghép lại.

## 5. Ví dụ khởi động: đếm số node

```python
def count_nodes(node):
    if node is None:              # cây rỗng có 0 node
        return 0
    return 1 + count_nodes(node.left) + count_nodes(node.right)

print(count_nodes(root))   # 5
print(count_nodes(None))   # 0
```

Cùng khung, chỉ đổi cách ghép: tổng giá trị là `node.val + trái + phải`; "có giá trị x không" là `node.val == x or trái or phải`.

Nhận diện pattern: đề cho `TreeNode`, `root`, `left/right`, hỏi một con số / một thuộc tính của **cả cây** → đệ quy: hỏi cây trái, hỏi cây phải, ghép.

## Ví dụ LeetCode: 104. Maximum Depth of Binary Tree (Easy)

[Mở đề trên LeetCode](https://leetcode.com/problems/maximum-depth-of-binary-tree/)

### Đề bài nói gì

Cho `root` của một cây nhị phân (có thể rỗng, tối đa 10⁴ node). Trả về **độ sâu lớn nhất**: số node trên đường dài nhất đi từ root xuống một lá. Chú ý: đếm **node**, không phải cạnh.

- `[3, 9, 20, None, None, 15, 7]` (cây vẽ ở mục 4) → `3` (đường 3 → 20 → 15).
- `[1, None, 2]` → `2`. Cây rỗng → `0`.

### Nhận diện pattern

- Input là cây, hỏi một thuộc tính của **cả cây** → đệ quy trên cây con.
- Câu hỏi then chốt: *"Nếu biết độ sâu lớn nhất của cây trái và cây phải, độ sâu của cả cây là gì?"* — đường dài nhất đi qua root rồi rẽ vào **một** trong hai cây con, nên lấy cây con sâu hơn rồi cộng 1 (cho chính root).

### Cách 1: brute force

Liệt kê mọi đường từ root xuống từng lá (ví dụ lưu cả đường đi dưới dạng list), rồi lấy độ dài lớn nhất. Vẫn đúng, nhưng phải copy đường đi cho mỗi lá: tốn thêm O(n·h) bộ nhớ/thời gian (h là chiều cao), và code dài hơn. Không có gì phải "tối ưu thuật toán" ở bài này — điểm cần thể hiện là viết đệ quy gọn, không dư thừa.

### Cách 2: lời giải tối ưu

```python
class Solution:
    def maxDepth(self, root) -> int:
        if root is None:                     # base case: cây rỗng sâu 0
            return 0
        left = self.maxDepth(root.left)      # tin: trả đúng độ sâu cây trái
        right = self.maxDepth(root.right)    # tin: trả đúng độ sâu cây phải
        return 1 + max(left, right)          # +1 cho chính node này

s = Solution()
print(s.maxDepth(build_tree([3, 9, 20, None, None, 15, 7])))   # 3
print(s.maxDepth(build_tree([1, None, 2])))                    # 2
print(s.maxDepth(build_tree([])))                              # 0
print(s.maxDepth(build_tree([1, 2, None, 3, None, 4])))        # 4
```

### Vì sao lời giải đúng

- **Base case:** cây rỗng không có node nào → độ sâu 0. Một lá có hai con `None` → `1 + max(0, 0) = 1`, đúng.
- **Bước ghép:** mọi đường từ root xuống lá đều đi qua root rồi nằm trọn trong cây trái hoặc cây phải. Đường dài nhất qua trái có `1 + left` node, qua phải có `1 + right` node → lấy max.
- Theo "tin vào đệ quy": nếu hai lời gọi con trả đúng thì kết quả ở node này đúng; base case đúng ⇒ cả cây đúng.

Trace với cây `[3, 9, 20, None, None, 15, 7]` (thứ tự các lời gọi **trả về**):

| Lời gọi | left | right | trả về |
|---|---|---|---|
| maxDepth(9) | 0 (None) | 0 (None) | 1 |
| maxDepth(15) | 0 | 0 | 1 |
| maxDepth(7) | 0 | 0 | 1 |
| maxDepth(20) | 1 (từ 15) | 1 (từ 7) | 2 |
| maxDepth(3) | 1 (từ 9) | 2 (từ 20) | **3** |

Cây lệch hẳn về một phía (ví dụ `[1, 2, None, 3, None, 4]`, giống một linked list) vẫn đúng: mỗi tầng cộng 1, cho 4.

### Độ phức tạp

- **Time O(n):** mỗi node được gọi đúng một lần, mỗi lời gọi làm việc O(1).
- **Space O(h):** call stack sâu bằng chiều cao h. Cây cân bằng h ≈ log n; cây lệch h = n → tệ nhất O(n).

### Lỗi hay gặp

- Base case trả 1 cho `None` → mọi kết quả lệch thêm 1.
- Đếm cạnh thay vì đếm node (đề này đếm node).
- Dùng `left + right` thay vì `max(left, right)` → đó là đếm node theo hai nhánh, không phải độ sâu.
- Truy cập `root.left` trước khi kiểm tra `root is None` → `AttributeError`.
- Nói space O(1) — quên call stack.

### Nói thế nào khi phỏng vấn

> I solve it recursively. The base case is an empty tree, which has depth zero. For a non-empty node, I trust the recursive calls to return the maximum depth of the left and right subtrees, and the answer for this node is one plus the larger of the two, because the longest root-to-leaf path goes through exactly one of the subtrees. Every node is visited once, so time is O(n), and the extra space is the recursion stack, O(h), where h is the height of the tree — O(n) in the worst case of a skewed tree.

Sau khi đọc, tự làm lại bài trên LeetCode mà không nhìn lời giải.

## Tóm tắt

1. Đệ quy = base case + bài con nhỏ hơn + bước ghép.
2. Call stack tốn bộ nhớ theo độ sâu đệ quy — đệ quy không phải O(1) space.
3. "Tin vào đệ quy": giả sử lời gọi con đúng, chỉ lo base case và bước ghép.
4. Cây: base case `None`; gọi cho `left`, `right` rồi ghép.
5. Max depth = `1 + max(trái, phải)`; O(n) time, O(h) space.
