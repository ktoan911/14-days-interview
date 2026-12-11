## Tên biến là nhãn dán lên đối tượng

```python
a = [1, 2]
b = a              # b là nhãn thứ hai dán lên CÙNG list
b.append(3)
print(a)           # [1, 2, 3]
print(a is b)      # True  -> cùng một đối tượng
print(a == b)      # True  -> cùng giá trị
```

- `is`: cùng **đối tượng**? `==`: cùng **giá trị**?
- `x is None` là cách đúng để kiểm tra None.

## Tạo bản sao

```python
a = [1, 2, 3]
c1 = a.copy()      # cách 1
c2 = a[:]          # cách 2 (slice toàn bộ)
c3 = list(a)       # cách 3
c1.append(99)
print(a, c1)       # [1, 2, 3] [1, 2, 3, 99]
print(a is c1)     # False
```

## Shallow copy vs deep copy

**Shallow copy** chỉ sao lớp ngoài; các phần tử bên trong (nếu là list) vẫn **dùng chung**:

```python
import copy
grid = [[0, 0], [0, 0]]
shallow = grid.copy()
shallow[0][0] = 9
print(grid)        # [[9, 0], [0, 0]]  <- list con bị sửa theo!

grid = [[0, 0], [0, 0]]
deep = copy.deepcopy(grid)
deep[0][0] = 9
print(grid)        # [[0, 0], [0, 0]]  <- độc lập hoàn toàn
```

Bẫy kinh điển khi tạo lưới:

```python
bad = [[0] * 3] * 2       # 2 hàng nhưng CÙNG một list con
bad[0][0] = 1
print(bad)                # [[1, 0, 0], [1, 0, 0]]
good = [[0] * 3 for _ in range(2)]
good[0][0] = 1
print(good)               # [[1, 0, 0], [0, 0, 0]]
```

## List comprehension

Cách viết gọn để **tạo list mới** từ list cũ:

```python
nums = [3, -1, 4, -2]
squares = [x * x for x in nums]          # [9, 1, 16, 4]
positives = [x for x in nums if x > 0]   # [3, 4]
labels = ["âm" if x < 0 else "dương" for x in nums]
print(squares, positives, labels)
```

Tương đương vòng `for` + `append`, nhưng gọn hơn; **không** sửa `nums`. Cũng có dict/set comprehension: `{x: x * x for x in nums}`.


## Tóm tắt

1. Gán = thêm nhãn, không sao chép.
2. `is` so đối tượng, `==` so giá trị.
3. `.copy()`/`[:]` là shallow; `deepcopy` cho cấu trúc lồng.
4. `[[0]*3]*2` là bẫy; dùng comprehension.
5. Comprehension tạo list mới, gọn, không sửa input.
