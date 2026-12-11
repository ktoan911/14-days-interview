## Iterable, iterator, generator

| Khái niệm | Là gì | Ví dụ |
|---|---|---|
| **Iterable** | thứ đưa vào `for` được | list, str, dict, file, range |
| **Iterator** | đối tượng trả phần tử tiếp theo bằng `next()`, **nhớ vị trí** | `iter([1, 2, 3])` |
| **Generator** | hàm có `yield`, tạo iterator **lười** (lazy) | xem dưới |

```python
it = iter([10, 20])
print(next(it), next(it))   # 10 20
# next(it)                  # StopIteration: hết phần tử
```

`for` thực chất gọi `iter()` rồi `next()` liên tục cho tới `StopIteration`.

## Generator với `yield`

```python
def count_up_to(n):
    i = 1
    while i <= n:
        yield i        # trả i ra, TẠM DỪNG hàm tại đây
        i += 1         # lần next() sau chạy tiếp từ đây

gen = count_up_to(3)
print(next(gen))       # 1
print(list(gen))       # [2, 3]  (tiếp tục từ chỗ đang dừng)
print(list(gen))       # []      (generator chỉ dùng được MỘT lần)
```

## Vì sao hữu ích khi xử lý nhiều bản ghi?

Đọc file log 10 GB:

```python
# Cách 1: đọc hết vào list -> có thể hết RAM
# lines = open("big.log").read().splitlines()

# Cách 2: generator, mỗi lúc chỉ giữ 1 dòng
def error_lines(path):
    with open(path) as f:
        for line in f:                 # file cũng là iterator, đọc từng dòng
            if "ERROR" in line:
                yield line.rstrip("\n")

# for line in error_lines("big.log"):
#     handle(line)
```

- Bộ nhớ gần như **hằng số** thay vì tỉ lệ kích thước file.
- Bắt đầu xử lý **ngay**, không chờ đọc xong.
- Ghép thành **pipeline**: đọc → lọc → biến đổi, mỗi bước một generator.

Generator expression (giống list comprehension, dùng ngoặc tròn):

```python
total = sum(x * x for x in range(1_000_000))   # không tạo list 1 triệu phần tử
print(total)
```

## Giới hạn

- Chỉ duyệt được **một lần**.
- **Không** có index, không `len()`.
- Nếu gọi `list(gen)` thì mất lợi ích bộ nhớ.
- Không làm code "nhanh hơn" ở mọi trường hợp — lợi ích chính là bộ nhớ và tính lười.


## Tóm tắt

1. `for` dùng `iter()` + `next()`.
2. `yield` tạm dừng hàm, trả từng phần tử.
3. Lợi ích: bộ nhớ, xử lý dần, pipeline.
4. Giới hạn: một lần, không index.
