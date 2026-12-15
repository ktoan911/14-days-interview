## Mục tiêu hôm nay

Hiểu **SOLID** — 5 nguyên tắc thiết kế hướng đối tượng hay được hỏi nhất. Với mỗi nguyên tắc: ý tưởng một câu, một ví dụ "chưa tốt" và "tốt hơn" thật ngắn bằng Python, và bài học thực tế. Cuối bài là phần quan trọng không kém: **khi nào không nên áp dụng quá tay**.

| Chữ | Tên | Một câu |
|---|---|---|
| S | Single Responsibility | mỗi class chỉ có một lý do để thay đổi |
| O | Open/Closed | mở để mở rộng, đóng để sửa đổi |
| L | Liskov Substitution | lớp con thay được lớp cha mà không làm hỏng chương trình |
| I | Interface Segregation | đừng ép class phụ thuộc vào method nó không dùng |
| D | Dependency Inversion | phụ thuộc vào abstraction, không vào chi tiết cụ thể |

## 1. S — Single Responsibility Principle

"Một lý do để thay đổi" nghĩa là một class phục vụ **một nhóm yêu cầu**. Nếu đổi format báo cáo và đổi cách gửi email đều phải sửa cùng một class, class đó đang gánh hai việc.

```python
# Chưa tốt: class ReportManager.run() vừa tính tổng, vừa định dạng, vừa gửi email

# Tốt hơn: mỗi phần một trách nhiệm, ghép lại ở ngoài
def total_sales(sales: list[int]) -> int:
    return sum(sales)

def format_report(total: int) -> str:
    return f"Total: {total}"

print(total_sales([10, 20, 5]))                 # 35
print(format_report(total_sales([10, 20, 5])))  # 'Total: 35'
```

**Thực tế:** phần tính toán giờ test được mà không cần gửi email thật; đổi format không đụng tới logic.

## 2. O — Open/Closed Principle

Thêm hành vi mới bằng cách **thêm code mới**, không phải sửa code đã chạy ổn. Dấu hiệu vi phạm: chuỗi `if/elif` theo loại, cứ thêm loại là phải mở hàm cũ ra sửa.

```python
# Chưa tốt: thêm loại giảm giá mới = sửa hàm này
def discount_bad(kind: str, price: float) -> float:
    if kind == "student":
        return price * 0.8
    return price                         # ...rồi elif "vip", elif "tet", ...

# Tốt hơn: mỗi chính sách là một object; thêm loại = thêm class
class StudentDiscount:
    def apply(self, price: float) -> float:
        return price * 0.8

class BlackFriday:                       # thêm mới, không sửa gì cũ
    def apply(self, price: float) -> float:
        return price - 50

def final_price(price: float, policy) -> float:
    return policy.apply(price)

print([final_price(100, StudentDiscount()), final_price(100, BlackFriday())])   # [80.0, 50]
```

## 3. L — Liskov Substitution Principle

Bất kỳ chỗ nào dùng lớp cha, thay bằng lớp con phải **vẫn đúng**. Lớp con không được "phá hợp đồng": ném lỗi ở method lớp cha hứa hỗ trợ, đòi điều kiện đầu vào khắt khe hơn, hay trả kết quả trái kỳ vọng.

```python
# Chưa tốt: Penguin "là một" Bird nhưng phá hợp đồng fly()
class Bird:
    def fly(self) -> str: return "flying"

class Penguin(Bird):
    def fly(self) -> str: raise NotImplementedError("penguins can't fly")

# Tốt hơn: chỉ hứa những gì mọi lớp con làm được
class Animal:
    def move(self) -> str:
        return "moving"

class Sparrow(Animal):
    def move(self) -> str:
        return "flying"

class Emperor(Animal):
    def move(self) -> str:
        return "swimming"

print([a.move() for a in [Sparrow(), Emperor()]])   # ['flying', 'swimming']
```

## 4. I — Interface Segregation Principle

Nhiều interface nhỏ, đúng vai trò tốt hơn một interface "to đùng". Nếu một class phải cài đặt method chỉ để `raise NotImplementedError` hoặc để trống, interface đang quá rộng.

