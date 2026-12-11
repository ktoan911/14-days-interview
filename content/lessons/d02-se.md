## Function: tham số, giá trị trả về, scope

```python
def area(width, height):        # width, height: tham số (parameter)
    result = width * height     # result: biến cục bộ (local)
    return result               # giá trị trả về

print(area(3, 4))               # 12; 3 và 4 là đối số (argument)
# print(result)                 # NameError: result chỉ tồn tại trong hàm
```

- **Local scope**: biến tạo trong hàm chỉ sống trong hàm.
- Hàm không có `return` → trả về `None`.

## Python truyền **tham chiếu tới đối tượng**

Khi gọi hàm, tham số trỏ tới **cùng đối tượng** mà người gọi truyền vào — không có bản sao.

```python
def add_bonus(scores):
    scores.append(100)          # sửa TẠI CHỖ list của người gọi

team = [70, 80]
add_bonus(team)
print(team)                     # [70, 80, 100]  <- side effect
```

Nhưng **gán lại** tham số chỉ đổi tên cục bộ:

```python
def reset(scores):
    scores = []                 # chỉ trỏ tên cục bộ sang list mới

team = [70, 80]
reset(team)
print(team)                     # [70, 80]  <- không đổi
```

## Side effect gây bug thế nào?

```python
def top_two(values):
    values.sort(reverse=True)   # sắp xếp TẠI CHỖ input!
    return values[:2]

prices = [5, 9, 1, 7]
print(top_two(prices))          # [9, 7]
print(prices)                   # [9, 7, 5, 1]  <- dữ liệu gốc bị đổi thứ tự
```

Đoạn code khác vẫn dùng `prices` theo thứ tự cũ (ví dụ "giá theo ngày") sẽ sai — và bug xuất hiện **xa** nơi gây ra.

**Sửa:** không đụng vào input:

```python
def top_two(values):
    return sorted(values, reverse=True)[:2]   # sorted() tạo list MỚI
```

## Làm rõ hợp đồng (contract) của hàm

- Tên hàm/ docstring nói rõ: `sort_in_place(...)` vs `sorted_copy(...)`.
- Docstring: *"Does not modify the input."*
- Trả về giá trị mới thay vì sửa tham số khi có thể.


## Tóm tắt

1. Biến trong hàm là local.
2. Tham số trỏ tới cùng đối tượng của người gọi.
3. Sửa tại chỗ (`append`, `sort`) → side effect; gán lại → không ảnh hưởng.
4. Ưu tiên trả kết quả mới; ghi rõ hợp đồng.
