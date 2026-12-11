## Mục tiêu hôm nay

Lấy lại phản xạ Python cơ bản để viết được một hàm nhỏ, và hiểu **Big O** để nói được code chạy nhanh hay chậm. Đây là nền cho mọi bài LeetCode về sau.

## Phần 1 — Python tối thiểu cho phỏng vấn

### Biến và kiểu dữ liệu

```python
age = 25            # int (số nguyên)
price = 9.5         # float (số thực)
name = "An"         # str (chuỗi)
is_ready = True     # bool (True/False)
nothing = None      # "không có giá trị"
```

### List: danh sách có thứ tự

```python
scores = [7, 3, 9]
print(scores[0])      # 7  -> phần tử đầu (index bắt đầu từ 0)
print(scores[-1])     # 9  -> phần tử cuối
print(len(scores))    # 3  -> số phần tử
scores.append(5)      # thêm vào cuối -> [7, 3, 9, 5]
print(scores[1:3])    # [3, 9] -> lát cắt từ index 1 tới trước 3
print(9 in scores)    # True -> tìm theo GIÁ TRỊ, phải dò từng phần tử
```

Ghi nhớ: `scores[2]` là **đọc theo vị trí** (rất nhanh). `9 in scores` là **tìm theo giá trị** (phải đi từ đầu tới cuối).

### Dict: bảng tra "key → value"

```python
stock = {"apple": 3, "pear": 0}
print(stock["apple"])          # 3
stock["kiwi"] = 5              # thêm key mới
stock["apple"] = stock["apple"] + 1   # cập nhật -> 4
print("pear" in stock)         # True  -> kiểm tra KEY có tồn tại
print(stock.get("mango", 0))   # 0     -> không có key thì trả mặc định, không lỗi
# print(stock["mango"])        # KeyError! vì không có key "mango"
for fruit, qty in stock.items():
    print(fruit, qty)
```

### Vòng lặp, điều kiện, hàm

```python
def total_positive(values):
    total = 0                 # 1) khởi tạo kết quả
    for v in values:          # 2) duyệt từng phần tử
        if v > 0:             # 3) điều kiện
            total += v        #    cập nhật kết quả
    return total              # 4) trả kết quả (quên return -> hàm trả None)

print(total_positive([3, -1, 2]))   # 5
```

Các dạng vòng lặp hay dùng:

```python
names = ["An", "Binh", "Chi"]
for i in range(len(names)):        # duyệt theo index: 0, 1, 2
    print(i, names[i])
for i, n in enumerate(names):      # vừa có index vừa có giá trị
    print(i, n)
```

**Khuôn mẫu 4 bước** dùng cho gần như mọi bài dễ: *khởi tạo → duyệt → cập nhật → trả về*.

## Phần 2 — Big O là gì?

Big O trả lời: **khi input lớn lên n lần, số bước tăng theo kiểu nào?** Ta không đếm giây, mà đếm "số bước cơ bản" theo **n** (kích thước input, ví dụ số phần tử của list).

| Big O | Tên gọi | Ví dụ | n = 1.000 thì khoảng |
|---|---|---|---|
| O(1) | hằng số | `scores[0]`, `stock["apple"]` | 1 bước |
| O(log n) | logarit | binary search (Day 6) | 10 bước |
| O(n) | tuyến tính | một vòng `for` qua list | 1.000 bước |
| O(n log n) | | sắp xếp `sorted()` | 10.000 bước |
| O(n²) | bình phương | hai vòng `for` lồng nhau | 1.000.000 bước |

### Ví dụ đếm từng bước

```python
def has_negative(values):
    for v in values:      # chạy tối đa n lần
        if v < 0:         # mỗi lần: 1 phép so sánh
            return True
    return False
```

Trường hợp xấu nhất (không có số âm) vòng lặp chạy đủ n lần, mỗi lần làm việc hằng số → **O(n)**.

```python
def count_equal_pairs(values):
    count = 0
    for i in range(len(values)):            # n lần
        for j in range(i + 1, len(values)): # mỗi i chạy tới n lần
            if values[i] == values[j]:
                count += 1
    return count
```

Hai vòng lồng nhau → khoảng n × n / 2 lần so sánh → bỏ hằng số → **O(n²)**.

### Quy tắc rút gọn

- Bỏ hằng số: O(2n) → O(n); O(n/2) → O(n).
- Giữ phần lớn nhất: O(n² + n) → O(n²).
- Các bước nối tiếp thì cộng; lồng nhau thì nhân.

### Bộ nhớ (space) và auxiliary space

- **Auxiliary space** = bộ nhớ **thêm** mà hàm tạo ra, **không tính input**.
- Vài biến đơn lẻ (`count`, `i`, `v`) → **O(1)**.
- Tạo list/dict/set mới lớn dần theo input → **O(n)**.

```python
def doubled(values):
    result = []            # list mới, dài bằng input
    for v in values:
        result.append(v * 2)
    return result          # time O(n), auxiliary space O(n)
```

### Cách nói trong phỏng vấn

> "Let n be the length of the list. The loop runs n times and does constant work each time, so the time complexity is O(n). I only use a few variables, so the auxiliary space is O(1)."

Luôn nói **n là gì** và **vì sao**. Giả định chuẩn trong phỏng vấn: phép cộng/so sánh số nguyên tốn thời gian hằng số.

## Lỗi hay gặp

- Nhầm index với giá trị (`scores[3]` khác `3 in scores`).
- Quên `return`, hoặc `return` nằm trong vòng lặp nên thoát quá sớm.
- Tính cả input vào auxiliary space.
- Nói "O(1) vì code ngắn" — độ dài code không quyết định Big O, số lần lặp mới quyết định.

## Tóm tắt

1. List đọc theo index O(1), tìm theo giá trị O(n).
2. Dict tra theo key trung bình O(1); dùng `.get(key, mặc_định)` để tránh KeyError.
3. Khuôn: khởi tạo → duyệt → cập nhật → trả về.
4. Một vòng lặp qua n phần tử: O(n); hai vòng lồng: O(n²).
5. Auxiliary space chỉ tính phần bộ nhớ thêm.

Bấm **"Đã đọc xong"** để làm câu kiểm tra ngắn, sau đó là câu Big O.
