## Exception là gì?

Lỗi xảy ra khi chạy (runtime). Nếu không ai xử lý, chương trình dừng và in **traceback**.

| Exception | Khi nào | Ví dụ |
|---|---|---|
| `IndexError` | index ngoài phạm vi | `[1, 2][5]` |
| `KeyError` | key không có trong dict | `{}["a"]` |
| `TypeError` | sai kiểu | `"3" + 1` |
| `ValueError` | đúng kiểu, sai giá trị | `int("abc")` |
| `ZeroDivisionError` | chia cho 0 | `1 / 0` |
| `AttributeError` | không có thuộc tính | `None.next` |

## Đọc traceback từ dưới lên

```text
Traceback (most recent call last):
  File "report.py", line 12, in <module>
    print(average(scores))
  File "report.py", line 4, in average
    return sum(values) / len(values)
ZeroDivisionError: division by zero
```

1. **Dòng cuối:** loại lỗi + thông điệp → `ZeroDivisionError: division by zero`.
2. **Khung cuối cùng:** nơi lỗi xảy ra → `report.py`, dòng 4, hàm `average`.
3. **Đi ngược lên:** ai gọi với dữ liệu gì → dòng 12 gọi `average(scores)` → `scores` đang **rỗng**.
4. **Tái hiện** lỗi với đúng input đó, sửa, chạy lại.

## Bắt lỗi có chọn lọc

```python
def parse_age(text: str) -> int | None:
    try:
        return int(text)
    except ValueError:              # chỉ bắt lỗi mình hiểu và xử lý được
        return None

print(parse_age("31"), parse_age("ba mươi"))   # 31 None
```

**Tránh:**

```python
try:
    do_everything()
except Exception:
    pass          # giấu MỌI lỗi, kể cả bug thật -> rất khó debug
```

## Raise lỗi rõ ràng

```python
def withdraw(balance: float, amount: float) -> float:
    if amount > balance:
        raise ValueError(f"insufficient funds: balance={balance}, amount={amount}")
    return balance - amount
```

Thông điệp tốt chứa **giá trị gây lỗi**.

## `finally` và `with`

```python
with open("data.txt", "w") as f:    # tự đóng file kể cả khi có lỗi
    f.write("hello")
```


## Tóm tắt

1. Biết 6 exception phổ biến.
2. Traceback: dòng cuối → khung cuối → đi ngược lên → tái hiện.
3. `except` cụ thể; không `except Exception: pass`.
4. `raise ValueError(...)` với thông điệp có giá trị.
