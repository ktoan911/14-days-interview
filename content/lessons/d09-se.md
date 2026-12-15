## Mục tiêu hôm nay

Phân biệt **inheritance (kế thừa, quan hệ "là một")** và **composition (kết hợp, quan hệ "có một / dùng một")**, hiểu vì sao lời khuyên phổ biến là *"favor composition over inheritance"*, và biết giải thích polymorphism, abstract class, dependency injection bằng ví dụ nhỏ. Đây là chủ đề OOP mà gần như buổi phỏng vấn junior nào cũng chạm tới.

## 1. Inheritance — quan hệ "là một" (is-a)

```python
from abc import ABC, abstractmethod

class Shape(ABC):
    @abstractmethod
    def area(self) -> float:
        ...

class Rectangle(Shape):                 # Rectangle LÀ MỘT Shape
    def __init__(self, w: float, h: float):
        self.w, self.h = w, h

    def area(self) -> float:
        return self.w * self.h

class Circle(Shape):
    def __init__(self, r: float):
        self.r = r

    def area(self) -> float:
        return 3.14159 * self.r ** 2

shapes = [Rectangle(2, 3), Circle(1)]
print([round(s.area(), 2) for s in shapes])   # [6, 3.14]
```

- **Polymorphism**: code chỉ biết `Shape` (gọi `s.area()`) chạy được với mọi lớp con. Thêm `Triangle` không phải sửa vòng lặp.
- **Abstract base class** (`ABC` + `@abstractmethod`): lớp cha định nghĩa "hợp đồng"; không tạo được `Shape()` trực tiếp, và lớp con quên viết `area` sẽ báo lỗi ngay khi khởi tạo.

```python
try:
    Shape()
except TypeError:
    print("cannot instantiate")   # 'cannot instantiate'
```

Phép thử cho inheritance đúng là **Liskov Substitution Principle**: *mọi chỗ dùng lớp cha, thay bằng lớp con vẫn đúng*.

## 2. Khi inheritance đi sai

Ví dụ kinh điển: "hình vuông **là một** hình chữ nhật" — đúng trong toán, nhưng sai trong code nếu hình chữ nhật cho đổi chiều rộng độc lập:

```python
class MutableRect:
    def __init__(self, w: int, h: int):
        self.w, self.h = w, h
    def set_width(self, w: int) -> None:
        self.w = w
    def area(self) -> int:
        return self.w * self.h

class Square(MutableRect):
    def __init__(self, side: int):
        super().__init__(side, side)
    def set_width(self, w: int) -> None:   # giữ cho vuông: đổi cả hai cạnh
        self.w = self.h = w

def stretch(r: MutableRect) -> int:
    r.set_width(10)            # người gọi kỳ vọng: chỉ chiều rộng đổi
    return r.area()

print(stretch(MutableRect(2, 3)))   # 30
print(stretch(Square(3)))   # 100
```

Code viết cho `MutableRect` kỳ vọng 10 × 3 = 30, nhưng `Square` trả 100 → vi phạm Liskov. Các vấn đề khác của inheritance: cây kế thừa sâu khó đọc, lớp con phụ thuộc chi tiết bên trong lớp cha (**fragile base class**: sửa cha làm hỏng con).

## 3. Composition — quan hệ "có một / dùng một" (has-a)

```python
class FileStorage:
    def save(self, name: str, data: str) -> str:
        return f"saved {name} to disk"

class MemoryStorage:                    # dùng trong test
    def __init__(self):
        self.items: dict[str, str] = {}
    def save(self, name: str, data: str) -> str:
        self.items[name] = data
        return f"saved {name} in memory"

class ReportService:
    def __init__(self, storage):        # ReportService CÓ MỘT storage
        self.storage = storage
    def publish(self, title: str) -> str:
        return self.storage.save(title, "report body")

print(ReportService(FileStorage()).publish("Q4"))     # 'saved Q4 to disk'
memory = MemoryStorage()
print(ReportService(memory).publish("Q4"))   # 'saved Q4 in memory'
print(memory.items)   # {'Q4': 'report body'}
```

