## Mục tiêu hôm nay

Đi sâu hơn vào database — phần interviewer dùng để phân biệt "biết viết SQL" với "hiểu database chạy thế nào": **index** hoạt động ra sao (trực giác B-tree, composite index), **transaction và ACID**, các **isolation level**, lỗi hiệu năng **N+1 query**, và khi nào chọn **SQL hay NoSQL**. Các ví dụ chạy bằng `sqlite3` (in-memory) có sẵn trong Python.

## 1. Index: trực giác B-tree

Không có index, tìm `WHERE customer_id = 7` trong 10 triệu dòng = **quét toàn bảng**, O(n). Index (thường là **B-tree**, chính xác hơn là B+tree) là một cây **đã sắp xếp theo giá trị cột**, mỗi node chứa hàng trăm khóa:

```text
                    [ 300 | 600 ]
                 /        |        \
       [100|200]      [400|500]      [700|800]
       /   |   \       ...             ...
   lá: (customer_id → vị trí dòng), sắp xếp, nối với nhau
```

- Mỗi bước đi xuống loại bỏ phần lớn dữ liệu → tìm một giá trị mất O(log n). Vì mỗi node rất "rộng", cây chỉ cao 3–4 tầng cho hàng triệu dòng → vài lần đọc đĩa.
- Lá được sắp xếp và nối nhau → **range query** (`BETWEEN`, `>`), `ORDER BY` trên cột đó cũng nhanh.
- **Vì sao ghi chậm hơn?** Mỗi INSERT/UPDATE/DELETE phải cập nhật **mọi** index của bảng (chèn khóa, đôi khi tách node). Bảng có 8 index → một lần ghi thành 9 lần ghi. Index cũng tốn dung lượng.

**Composite index** `(customer_id, status)` sắp xếp theo `customer_id` trước, trong cùng `customer_id` mới theo `status` — như danh bạ sắp theo họ rồi đến tên. Hệ quả: **quy tắc tiền tố trái (leftmost prefix)**: index dùng được cho `customer_id = ?` và `customer_id = ? AND status = ?`, nhưng **không** dùng được cho riêng `status = ?` (giống tra danh bạ chỉ biết tên mà không biết họ).

```python
import sqlite3

db = sqlite3.connect(":memory:")
db.execute("CREATE TABLE orders (id INTEGER PRIMARY KEY, customer_id INTEGER, status TEXT, total INTEGER)")
rows = [(i % 100, "paid" if i % 3 else "new", i) for i in range(1000)]
db.executemany("INSERT INTO orders (customer_id, status, total) VALUES (?, ?, ?)", rows)

def uses_index(sql: str) -> bool:
    plan = " ".join(row[3] for row in db.execute("EXPLAIN QUERY PLAN " + sql))
    return "USING INDEX" in plan

by_customer = "SELECT * FROM orders WHERE customer_id = 7"
print(uses_index(by_customer))   # False
db.execute("CREATE INDEX idx_customer_status ON orders (customer_id, status)")
print(uses_index(by_customer))   # True
print(uses_index("SELECT * FROM orders WHERE customer_id = 7 AND status = 'paid'"))   # True
print(uses_index("SELECT * FROM orders WHERE status = 'paid'"))   # False
```

Nguyên tắc chọn thứ tự cột: cột lọc bằng `=` thường xuyên nhất đứng trước; cột dùng cho range/sort đứng sau. Index hiệu quả nhất trên cột **chọn lọc cao** (nhiều giá trị khác nhau như `email`), kém hiệu quả trên cột chỉ có 2 giá trị như `is_active`.

## 2. Transaction và ACID

**Transaction** = một nhóm thao tác được xử lý như **một đơn vị**: tất cả thành công, hoặc không có gì xảy ra. Ví dụ kinh điển: chuyển tiền phải vừa trừ tài khoản A vừa cộng tài khoản B.

| Tính chất | Ý nghĩa | Ví dụ chuyển tiền |
|---|---|---|
| **Atomicity** | tất cả hoặc không gì cả | không bao giờ "đã cộng B nhưng chưa trừ A" |
| **Consistency** | luôn chuyển từ trạng thái hợp lệ sang trạng thái hợp lệ (constraint, foreign key) | số dư không âm |
| **Isolation** | các transaction chạy đồng thời không thấy trạng thái dở dang của nhau | người khác không thấy tiền "biến mất" giữa chừng |
| **Durability** | đã COMMIT thì không mất, kể cả khi mất điện | ghi vào log trên đĩa trước khi báo thành công |

