## Mục tiêu hôm nay

**Design pattern** là lời giải đã được đặt tên cho các vấn đề thiết kế lặp đi lặp lại. Biết tên giúp bạn giao tiếp nhanh ("chỗ này dùng Strategy") và nhận ra cấu trúc trong framework. Hôm nay ôn 6 pattern junior hay được hỏi: **Singleton, Factory, Strategy, Observer, Adapter, Decorator** — mỗi cái: vấn đề nó giải quyết, ví dụ ngắn chạy được, và khi nào nên/không nên dùng. Ba nhóm kinh điển: **creational** (tạo object: Singleton, Factory), **behavioral** (phối hợp hành vi: Strategy, Observer), **structural** (ghép/bọc object: Adapter, Decorator).

## 1. Singleton — và vì sao thường bị khuyên tránh

**Vấn đề:** muốn cả chương trình chỉ có **đúng một** instance (ví dụ config, connection pool) và một điểm truy cập toàn cục.

```python
class AppConfig:
    _instance = None
    def __new__(cls):
        if cls._instance is None:
            cls._instance = super().__new__(cls)
            cls._instance.settings = {"debug": False}
        return cls._instance

a, b = AppConfig(), AppConfig()
a.settings["debug"] = True
print([a is b, b.settings["debug"]])   # [True, True]
```

**Vì sao hay bị chê:**
- Thực chất là **biến toàn cục** trá hình: ai cũng sửa được, và nó che giấu dependency (class gọi `AppConfig()` bên trong mà chữ ký không nói ra).
- **Khó test**: trạng thái rò rỉ giữa các test, khó thay bằng bản giả; còn cần lock nếu nhiều thread cùng tạo.

**Thay thế tốt hơn:** tạo một object duy nhất ở chỗ khởi động app rồi **truyền vào** (dependency injection, Day 3). Trong Python, một module cũng đã là singleton tự nhiên: `import config` ở đâu cũng nhận cùng một object.

## 2. Factory — gom logic "tạo object nào" vào một chỗ

**Vấn đề:** code gọi chỉ biết "tôi cần một exporter cho định dạng X", không muốn biết class cụ thể và cách khởi tạo.

```python
class CsvExporter:
    def export(self, rows: list[list]) -> str:
        return "\n".join(",".join(map(str, r)) for r in rows)

class TsvExporter:
    def export(self, rows: list[list]) -> str:
        return "\n".join("\t".join(map(str, r)) for r in rows)

def make_exporter(fmt: str):
    exporters = {"csv": CsvExporter, "tsv": TsvExporter}
    if fmt not in exporters:
        raise ValueError(f"unknown format: {fmt}")
    return exporters[fmt]()

print(make_exporter("csv").export([[1, 2], [3, 4]]).split("\n"))   # ['1,2', '3,4']
```

**Khi dùng:** việc chọn class phụ thuộc cấu hình/input lúc chạy, hoặc khởi tạo phức tạp. Thêm định dạng mới = thêm một dòng vào dict.

## 3. Strategy — đổi thuật toán mà không đổi code gọi

**Vấn đề:** cùng một việc (tính phí ship, sắp xếp, nén) có nhiều cách làm, chọn lúc chạy. Thay vì `if/elif`, gói mỗi cách thành một "chiến lược" có chung interface.

```python
def standard_shipping(weight_kg: float) -> int:
    return 20 + 5 * int(weight_kg)

def express_shipping(weight_kg: float) -> int:
    return 50 + 10 * int(weight_kg)

def checkout_total(subtotal: int, weight_kg: float, shipping) -> int:
    return subtotal + shipping(weight_kg)        # không biết, không cần biết chiến lược nào

print([checkout_total(100, 2, standard_shipping), checkout_total(100, 2, express_shipping)])   # [130, 170]
```

Trong Python, strategy thường chỉ là **một hàm** truyền vào — `sorted(items, key=...)` chính là Strategy. Không cần dựng class nếu không có trạng thái.

## 4. Observer — "khi có chuyện xảy ra, báo cho những ai quan tâm"

**Vấn đề:** một sự kiện (đơn hàng được đặt) cần kích hoạt nhiều việc (gửi email, trừ kho, ghi analytics), nhưng nơi phát sự kiện không nên biết hết những việc đó.

```python
class EventBus:
    def __init__(self):
        self.subscribers = []
    def subscribe(self, callback) -> None:
        self.subscribers.append(callback)
    def publish(self, event: str) -> None:
        for callback in self.subscribers:
            callback(event)

log = []
bus = EventBus()
bus.subscribe(lambda e: log.append("email:" + e))
bus.subscribe(lambda e: log.append("stock:" + e))
bus.publish("order#7")
print(log)   # ['email:order#7', 'stock:order#7']
```

