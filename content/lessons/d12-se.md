## Mục tiêu hôm nay

Viết và đọc được các câu SQL mà phỏng vấn junior hay yêu cầu: `SELECT … WHERE … ORDER BY`, **JOIN** (INNER vs LEFT), **GROUP BY** + **HAVING**, hiểu **thứ tự thực thi** của một câu SQL, tránh dòng trùng ngoài ý muốn, và biết **index** dùng để làm gì. Mọi ví dụ chạy thật bằng `sqlite3` có sẵn trong Python.

## 1. Dữ liệu mẫu

**customers**

| id | name |
|---|---|
| 1 | An |
| 2 | Binh |
| 3 | Chi |

**orders**

| id | customer_id | total |
|---|---|---|
| 10 | 1 | 120 |
| 11 | 1 | 80 |
| 12 | 2 | 200 |

```python
import sqlite3

db = sqlite3.connect(":memory:")
db.executescript("""
CREATE TABLE customers (id INTEGER PRIMARY KEY, name TEXT NOT NULL);
CREATE TABLE orders (
    id INTEGER PRIMARY KEY,
    customer_id INTEGER NOT NULL REFERENCES customers(id),
    total INTEGER NOT NULL
);
INSERT INTO customers VALUES (1, 'An'), (2, 'Binh'), (3, 'Chi');
INSERT INTO orders VALUES (10, 1, 120), (11, 1, 80), (12, 2, 200);
""")

def query(sql: str) -> list[list]:
    return [list(row) for row in db.execute(sql)]
```

`PRIMARY KEY` định danh duy nhất mỗi dòng; `customer_id` là **foreign key** trỏ tới `customers.id` — đây là quan hệ **một–nhiều** (một khách, nhiều đơn).

## 2. SELECT, WHERE, ORDER BY, LIMIT

```sql
SELECT id, total
FROM orders
WHERE total > 100
ORDER BY total DESC
LIMIT 10;
```

```python
print(query("SELECT id, total FROM orders WHERE total > 100 ORDER BY total DESC"))   # [[12, 200], [10, 120]]
```

Lưu ý với `NULL`: phải viết `WHERE col IS NULL`, **không** phải `= NULL` (so sánh với NULL luôn ra "không biết", không phải true).

## 3. JOIN — ghép hai bảng theo điều kiện

```sql
SELECT c.name, o.id AS order_id, o.total
FROM customers AS c
JOIN orders AS o ON o.customer_id = c.id;
```

```python
print(query("SELECT c.name, o.id, o.total FROM customers c JOIN orders o ON o.customer_id = c.id ORDER BY o.id"))   # [['An', 10, 120], ['An', 11, 80], ['Binh', 12, 200]]
print(query("SELECT c.name, o.id FROM customers c LEFT JOIN orders o ON o.customer_id = c.id ORDER BY c.id, o.id"))   # [['An', 10], ['An', 11], ['Binh', 12], ['Chi', None]]
```

- `JOIN` (INNER JOIN) chỉ giữ các cặp dòng **khớp điều kiện ON**.
- **An xuất hiện 2 lần** vì An có 2 đơn. Đúng nếu muốn liệt kê từng đơn; **sai** nếu đang đếm khách.
- **Chi không có trong INNER JOIN** vì chưa có đơn. `LEFT JOIN` giữ mọi dòng bảng trái; cột bên phải là `NULL` (Python in ra `None`).
- Mẹo tìm "khách chưa từng mua": `LEFT JOIN … WHERE o.id IS NULL`.

```python
print(query("SELECT c.name FROM customers c LEFT JOIN orders o ON o.customer_id = c.id WHERE o.id IS NULL"))   # [['Chi']]
```

## 4. GROUP BY, HAVING — một dòng mỗi nhóm

```sql
SELECT c.name, COUNT(o.id) AS orders, COALESCE(SUM(o.total), 0) AS spent
FROM customers AS c
LEFT JOIN orders AS o ON o.customer_id = c.id
GROUP BY c.id, c.name
ORDER BY c.id;
```

```python
spent_sql = """
SELECT c.name, COUNT(o.id), COALESCE(SUM(o.total), 0)
FROM customers c LEFT JOIN orders o ON o.customer_id = c.id
GROUP BY c.id, c.name ORDER BY c.id
"""
print(query(spent_sql))   # [['An', 2, 200], ['Binh', 1, 200], ['Chi', 0, 0]]
```

