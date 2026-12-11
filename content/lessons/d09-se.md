## Inheritance (kế thừa) — quan hệ "là một" (is-a)

```python
class Shape:
    def area(self) -> float:
        raise NotImplementedError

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

Lợi ích: code dùng `Shape` chạy được với mọi lớp con (**polymorphism**).
Kiểm tra đúng: **mọi chỗ dùng lớp cha, thay bằng lớp con vẫn đúng**.

## Composition (kết hợp) — quan hệ "có một / dùng một" (has-a)

```python
class FileStorage:
    def save(self, name: str, data: str) -> str:
        return f"saved {name} to disk"

class MemoryStorage:                    # dùng trong test
    def __init__(self):
        self.items = {}
    def save(self, name: str, data: str) -> str:
        self.items[name] = data
        return f"saved {name} in memory"

class ReportService:
    def __init__(self, storage):        # ReportService CÓ MỘT storage
        self.storage = storage
    def publish(self, title: str) -> str:
        return self.storage.save(title, "report body")

print(ReportService(FileStorage()).publish("Q4"))     # saved Q4 to disk
print(ReportService(MemoryStorage()).publish("Q4"))   # saved Q4 in memory
```

`ReportService` **không phải** là một loại storage — nó **dùng** storage. Với composition:
- **thay thành phần** dễ dàng (đổi FileStorage ↔ database);
- **test dễ**: truyền `MemoryStorage` thay vì ghi file thật;
- tránh cây kế thừa sâu, mong manh khi lớp cha thay đổi.

## Chọn cái nào?

| Câu hỏi | Nếu đúng → |
|---|---|
| "X **là một** Y" và dùng X ở mọi chỗ cần Y đều hợp lý? | inheritance |
| "X **có / dùng** Y"? Cần thay Y khi chạy hoặc khi test? | composition |

Quy tắc phổ biến: **ưu tiên composition**, dùng inheritance khi quan hệ is-a thật sự rõ.

## Trách nhiệm của object

Mỗi class nên có **một lý do để thay đổi**. `ReportService` lo nội dung báo cáo; `Storage` lo lưu ở đâu.


## Tóm tắt

1. Inheritance = is-a; polymorphism qua lớp cha.
2. Composition = has-a; truyền thành phần vào `__init__`.
3. Composition dễ thay thế và dễ test.
4. Mỗi class một trách nhiệm.