```python
db.executescript("""
CREATE TABLE accounts (id INTEGER PRIMARY KEY, owner TEXT,
                       balance INTEGER NOT NULL CHECK (balance >= 0));
INSERT INTO accounts VALUES (1, 'An', 100), (2, 'Binh', 50);
""")

def transfer(src: int, dst: int, amount: int) -> bool:
    try:
        with db:   # BEGIN ... COMMIT, hoặc ROLLBACK nếu có exception
            db.execute("UPDATE accounts SET balance = balance + ? WHERE id = ?", (amount, dst))
            db.execute("UPDATE accounts SET balance = balance - ? WHERE id = ?", (amount, src))
        return True
    except sqlite3.IntegrityError:
        return False

def balances() -> list[int]:
    return [b for (b,) in db.execute("SELECT balance FROM accounts ORDER BY id")]

print(transfer(1, 2, 70), balances())   # True [30, 120]
print(transfer(1, 2, 50), balances())   # False [30, 120]
```

Lần thứ hai: lệnh cộng cho Binh đã chạy, nhưng lệnh trừ An vi phạm `CHECK (balance >= 0)` → cả transaction **rollback**, Binh không được cộng 50 "từ hư không".

## 3. Isolation level (ngắn gọn)

Isolation càng mạnh càng an toàn nhưng càng chậm (nhiều khóa/xung đột hơn). Ba hiện tượng cần biết:
- **Dirty read**: đọc dữ liệu transaction khác **chưa commit** (rồi nó rollback → bạn đã đọc thứ không bao giờ tồn tại).
- **Non-repeatable read**: đọc cùng một dòng hai lần trong một transaction mà ra hai giá trị (vì người khác vừa UPDATE và commit).
- **Phantom read**: chạy lại cùng truy vấn điều kiện mà **xuất hiện thêm/mất dòng** (vì người khác INSERT/DELETE).

| Isolation level | Dirty read | Non-repeatable read | Phantom |
|---|---|---|---|
| Read Uncommitted | có thể | có thể | có thể |
| Read Committed (mặc định PostgreSQL) | không | có thể | có thể |
| Repeatable Read (mặc định MySQL InnoDB) | không | không | có thể (theo chuẩn SQL) |
| Serializable | không | không | không |

## 4. N+1 query problem

Lỗi hiệu năng hay gặp nhất khi dùng ORM: lấy danh sách N đối tượng bằng **1** query, rồi trong vòng lặp lại query **thêm 1 lần cho mỗi đối tượng** → N+1 query. Với 1000 khách và mỗi query 2 ms, trang mất 2 giây.

```python
db.executescript("""
CREATE TABLE customers (id INTEGER PRIMARY KEY, name TEXT);
CREATE TABLE sales (id INTEGER PRIMARY KEY, customer_id INTEGER, total INTEGER);
INSERT INTO customers VALUES (1, 'An'), (2, 'Binh'), (3, 'Chi');
INSERT INTO sales VALUES (10, 1, 120), (11, 1, 80), (12, 2, 200);
""")
log: list[str] = []
db.set_trace_callback(log.append)   # ghi lại mọi câu SQL được chạy

result = {}
for cid, name in db.execute("SELECT id, name FROM customers ORDER BY id").fetchall():
    result[name] = [t for (t,) in db.execute("SELECT total FROM sales WHERE customer_id = ?", (cid,))]
print(result, len(log))   # {'An': [120, 80], 'Binh': [200], 'Chi': []} 4

log.clear()
joined: dict[str, list[int]] = {}
sql = "SELECT c.name, s.total FROM customers c LEFT JOIN sales s ON s.customer_id = c.id ORDER BY c.id, s.id"
for name, total in db.execute(sql):
    joined.setdefault(name, [])
    if total is not None:
        joined[name].append(total)
print(joined, len(log))   # {'An': [120, 80], 'Binh': [200], 'Chi': []} 1
db.set_trace_callback(None)
```

