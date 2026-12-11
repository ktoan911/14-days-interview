## Hợp đồng của function (function contract)

Hợp đồng trả lời 4 câu: **nhận gì → trả gì → bảo đảm gì → khi sai thì sao**.

```python
def find_room(rooms: list[str], name: str) -> int:
    """Return the index of `name` in `rooms`, or -1 if absent.

    `rooms` is not modified.
    """
    for i, room in enumerate(rooms):
        if room == name:
            return i
    return -1
```

| Phần | Ở ví dụ trên |
|---|---|
| Input hợp lệ | list chuỗi, một chuỗi cần tìm |
| Output | **index** (int), hoặc −1 nếu không có |
| Bảo đảm | không sửa `rooms` |
| Trường hợp đặc biệt | không có → −1 (có thể chọn `None` hoặc raise lỗi — miễn là ghi rõ) |

## Index khác dữ liệu

- **Index** là **vị trí** trong một container cụ thể, chỉ có nghĩa khi người gọi vẫn dùng **đúng list đó, đúng thứ tự**.
- Nếu ai đó `sort()` list sau khi nhận index → index trỏ sai phần tử.

```python
rooms = ["A1", "B2", "C3"]
i = find_room(rooms, "C3")    # 2
rooms.sort(reverse=True)      # ["C3", "B2", "A1"]
print(rooms[i])               # "A1"  <- sai! index cũ không còn đúng
```

## Type hints

```python
def two_sum(nums: list[int], target: int) -> list[int]: ...
def find(ids: list[int], target: int) -> int | None: ...
```

Type hint không bắt buộc khi chạy, nhưng giúp người đọc và công cụ (mypy, IDE) hiểu hợp đồng.

## Hashability (ôn)

Key dict phải hashable. Muốn dùng cặp (hàng, cột) làm key → tuple `(r, c)`, không phải list `[r, c]`.

## Báo lỗi khi vi phạm hợp đồng

```python
def average(values: list[float]) -> float:
    if not values:
        raise ValueError("values must not be empty")
    return sum(values) / len(values)
```

Báo lỗi **sớm và rõ** tốt hơn trả về giá trị vô nghĩa.


## Tóm tắt

1. Hợp đồng: input, output, bảo đảm, trường hợp lỗi.
2. Index chỉ đúng với đúng list, đúng thứ tự.
3. Type hints + docstring ghi rõ hợp đồng.
4. Vi phạm hợp đồng → raise lỗi rõ ràng.
