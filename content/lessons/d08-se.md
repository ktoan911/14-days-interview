## Mục tiêu hôm nay

Hiểu **unit test** là gì, viết test theo mẫu **Arrange – Act – Assert** với `pytest`, biết **chọn test case** sao cho mỗi test nhắm một lỗi cụ thể, và phân biệt unit / integration / end-to-end test. Cuối bài là các câu interviewer hay hỏi về testing kèm câu trả lời mẫu bằng tiếng Anh.

## 1. Unit test là gì và để làm gì?

Một **unit test** là một đoạn code nhỏ, chạy tự động, kiểm tra **một hành vi** của một đơn vị nhỏ (thường là một hàm hoặc một class), không cần database hay mạng thật.

Hai mục tiêu chính:
- Bắt lỗi **trước** khi người dùng gặp.
- Chống **regression**: lần sửa sau không làm hỏng cái đang đúng. Test là "lưới an toàn" để bạn dám refactor.

Test tốt có các tính chất: **nhanh** (mili giây), **độc lập** (thứ tự chạy không quan trọng), **lặp lại được** (không phụ thuộc giờ hệ thống, random, mạng), và **tên mô tả hành vi**.

## 2. Arrange – Act – Assert với pytest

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
    readings = [4, 1, 3]                     # Arrange: chuẩn bị dữ liệu
    result = average(readings)               # Act: gọi hàm
    assert result == pytest.approx(8 / 3)    # Assert: kiểm tra (số thực dùng approx)

def test_average_of_negative_numbers():
    assert average([-2, -4]) == -3

def test_average_rejects_empty_list():
    with pytest.raises(ValueError):
        average([])

@pytest.mark.parametrize("values, expected", [([5], 5), ([2, 2], 2), ([1, 2], 1.5)])
def test_average_small_inputs(values, expected):
    assert average(values) == expected
```

Chạy: `pytest -q` → pytest tự tìm file `test_*.py` và hàm `test_*`. `parametrize` giúp chạy cùng một test với nhiều bộ dữ liệu mà không copy code.

Không có pytest? Thư viện chuẩn có `unittest`, ý tưởng giống hệt:

```python
import io
import unittest

def average(values: list[float]) -> float:
    if not values:
        raise ValueError("values must not be empty")
    return sum(values) / len(values)

class AverageTests(unittest.TestCase):
    def test_three_numbers(self):
        self.assertAlmostEqual(average([4, 1, 3]), 8 / 3)

    def test_rejects_empty_list(self):
        with self.assertRaises(ValueError):
            average([])

suite = unittest.defaultTestLoader.loadTestsFromTestCase(AverageTests)
result = unittest.TextTestRunner(stream=io.StringIO()).run(suite)
print(result.testsRun)   # 2
print(result.wasSuccessful())   # True
```

## 3. Chọn test thế nào? — mỗi test nhắm một lỗi

Ví dụ một hàm có bug kinh điển: khởi tạo `best = 0`.

```python
def largest(values: list[int]) -> int:
    best = 0                      # BUG: sai khi mọi số đều âm
    for v in values:
        if v > best:
            best = v
    return best

print(largest([3, 9, 4]))   # 9
print(largest([-5, -2, -8]))   # 0
```

Test với ví dụ "đẹp" `[3, 9, 4]` vẫn qua; chỉ test **toàn số âm** mới lộ bug (đáng lẽ là -2). Bài học: chọn test theo **các lỗi có thể xảy ra**, không chỉ copy ví dụ trong đề.

| Loại test | Ví dụ | Bắt lỗi gì |
|---|---|---|
| ví dụ bình thường | `[4, 1, 3]` | logic chính |
| rỗng | `[]` | crash / chia cho 0 |
| một phần tử | `[5]` | biên vòng lặp |
| giá trị âm | `[-2, -4]` | khởi tạo sai (ví dụ `best = 0`) |
| giá trị trùng / hòa | `[2, 2]` | luật hòa |
| biên kích thước | k = 1, k = n | off-by-one |
| input không đổi | so input trước/sau | side effect |

Tên test nên mô tả hành vi: `test_average_rejects_empty_list` tốt hơn `test2` — khi test fail, tên đã nói cái gì hỏng.

## 4. Số thực và những thứ không xác định

```python
import math
print(0.1 + 0.2 == 0.3)   # False
print(math.isclose(0.1 + 0.2, 0.3))   # True
```

So sánh số thực bằng sai số: `pytest.approx(...)`, `math.isclose`, hoặc `abs(a - b) < 1e-9`. Tương tự, code phụ thuộc **thời gian, random, mạng** thì truyền chúng vào như tham số (ví dụ truyền `now` hoặc `seed`) để test cố định được.

## 5. Unit, integration, end-to-end và test double

| Loại | Kiểm tra | Tốc độ | Số lượng nên có |
|---|---|---|---|
| Unit | một hàm/class, phụ thuộc được giả lập | rất nhanh | nhiều nhất |
| Integration | vài thành phần thật cùng nhau (code + database thật) | trung bình | vừa phải |
| End-to-end | cả hệ thống như người dùng thật (UI → API → DB) | chậm, dễ "flaky" | ít |

Đây là **test pyramid**: đáy rộng là unit test, đỉnh hẹp là E2E.

Khi hàm gọi database hay API bên ngoài, unit test dùng **test double**: **stub** trả dữ liệu cố định, **mock** còn ghi lại "đã được gọi với tham số gì" để assert. Trong Python có `unittest.mock`. Đừng mock quá tay: nếu phải mock 5 thứ để test một hàm, đó là dấu hiệu hàm đang làm quá nhiều việc.

## Câu phỏng vấn thường gặp

**"What is the difference between a unit test and an integration test?"**

> A unit test checks one small piece of logic, like a single function, in isolation, with external dependencies replaced by fakes, so it is fast and points directly to the bug. An integration test checks that several real components work together, for example my code with a real database. I want many unit tests and fewer integration and end-to-end tests, following the test pyramid.

**"How do you decide which test cases to write?"**

> I start with a normal case, then think about how the code could break: empty input, a single element, negative numbers, duplicates, and boundary sizes like k equal to 1 or n. Each test targets one specific possible bug and has a name that describes the behaviour. I also test error cases, for example that invalid input raises the right exception.

**"What is mocking and when would you use it?"**

> Mocking means replacing a real dependency, like an HTTP client or a database, with a fake object that returns controlled data and records how it was called. I use it in unit tests to make them fast and deterministic. I avoid over-mocking, because tests that mock everything only test the mocks, so I still keep some integration tests with real components.

**"Does 100% code coverage mean the code is correct?"**

> No. Coverage only tells you which lines were executed, not whether the assertions checked the right things or whether important inputs were tried. A function can be fully covered and still fail on negative numbers. Coverage is useful to find untested code, but test quality matters more than the percentage.

## Tóm tắt

1. Unit test kiểm tra một hành vi nhỏ, chạy nhanh, độc lập, lặp lại được; là lưới an toàn chống regression.
2. Arrange – Act – Assert; `pytest -q`, `pytest.approx` cho số thực, `pytest.raises` cho lỗi, `parametrize` cho nhiều bộ dữ liệu.
3. Mỗi test nhắm một lỗi cụ thể: rỗng, 1 phần tử, số âm, trùng, biên; tên test mô tả hành vi.
4. Test pyramid: nhiều unit, ít integration, rất ít E2E; dùng mock/stub có chừng mực.
5. Coverage cao không có nghĩa là code đúng.