Cách sửa: dùng **JOIN**, hoặc một query `WHERE customer_id IN (...)` cho cả lô; trong ORM là **eager loading** (Django `select_related`/`prefetch_related`, SQLAlchemy `joinedload`/`selectinload`). Phát hiện bằng cách bật log SQL và đếm số query mỗi request.

## 5. SQL vs NoSQL

| | SQL (PostgreSQL, MySQL) | NoSQL (MongoDB, DynamoDB, Redis, Cassandra) |
|---|---|---|
| Mô hình dữ liệu | bảng, schema cố định, quan hệ qua foreign key | document, key-value, wide-column, graph; schema linh hoạt |
| Truy vấn | SQL mạnh: JOIN, GROUP BY, truy vấn tùy ý | thường tối ưu cho vài kiểu truy vấn đã biết trước; JOIN hạn chế |
| Transaction | ACID đầy đủ | thường giới hạn (một document/một key); nhiều hệ ưu tiên availability |
| Mở rộng | chủ yếu theo chiều dọc + read replica; sharding phức tạp hơn | thiết kế sẵn để scale ngang (sharding tự động) |
| Hợp với | dữ liệu có quan hệ, cần nhất quán: đơn hàng, thanh toán, tài khoản | lượng ghi rất lớn, dữ liệu bán cấu trúc, cache, session, log, feed |

Cách trả lời an toàn: **mặc định chọn SQL** (PostgreSQL) cho dữ liệu nghiệp vụ vì có quan hệ và cần transaction; chọn NoSQL khi có lý do cụ thể — truy cập theo key với tốc độ cực cao (Redis cho cache), schema thay đổi liên tục, hoặc khối lượng ghi vượt khả năng một máy. Nhiều hệ thống dùng **cả hai**.

## Câu phỏng vấn thường gặp

**"How does an index speed up queries, and why not index every column?"**

> An index is usually a B-tree kept sorted by the indexed column, so the database can find matching rows in logarithmic time instead of scanning the whole table, and range queries and sorting on that column become cheap. But every index takes storage and must be updated on every insert, update and delete, so writes get slower. I index columns that are frequently used in WHERE, JOIN or ORDER BY and have high selectivity, and I check the query plan to confirm they are used.

**"Does the column order in a composite index matter?"**

> Yes. A composite index on (customer_id, status) is sorted by customer_id first, then by status, so it can serve queries that filter on customer_id alone or on both columns, but not on status alone. This is the leftmost prefix rule. I usually put the columns used with equality filters first and range or sort columns last.

**"What is ACID?"**

> ACID describes the guarantees of a database transaction. Atomicity means all operations in the transaction succeed or none do; consistency means constraints are always respected; isolation means concurrent transactions do not see each other's partial work; and durability means committed data survives crashes. A money transfer is the classic example: debit and credit must happen together or not at all.

**"What is the N+1 query problem and how do you fix it?"**

> It happens when code runs one query to load a list of N items and then one more query per item to load related data, for example the orders of each customer, giving N+1 round trips. It is easy to miss with ORMs because the extra queries are hidden behind attribute access. I fix it with a JOIN or a single batched query using IN, which ORMs call eager loading, and I detect it by logging and counting queries per request.

**"When would you choose NoSQL over a relational database?"**

> I start with a relational database by default, because most business data is relational and benefits from transactions and flexible queries. I would pick NoSQL for a specific need: a key-value store like Redis for caching and sessions, a document store when the schema varies a lot, or a wide-column store when write volume is too high for one machine and access patterns are known in advance.

## Tóm tắt

1. Index (B-tree) giữ dữ liệu sắp xếp → tìm O(log n), range và ORDER BY nhanh; đổi lại tốn dung lượng và làm ghi chậm.
2. Composite index theo quy tắc tiền tố trái: `(a, b)` phục vụ `a` và `a + b`, không phục vụ riêng `b`.
3. Transaction: tất cả hoặc không gì cả; ACID = Atomicity, Consistency, Isolation, Durability.
4. Isolation level đánh đổi an toàn và tốc độ: dirty read, non-repeatable read, phantom.
5. N+1 query → sửa bằng JOIN / batch / eager loading; mặc định chọn SQL, dùng NoSQL khi có nhu cầu cụ thể.