Gặp ở: `addEventListener` trong UI, signal trong Django, pub/sub giữa các service (Kafka, Redis). **Cẩn thận:** quên unsubscribe gây rò rỉ bộ nhớ; quá nhiều listener làm luồng chạy khó lần theo.

## 5. Adapter — cắm "phích" lệch chuẩn vào "ổ" của bạn

**Vấn đề:** code của bạn mong một interface, nhưng thư viện bên thứ ba cung cấp interface khác. Adapter bọc thư viện đó và **dịch** lời gọi; đổi nhà cung cấp thì chỉ viết adapter mới, phần còn lại của app không biết gì.

```python
class LegacyWeatherApi:                  # thư viện cũ: trả độ F, tên method khác
    def get_temp_fahrenheit(self, city: str) -> float:
        return 212.0

class WeatherAdapter:                    # interface app mong đợi: celsius(city)
    def __init__(self, legacy: LegacyWeatherApi):
        self.legacy = legacy
    def celsius(self, city: str) -> float:
        return round((self.legacy.get_temp_fahrenheit(city) - 32) * 5 / 9, 1)

print(WeatherAdapter(LegacyWeatherApi()).celsius("Hanoi"))   # 100.0
```

## 6. Decorator pattern vs Python decorator

**Decorator pattern (GoF):** bọc một **object** bằng một object khác có **cùng interface**, thêm hành vi trước/sau khi chuyển tiếp lời gọi. Có thể bọc nhiều lớp chồng nhau.

```python
class PlainText:
    def render(self, s: str) -> str: return s

class Bold:                              # cùng interface render(), bọc object khác
    def __init__(self, inner):
        self.inner = inner
    def render(self, s: str) -> str:
        return "**" + self.inner.render(s) + "**"

print(Bold(Bold(PlainText())).render("hi"))   # '****hi****'
```

**Python decorator** (`@something`) là **cú pháp**: `@timer` trên `def f` nghĩa là `f = timer(f)`. Nó thường dùng để bọc **hàm** — đúng tinh thần Decorator pattern:

```python
import functools
def count_calls(func):
    @functools.wraps(func)               # giữ tên, docstring của hàm gốc
    def wrapper(*args, **kwargs):
        wrapper.calls += 1
        return func(*args, **kwargs)
    wrapper.calls = 0
    return wrapper

@count_calls
def add(a: int, b: int) -> int:
    return a + b

add(1, 2)
print([add(3, 4), add.calls, add.__name__])   # [7, 2, 'add']
```

Nhưng hai khái niệm **không đồng nhất**: Python decorator có thể không bọc gì cả (ví dụ `@app.route("/")` chỉ **đăng ký** hàm vào router, `@dataclass` sinh thêm method cho class), và Decorator pattern có thể cài đặt trong ngôn ngữ không có cú pháp `@`. Câu trả lời an toàn: *"Python decorators are a language feature that is often used to implement the Decorator pattern for functions."*

## Câu phỏng vấn thường gặp

### 1. "Why is the Singleton pattern often considered an anti-pattern?"
> A Singleton is essentially global mutable state with a nicer name. It hides dependencies, because classes reach for it internally instead of receiving it, and it makes tests harder since state leaks between tests and it is hard to replace with a fake. I prefer creating one instance at startup and passing it in through dependency injection.

### 2. "What is the difference between the Strategy and Factory patterns?"
> Factory is a creational pattern: it decides which concrete object to create based on input or configuration. Strategy is a behavioral pattern: it lets you swap the algorithm an object uses at runtime through a common interface. They are often combined, for example a factory that returns the right shipping strategy for a country.

### 3. "Are Python decorators the same as the Decorator pattern?"
> They are related but not identical. The Decorator pattern wraps an object with another object of the same interface to add behaviour. Python's `@` syntax is a language feature that replaces a function or class with the result of calling the decorator on it; it is often used to wrap functions, which matches the pattern, but it can also just register or modify things, like `@app.route` or `@dataclass`.

## Tóm tắt

1. Singleton: một instance toàn cục — dễ thành biến global, khó test; ưu tiên tạo một lần rồi truyền vào.
2. Factory gom quyết định "tạo class nào"; Strategy cho phép đổi thuật toán lúc chạy (trong Python thường là một hàm).
3. Observer tách nơi phát sự kiện khỏi các phản ứng; nhớ unsubscribe.
4. Adapter dịch interface của bên thứ ba sang interface app mong đợi.
5. Decorator pattern bọc object cùng interface; Python `@decorator` là cú pháp, thường dùng để bọc hàm nhưng không chỉ có vậy.
