## Bốn container cơ bản của Python

| Loại | Cú pháp | Có thứ tự | Sửa được (mutable) | Cho phép trùng | Tra cứu `x in …` |
|---|---|---|---|---|---|
| list | `[3, 1, 3]` | có | có | có | O(n) |
| tuple | `(10.8, 106.6)` | có | **không** | có | O(n) |
| set | `{"vn", "jp"}` | không | có | **không** | O(1) trung bình |
| dict | `{"vn": 84}` | theo thứ tự chèn | có | key không trùng | O(1) trung bình (theo key) |

## Khi nào dùng cái nào? — ví dụ

```python
cart = ["apple", "pear", "apple"]          # list: thứ tự + trùng (giỏ hàng)
location = (21.03, 105.85)                 # tuple: cặp giá trị cố định, không nên sửa
unique_visitors = {"u1", "u7"}             # set: chỉ cần "có hay không"
price = {"apple": 3.5, "pear": 2.0}        # dict: tra giá theo tên
```

## Mutable vs immutable

- **Mutable** (list, set, dict): sửa **tại chỗ**, mọi biến trỏ tới cùng đối tượng đều thấy thay đổi.
- **Immutable** (int, float, str, tuple, bool): "sửa" thực chất **tạo đối tượng mới**.

```python
a = [1, 2]
b = a
b.append(3)
print(a)          # [1, 2, 3]  -> a và b là CÙNG một list

s = "hi"
t = s
t += "!"
print(s, t)       # hi hi!     -> chuỗi không sửa tại chỗ, t là chuỗi mới
```

## Hashable — điều kiện làm key / phần tử set

Chỉ giá trị **hashable** (thường là immutable) mới làm key dict hoặc phần tử set:

```python
ok = {(1, 2): "điểm A"}     # tuple làm key: được
# bad = {[1, 2]: "điểm A"}  # TypeError: unhashable type: 'list'
```

Lý do: nếu key thay đổi sau khi đã lưu, dict sẽ không tìm lại được ngăn chứa nó.

## Ví dụ phỏng vấn: lưu ID người dùng duy nhất

- Dùng **set**: tự loại trùng, kiểm tra "ID đã có chưa" O(1).
- Giới hạn: **không giữ thứ tự**, không lưu kèm thông tin. Nếu cần thứ tự xuất hiện → giữ thêm list, hoặc dùng dict (giữ thứ tự chèn). Nếu cần thông tin kèm (tên, thời điểm) → dict `id -> info`.


## Tóm tắt

1. list: thứ tự, trùng, sửa được. tuple: như list nhưng không sửa.
2. set: không trùng, tra nhanh. dict: key → value, tra nhanh theo key.
3. Mutable: nhiều biến có thể cùng trỏ một đối tượng.
4. Key/phần tử set phải hashable.
