## Mục tiêu hôm nay

Hiểu **set** (tập hợp) và vì sao nó giúp trả lời câu hỏi *"đã gặp cái này chưa?"* trong O(1). Đây là chìa khóa của rất nhiều bài LeetCode dạng "Contains Duplicate", "tìm phần tử chung", "phần tử đầu tiên lặp lại".

## 1. Set là gì?

Set là một "túi" chứa các giá trị **không trùng nhau** và **không có thứ tự**.

```python
colors = {"red", "blue"}
colors.add("green")         # thêm
colors.add("red")           # đã có -> không thay đổi gì
print(len(colors))          # 3
print("blue" in colors)     # True  -> kiểm tra có/không
colors.remove("blue")       # xóa (lỗi nếu không có); .discard() thì không lỗi
empty = set()               # set rỗng (chú ý: {} là dict rỗng, không phải set!)
print(set([3, 1, 3, 2]))    # {1, 2, 3} -> bỏ phần tử trùng
```

## 2. Vì sao `x in set` nhanh hơn `x in list`?

- **List**: Python phải so sánh `x` với từng phần tử → n phần tử thì tới n lần so sánh → **O(n)**.
- **Set/dict** dùng **hash**: từ giá trị `x`, Python tính ra một con số (hash) để đi thẳng tới "ngăn" có thể chứa `x` → trung bình **O(1)**.

Hình dung: list như chồng giấy phải lật từng tờ; set như tủ có ngăn đánh số, biết ngay mở ngăn nào.

| Thao tác | list | set |
|---|---|---|
| `x in ...` | O(n) | O(1) trung bình |
| thêm phần tử | `append` O(1) | `add` O(1) trung bình |
| giữ thứ tự | có | không |
| cho phép trùng | có | không |

Phần tử của set phải **hashable**: số, chuỗi, tuple được; list thì không (`{[1, 2]}` báo lỗi).

## 3. Set hay dict?

- Chỉ cần biết **có hay không** → **set**.
- Cần nhớ **thêm thông tin** cho mỗi phần tử (đếm bao nhiêu lần, nằm ở index nào) → **dict**.

## 4. Mẫu "đã gặp chưa" (seen pattern)

```python
# khung (template)
seen = set()
for item in items:
    if item in seen:
        # đã gặp trước đó -> xử lý (thường là return ngay)
        ...
    seen.add(item)
```

## 5. Ví dụ chi tiết: email nằm trong danh sách chặn

Đề: cho list `emails` và list `blocked`. Trả về **email đầu tiên** trong `emails` bị chặn, hoặc `None` nếu không có.

**Cách 1 (chậm):** với mỗi email, kiểm tra `email in blocked` (list) → mỗi lần O(m) → tổng **O(n·m)**.

**Cách 2 (nhanh):** đổi `blocked` thành set một lần, rồi tra O(1).

```python
def first_blocked(emails, blocked):
    blocked_set = set(blocked)          # O(m), chỉ làm 1 lần
    for email in emails:                # O(n)
        if email in blocked_set:        # O(1) trung bình
            return email                # dừng sớm: đã đủ kết luận
    return None                         # chỉ sau khi duyệt hết mới chắc chắn "không có"

print(first_blocked(["a@x.com", "b@x.com", "c@x.com"], ["c@x.com", "b@x.com"]))  # b@x.com
print(first_blocked(["a@x.com"], []))   # None
```

Chạy từng bước với `emails = ["a@x.com", "b@x.com", "c@x.com"]`:

| Bước | email | có trong blocked_set? | hành động |
|---|---|---|---|
| 1 | a@x.com | không | đi tiếp |
| 2 | b@x.com | **có** | `return "b@x.com"` |

Độ phức tạp: time **O(n + m)**, auxiliary space **O(m)** cho `blocked_set`.

**Bài học về điều kiện dừng:**
- Kết luận "**có**" có thể đưa ra **ngay giữa vòng lặp** (`return` sớm).
- Kết luận "**không có**" chỉ đưa ra được **sau vòng lặp**. Lỗi kinh điển là viết `else: return None` bên trong vòng lặp → thoát ngay ở phần tử đầu tiên.

## 6. Worst case là gì?

Worst case là input khiến thuật toán làm nhiều việc nhất. Với bài trên: **không email nào bị chặn** → phải duyệt hết → O(n). Khi phân tích, luôn nói về worst case trừ khi đề hỏi khác.

## Lỗi hay gặp

- Viết `{}` để tạo set rỗng (thực ra là dict).
- `return False` ngay trong vòng lặp ở nhánh "chưa gặp".
- Dùng list làm `seen` → mất lợi thế O(1).
- Sửa input (ví dụ sort input) khi đề yêu cầu giữ nguyên.

## Tóm tắt

1. Set = không trùng, không thứ tự, `in` trung bình O(1).
2. Câu hỏi "đã gặp chưa?" → set; "gặp bao nhiêu lần / ở đâu?" → dict.
3. Mẫu `seen`: kiểm tra trước, rồi `add`.
4. "Có" thì return sớm; "không" thì return sau vòng lặp.
5. Đổi thời gian lấy bộ nhớ: thêm O(n) bộ nhớ để giảm thời gian từ O(n²) xuống O(n).
