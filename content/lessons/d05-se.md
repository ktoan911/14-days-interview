## Class và instance

- **Class** = bản thiết kế: mô tả dữ liệu (thuộc tính) và hành vi (method).
- **Instance (object)** = một đối tượng cụ thể tạo từ class, có **trạng thái riêng**.

```python
class BankAccount:
    def __init__(self, owner: str, balance: float = 0):
        self.owner = owner          # thuộc tính của instance
        self.balance = balance

    def deposit(self, amount: float) -> None:
        if amount <= 0:
            raise ValueError("amount must be positive")
        self.balance += amount

    def __repr__(self) -> str:      # cách in đối tượng cho dễ đọc
        return f"BankAccount({self.owner!r}, {self.balance})"

alice = BankAccount("Alice", 100)
bob = BankAccount("Bob")
alice.deposit(50)
print(alice, bob)    # BankAccount('Alice', 150) BankAccount('Bob', 0)
```

- `__init__` chạy khi tạo instance, gán trạng thái ban đầu.
- `self` là **instance đang được gọi**: `alice.deposit(50)` ≈ `BankAccount.deposit(alice, 50)`.
- Mỗi instance có `balance` riêng: nạp tiền cho Alice không ảnh hưởng Bob.

## Thuộc tính của class vs của instance

```python
class Counter:
    created = 0                 # thuộc tính CLASS: dùng chung cho mọi instance

    def __init__(self):
        self.value = 0          # thuộc tính INSTANCE: riêng từng đối tượng
        Counter.created += 1

c1, c2 = Counter(), Counter()
c1.value += 5
print(c1.value, c2.value, Counter.created)   # 5 0 2
```

**Bẫy:** đặt list làm thuộc tính class (`items = []`) rồi `append` từ các instance → mọi instance dùng chung một list.

## Encapsulation (đóng gói) ở mức cơ bản

Đặt quy tắc vào method (ví dụ không cho nạp số âm) thay vì để code bên ngoài sửa `balance` tùy ý. Quy ước tên bắt đầu bằng `_` nghĩa là "nội bộ".

## Dataclass (gọn cho class chủ yếu chứa dữ liệu)

```python
from dataclasses import dataclass

@dataclass
class Point:
    x: float
    y: float

p = Point(1, 2)
print(p, p == Point(1, 2))   # Point(x=1, y=2) True
```


## Tóm tắt

1. Class = bản thiết kế; instance = đối tượng cụ thể.
2. `__init__` khởi tạo; `self` là instance hiện tại.
3. Thuộc tính instance riêng; thuộc tính class dùng chung.
4. Đặt quy tắc nghiệp vụ trong method.