```python
from abc import ABC, abstractmethod

# Chưa tốt (chỉ mô tả): class Machine có print(), scan(), fax()
# -> máy in đơn giản bị ép cài scan() và fax() vô nghĩa.

# Tốt hơn: tách theo vai trò, class chỉ nhận đúng vai nó làm được
class Printer(ABC):
    @abstractmethod
    def print_doc(self, doc: str) -> str: ...

class Scanner(ABC):
    @abstractmethod
    def scan(self) -> str: ...

class SimplePrinter(Printer):            # chỉ nhận vai Printer
    def print_doc(self, doc: str) -> str:
        return "printed " + doc

print([isinstance(SimplePrinter(), Printer), isinstance(SimplePrinter(), Scanner)])   # [True, False]
```

## 5. D — Dependency Inversion Principle

Logic nghiệp vụ (high-level) không nên tự tạo chi tiết hạ tầng (low-level) như database cụ thể; cả hai cùng phụ thuộc vào một **abstraction**. Cách làm phổ biến nhất: **dependency injection** — truyền dependency vào qua constructor.

```python
# Chưa tốt: trong __init__ tự tạo self.db = MySQLDatabase("prod-host") -> test cần DB thật
# Tốt hơn: nhận bất kỳ object nào có save(); test truyền bản giả
class InMemoryRepo:
    def __init__(self):
        self.rows = []
    def save(self, order: dict) -> None:
        self.rows.append(order)

class OrderService:
    def __init__(self, repo):
        self.repo = repo
    def place(self, item: str, qty: int) -> dict:
        order = {"item": item, "qty": qty}
        self.repo.save(order)
        return order

repo = InMemoryRepo()
OrderService(repo).place("book", 2)
print(repo.rows)   # [{'item': 'book', 'qty': 2}]
```

"Inversion" nghĩa là chiều phụ thuộc bị đảo: thay vì nghiệp vụ phụ thuộc vào MySQL, MySQL adapter phải tuân theo interface mà nghiệp vụ định nghĩa.

## 6. Đừng over-engineer

SOLID là **công cụ để giảm chi phí thay đổi**, không phải luật bắt buộc mọi chỗ.

- Có đúng **một** loại giảm giá và không ai nói sẽ có thêm? Một hàm `if` đơn giản là đủ. Áp dụng Open/Closed khi thay đổi **thực sự lặp lại** (quy tắc "rule of three": lần thứ ba mới trừu tượng hóa).
- Mười class, năm interface cho một script 50 dòng làm code **khó đọc hơn**. Trong Python, hàm và duck typing thường thay được cho cả cây interface; `ABC` chỉ cần khi muốn ép buộc hợp đồng rõ ràng.
- Dấu hiệu bạn đang làm quá: abstraction chỉ có đúng một cài đặt và không ai cần thay; phải nhảy qua 4 file để hiểu một tính năng nhỏ.

## Câu phỏng vấn thường gặp

### 1. "What does SOLID stand for?"
> Single Responsibility: a class should have one reason to change. Open/Closed: extend behaviour by adding code rather than modifying working code. Liskov Substitution: a subclass must be usable anywhere its parent is expected. Interface Segregation: prefer small, focused interfaces. Dependency Inversion: high-level logic depends on abstractions, not concrete details.

### 2. "Can you give an example of the Liskov Substitution Principle being violated?"
> A classic example is `Square` inheriting from `Rectangle`. Code that sets width and height independently and expects area to be width times height breaks when given a `Square`, because setting one side changes the other. So `Square` cannot safely substitute for `Rectangle`, and inheritance is the wrong model there.

### 3. "How does dependency injection help with testing?"
> With dependency injection, a class receives its dependencies, such as a repository or HTTP client, through its constructor instead of creating them itself. In tests I can pass an in-memory or fake implementation, so the test is fast, deterministic and does not need a real database or network. It also makes it easy to swap implementations in production.

### 4. "Can applying SOLID go too far?"
> Yes. Adding interfaces and layers for changes that never happen makes code harder to read and navigate. I start simple and introduce abstractions when there is a real need, for example a second implementation or a test that requires a fake. SOLID is a tool to reduce the cost of change, not a goal by itself.

## Tóm tắt

1. S: một class, một lý do để thay đổi — tách tính toán, định dạng, I/O.
2. O: thêm hành vi bằng class/hàm mới thay vì sửa chuỗi `if/elif` cũ.
3. L: lớp con phải giữ đúng hợp đồng của lớp cha; vi phạm thì đừng dùng kế thừa.
4. I + D: interface nhỏ theo vai trò; nhận dependency qua constructor để dễ thay và dễ test.
5. Áp dụng khi thay đổi thực sự lặp lại — tránh over-engineering.
