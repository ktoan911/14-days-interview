## Unit test là gì?

Một đoạn code nhỏ kiểm tra **một hành vi** của một hàm, chạy tự động. Mục tiêu: bắt lỗi **trước** khi người dùng gặp, và giữ cho lần sửa sau không làm hỏng cái đang đúng (regression).

## Arrange – Act – Assert với pytest

```python
# file: stats.py
def average(values: list[float]) -> float:
    if not values:
        raise ValueError("values must not be empty")
    return sum(values) / len(values)
```

```python
# file: test_stats.py
import pytest
from stats import average

def test_average_of_three_numbers():
    readings = [4, 1, 3]            # Arrange: chuẩn bị dữ liệu
    result = average(readings)       # Act: gọi hàm
    assert result == pytest.approx(8 / 3)   # Assert: kiểm tra (số thực dùng approx)

def test_average_of_negative_numbers():
    assert average([-2, -4]) == -3

def test_average_rejects_empty_list():
    with pytest.raises(ValueError):
        average([])
```

Chạy: `pytest -q` → pytest tự tìm file `test_*.py` và hàm `test_*`.

## Chọn test thế nào? — mỗi test nhắm một lỗi

| Loại test | Ví dụ | Bắt lỗi gì |
|---|---|---|
| ví dụ bình thường | `[4, 1, 3]` | logic chính |
| rỗng | `[]` | crash / chia cho 0 |
| một phần tử | `[5]` | biên vòng lặp |
| giá trị âm | `[-2, -4]` | khởi tạo sai (ví dụ `best = 0`) |
| giá trị trùng / hòa | `[2, 2]` | luật hòa |
| biên kích thước | k = 1, k = n | off-by-one |
| input không đổi | so input trước/sau | side effect |

Tên test nên mô tả hành vi: `test_average_rejects_empty_list` tốt hơn `test2`.

## Số thực

`0.1 + 0.2 == 0.3` là **False** trong Python. So sánh bằng sai số: `pytest.approx(...)` hoặc `abs(a - b) < 1e-9`.

## Test không thay thế suy nghĩ

Test chỉ chứng minh code đúng **với các input đã thử**. Vì vậy chọn test theo **các lỗi có thể xảy ra**, không chỉ copy ví dụ trong đề.


## Tóm tắt

1. Arrange – Act – Assert.
2. `pytest -q`; `pytest.approx` cho số thực; `pytest.raises` cho lỗi.
3. Mỗi test nhắm một lỗi cụ thể; tên test mô tả hành vi.
4. Bộ tối thiểu: bình thường, rỗng, 1 phần tử, âm, trùng, biên.