`ReportService` **không phải** là một loại storage — nó **dùng** storage. Việc truyền thành phần từ ngoài vào qua `__init__` gọi là **dependency injection**. Lợi ích:
- **thay thành phần** dễ dàng (FileStorage ↔ S3 ↔ database) mà không sửa `ReportService`;
- **test dễ**: truyền `MemoryStorage` thay vì ghi file thật;
- tránh cây kế thừa sâu, mong manh khi lớp cha thay đổi.

Python dùng **duck typing**: `ReportService` không cần biết class cụ thể, chỉ cần object có method `save`. Muốn ghi rõ hợp đồng cho type checker thì dùng `typing.Protocol`.

## 4. Chọn cái nào?

| Câu hỏi | Nếu đúng → |
|---|---|
| "X **là một** Y" và dùng X ở mọi chỗ cần Y đều hợp lý? | inheritance |
| "X **có / dùng** Y"? Cần thay Y khi chạy hoặc khi test? | composition |
| Chỉ muốn **tái sử dụng vài hàm** của Y? | composition (hoặc hàm dùng chung), không kế thừa |

| | Inheritance | Composition |
|---|---|---|
| Quan hệ | is-a | has-a / uses-a |
| Gắn kết | chặt (biết chi tiết lớp cha) | lỏng (chỉ biết interface) |
| Thay đổi lúc chạy | không | có (truyền object khác) |
| Test | phải dựng cả lớp cha | truyền fake vào |

Quy tắc phổ biến: **ưu tiên composition**, dùng inheritance khi quan hệ is-a thật sự rõ và nông (1–2 tầng), thường là kế thừa từ một abstract class.

## 5. Một lý do để thay đổi

Mỗi class nên có **một trách nhiệm** (Single Responsibility — chữ S trong SOLID). `ReportService` lo nội dung báo cáo; storage lo lưu ở đâu. Khi đổi nơi lưu, chỉ một class thay đổi.

## Câu phỏng vấn thường gặp

**"What is the difference between inheritance and composition?"**

> Inheritance models an "is-a" relationship: a subclass reuses and extends the behaviour of its parent, and can be used anywhere the parent is expected. Composition models a "has-a" relationship: an object holds other objects and delegates work to them. Inheritance couples the child tightly to the parent's implementation, while composition only depends on the interface of the component.

**"Why do people say 'favor composition over inheritance'?"**

> Because composition is more flexible and easier to test. You can swap a component at runtime or inject a fake in tests, and changes inside one component do not break the others. Deep inheritance trees are fragile: a change in the base class can silently break subclasses. I still use inheritance for clear, shallow is-a relationships, usually from an abstract base class.

**"What is polymorphism? Give an example."**

> Polymorphism means code can work with objects of different classes through a common interface. For example, a function that loops over a list of `Shape` objects and calls `area()` works for rectangles and circles without knowing their concrete types. Adding a new shape does not require changing that function.

**"What is the Liskov Substitution Principle?"**

> It says that objects of a subclass should be usable wherever the parent class is expected without breaking correctness. The classic violation is a `Square` that inherits from a mutable `Rectangle`: setting the width also changes the height, so code written for rectangles gets wrong results. If a subclass cannot keep the parent's promises, inheritance is the wrong tool.

## Tóm tắt

1. Inheritance = is-a; polymorphism qua lớp cha hoặc abstract class.
2. Kiểm tra bằng Liskov: thay lớp con vào chỗ lớp cha vẫn phải đúng (Square/Rectangle là phản ví dụ).
3. Composition = has-a; truyền thành phần vào `__init__` (dependency injection).
4. Composition gắn kết lỏng, dễ thay thế, dễ test → thường được ưu tiên.
5. Mỗi class một trách nhiệm.