- `COUNT(o.id)` đếm giá trị **khác NULL** nên Chi được 0; `COUNT(*)` sẽ cho Chi 1 (đếm cả dòng NULL) — lỗi rất hay gặp.
- `COALESCE(x, 0)` đổi NULL thành 0.
- **WHERE lọc dòng trước khi gộp; HAVING lọc nhóm sau khi gộp.** "Khách có từ 2 đơn trở lên":

```python
having_sql = "SELECT customer_id, COUNT(*) FROM orders GROUP BY customer_id HAVING COUNT(*) >= 2"
print(query(having_sql))   # [[1, 2]]
```

## 5. Thứ tự thực thi và cách tránh dòng trùng

SQL được **viết** theo thứ tự SELECT → FROM → …, nhưng được **thực thi** theo thứ tự logic:

```text
FROM / JOIN → WHERE → GROUP BY → HAVING → SELECT → ORDER BY → LIMIT
```

Vì vậy không dùng được alias của SELECT trong WHERE (WHERE chạy trước), nhưng thường dùng được trong ORDER BY.

Checklist khi JOIN ra kết quả lạ:
1. Biết **quan hệ** giữa hai bảng (một–một, một–nhiều, nhiều–nhiều).
2. Kiểm tra **điều kiện ON** đúng cột khóa (thiếu điều kiện → nhân chéo mọi dòng: 3 × 3 = 9 dòng).
3. **Đếm số dòng** trước và sau JOIN.
4. Cần một dòng mỗi thực thể → **GROUP BY** có chủ đích; đừng dùng `DISTINCT` để che lỗi JOIN sai.

## 6. Index — mục đích

Không có index, `WHERE customer_id = 1` buộc database **quét toàn bảng** (full table scan). Index trên cột hay dùng để lọc, ghép, sắp xếp (ví dụ `orders.customer_id`) giống **mục lục sách**: nhảy thẳng tới các dòng khớp.

```sql
CREATE INDEX idx_orders_customer_id ON orders (customer_id);
```

Đổi lại: index tốn bộ nhớ và làm **ghi** (INSERT/UPDATE/DELETE) chậm hơn vì phải cập nhật cả index. Primary key luôn có index sẵn. Day 13 sẽ đi sâu vào cách index hoạt động.

## Câu phỏng vấn thường gặp

**"What is the difference between INNER JOIN and LEFT JOIN?"**

> An INNER JOIN returns only the rows that have a match in both tables according to the ON condition. A LEFT JOIN returns every row from the left table, and fills the right side with NULL when there is no match. For example, to list all customers including those without orders, I need a LEFT JOIN; to find customers who never ordered, I add `WHERE orders.id IS NULL`.

**"What is the difference between WHERE and HAVING?"**

> WHERE filters individual rows before grouping, while HAVING filters groups after GROUP BY and aggregation. So a condition on a raw column like `total > 100` goes in WHERE, and a condition on an aggregate like `COUNT(*) >= 2` goes in HAVING.

**"Write a query that returns the total amount spent by each customer, including customers with no orders."**

> I would LEFT JOIN customers to orders on `orders.customer_id = customers.id`, group by the customer id and name, and select `COALESCE(SUM(orders.total), 0)`. The LEFT JOIN keeps customers without orders, and COALESCE turns their NULL sum into 0. I would count with `COUNT(orders.id)` rather than `COUNT(*)`, so those customers get 0 orders instead of 1.

**"What is an index and what does it cost?"**

> An index is a separate data structure, usually a B-tree, that lets the database find rows by a column value without scanning the whole table, like the index of a book. It makes reads with WHERE, JOIN and ORDER BY on that column much faster. The cost is extra storage and slower writes, because every insert, update or delete must also update the index, so I only index columns that queries actually filter or join on.

## Tóm tắt

1. SELECT … FROM … WHERE … ORDER BY … LIMIT; so sánh NULL bằng `IS NULL`.
2. INNER JOIN giữ cặp dòng khớp ON; LEFT JOIN giữ cả dòng bên trái không khớp (NULL).
3. Một–nhiều → dòng lặp; GROUP BY để gộp; `COUNT(col)` bỏ qua NULL, `COUNT(*)` thì không.
4. WHERE lọc dòng trước khi gộp, HAVING lọc nhóm sau khi gộp; nhớ thứ tự thực thi.
5. Index giúp đọc nhanh (lọc/ghép/sắp xếp) nhưng tốn bộ nhớ và làm ghi chậm hơn.
