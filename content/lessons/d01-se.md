## Mục tiêu hôm nay

Ôn lại **lập trình hướng đối tượng (OOP)** ở mức mà phỏng vấn junior hay hỏi: class khác object thế nào, attribute và method là gì, và **4 trụ cột** (encapsulation, abstraction, inheritance, polymorphism). Với mỗi trụ cột: một ví dụ Python nhỏ chạy được + nó giúp gì trong code thật. Python chỉ là ngôn ngữ minh họa; ý tưởng giống hệt trong Java, C#, TypeScript.

## 1. Class và object

- **Class** = bản thiết kế (blueprint): mô tả một loại thứ có **dữ liệu** gì và **làm** được gì.
- **Object** (instance) = một thứ cụ thể được tạo từ bản thiết kế đó, có dữ liệu riêng.
- **Attribute** = dữ liệu gắn với object (`self.owner`, `self.balance`).
- **Method** = hàm gắn với object, thao tác trên dữ liệu của chính nó (`deposit`). Ví dụ đời thường: "bản vẽ căn hộ mẫu" là class; căn 1201 và căn 1505 là hai object.

```python
class BankAccount:
    bank_name = "VietBank"              # class attribute: dùng chung cho mọi object

    def __init__(self, owner: str, balance: int = 0):
        self.owner = owner              # instance attribute: riêng từng object
        self.balance = balance

    def deposit(self, amount: int) -> int:
        self.balance += amount
        return self.balance

a = BankAccount("An", 100)
b = BankAccount("Binh")
a.deposit(50)
print([a.balance, b.balance])            # [150, 0]
print(a.bank_name == b.bank_name)        # True
```

`self` chính là object đang được gọi: `a.deposit(50)` tương đương `BankAccount.deposit(a, 50)`. `__init__` là **constructor** — chạy khi tạo object để gán trạng thái ban đầu.

## 2. Encapsulation — đóng gói và bảo vệ trạng thái

**Ý tưởng:** gom dữ liệu và các thao tác hợp lệ trên dữ liệu đó vào cùng một chỗ, và **không cho bên ngoài sửa lung tung**. Object tự giữ các quy tắc (invariant) của mình, ví dụ "số dư không bao giờ âm".

```python
class Wallet:
    def __init__(self):
        self._balance = 0               # dấu _ = "nội bộ, đừng đụng trực tiếp"

    @property
    def balance(self) -> int:           # chỉ cho đọc, không cho gán
        return self._balance

    def withdraw(self, amount: int) -> bool:
        if amount <= 0 or amount > self._balance:
            return False                # từ chối thao tác phá vỡ quy tắc
        self._balance -= amount
        return True

    def top_up(self, amount: int) -> None:
        if amount > 0:
            self._balance += amount

w = Wallet()
w.top_up(30)
print([w.withdraw(100), w.withdraw(10), w.balance])   # [False, True, 20]
```

Python không có `private` thật như Java; quy ước `_name` là "nội bộ", còn `__name` bị đổi tên (name mangling) để khó đụng nhầm. Điều quan trọng không phải từ khóa mà là **mọi thay đổi trạng thái đi qua method có kiểm tra**.

**Trong code thật:** khi có bug "số dư bị âm", bạn chỉ cần xem `withdraw` thay vì tìm khắp codebase xem ai đã gán `balance = ...`.

## 3. Abstraction — chỉ lộ ra "cái gì", giấu "làm thế nào"

**Ý tưởng:** người dùng một thành phần chỉ cần biết **interface** (gọi method nào, nhận gì, trả gì), không cần biết chi tiết bên trong. Bạn lái xe bằng vô-lăng và chân ga, không cần hiểu hộp số.

```python
from abc import ABC, abstractmethod

class PaymentGateway(ABC):
    @abstractmethod
    def charge(self, amount: int) -> str: ...

class FakeGateway(PaymentGateway):
    def charge(self, amount: int) -> str:
        return f"charged {amount}"      # thật ra sẽ gọi API, ký request, retry...

try:
    PaymentGateway()                    # không tạo được object từ lớp trừu tượng
except TypeError:
    print("cannot instantiate")         # cannot instantiate
print(FakeGateway().charge(99))          # 'charged 99'
```

`ABC` + `@abstractmethod` ép mọi lớp con phải cài đặt `charge`. Code gọi `gateway.charge(...)` không quan tâm phía sau là Stripe, VNPay hay bản giả để test.

**Abstraction khác encapsulation thế nào?** Encapsulation **bảo vệ** dữ liệu bên trong object; abstraction **thiết kế** một giao diện đơn giản để che độ phức tạp. Chúng thường đi cùng nhau nhưng trả lời hai câu hỏi khác nhau.

## 4. Inheritance — tái sử dụng qua quan hệ "là một"

Lớp con (subclass) nhận lại attribute/method của lớp cha và có thể **override** (ghi đè) hoặc mở rộng. `super()` gọi phiên bản của lớp cha.

```python
class Employee:
    def __init__(self, name: str, salary: int):
        self.name, self.salary = name, salary

    def monthly_pay(self) -> int:
        return self.salary

class Manager(Employee):                 # Manager LÀ MỘT Employee
    def __init__(self, name: str, salary: int, bonus: int):
        super().__init__(name, salary)
        self.bonus = bonus

    def monthly_pay(self) -> int:        # override
        return super().monthly_pay() + self.bonus

print(Manager("Chi", 1000, 300).monthly_pay())   # 1300
```

Chỉ dùng khi quan hệ **is-a** thực sự đúng. Kế thừa sâu nhiều tầng làm code khó đọc và dễ vỡ — Day 9 sẽ so sánh kỹ inheritance với composition.

## 5. Polymorphism — cùng một lời gọi, nhiều hành vi

**Ý tưởng:** code gọi cùng một method trên nhiều kiểu object khác nhau, mỗi object tự phản ứng theo cách của mình. Nhờ đó ta tránh chuỗi `if type == ... elif ...`.

```python
class EmailNotifier:
    def send(self, msg: str) -> str:
        return "email: " + msg

class SmsNotifier:
    def send(self, msg: str) -> str:
        return "sms: " + msg[:10]

def notify_all(notifiers, msg: str) -> list[str]:
    return [n.send(msg) for n in notifiers]   # không cần biết n là loại gì

print(notify_all([EmailNotifier(), SmsNotifier()], "Order shipped"))   # ['email: Order shipped', 'sms: Order ship']
```

Hai lớp trên **không kế thừa** lớp chung nào mà vẫn đa hình được: Python dùng **duck typing** ("nếu nó có `send`, cứ gọi"). Trong Java/C#, bạn thường cần một `interface Notifier`. Muốn thêm `PushNotifier`? Chỉ viết lớp mới — `notify_all` không phải sửa.

## 6. Tóm lại bằng bảng

| Trụ cột | Một câu | Lợi ích thực tế |
|---|---|---|
| Encapsulation | dữ liệu + quy tắc ở cùng chỗ, sửa qua method | giữ invariant, bug dễ khoanh vùng |
| Abstraction | lộ interface, giấu chi tiết | đổi cài đặt không ảnh hưởng người gọi, dễ test bằng bản giả |
| Inheritance | lớp con tái sử dụng lớp cha (is-a) | bớt lặp code; nhưng dễ bị lạm dụng |
| Polymorphism | cùng lời gọi, hành vi theo kiểu object | thêm loại mới không sửa code cũ |

**Lỗi hay gặp:** tạo class cho mọi thứ dù một hàm là đủ; getter/setter cho từng field (mất ý nghĩa đóng gói); kế thừa chỉ để "mượn" vài method; dùng mutable default như `def __init__(self, items=[])` khiến mọi object dùng chung một list.

## Câu phỏng vấn thường gặp

### 1. "What is the difference between a class and an object?"
> A class is a blueprint that defines what data and behaviour a kind of thing has. An object is a concrete instance created from that class, with its own state. For example, `BankAccount` is a class, and the account of user An with balance 150 is an object. Many objects can share one class but hold different data.

### 2. "Explain the four pillars of OOP."
> Encapsulation bundles data with the methods that change it and protects invariants by hiding internal state. Abstraction exposes a simple interface and hides implementation details. Inheritance lets a subclass reuse and extend a parent class when there is a true is-a relationship. Polymorphism means the same method call works on different types, each with its own behaviour, so new types can be added without changing the calling code.

### 3. "What is the difference between encapsulation and abstraction?"
> Encapsulation is about protecting an object's internal state so it can only change through controlled methods. Abstraction is about designing an interface that hides complexity from the caller. A payment gateway class hides HTTP calls and signing (abstraction) and keeps its API keys and retry counters private (encapsulation).

### 4. "What is method overriding vs overloading?"
> Overriding is when a subclass provides its own implementation of a method defined in the parent, which is the basis of runtime polymorphism. Overloading is defining several methods with the same name but different parameter lists, resolved at compile time in languages like Java. Python does not support classic overloading; we usually use default arguments or `*args` instead.

## Tóm tắt

1. Class là bản thiết kế, object là thực thể có trạng thái riêng; attribute là dữ liệu, method là hành vi.
2. Encapsulation: mọi thay đổi trạng thái đi qua method có kiểm tra để giữ invariant.
3. Abstraction: người gọi chỉ thấy interface; chi tiết có thể thay mà không ảnh hưởng ai.
4. Inheritance cho quan hệ is-a thật sự; đừng lạm dụng (xem Day 9).
5. Polymorphism (và duck typing trong Python) giúp thêm loại mới mà không sửa code cũ.
