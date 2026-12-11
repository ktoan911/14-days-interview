## SQL cơ bản qua một ví dụ

Hai bảng:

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

## SELECT, WHERE, ORDER BY

```sql
SELECT id, total
FROM orders
WHERE total > 100
ORDER BY total DESC;
-- 12 | 200
-- 10 | 120
```

## JOIN — ghép hai bảng theo điều kiện

```sql
SELECT c.name, o.id AS order_id, o.total
FROM customers AS c
JOIN orders AS o ON o.customer_id = c.id;
```

| name | order_id | total |
|---|---|---|
| An | 10 | 120 |
| An | 11 | 80 |
| Binh | 12 | 200 |

- `JOIN` (INNER JOIN) giữ các cặp dòng **khớp điều kiện ON**.
- **An xuất hiện 2 lần** vì An có 2 đơn — quan hệ **một–nhiều**. Đúng nếu muốn liệt kê từng đơn; **sai** nếu đang đếm khách.
- **Chi không xuất hiện** vì không có đơn. Muốn giữ cả khách chưa có đơn → `LEFT JOIN` (cột đơn sẽ là NULL).

## GROUP BY — một dòng mỗi khách

```sql
SELECT c.name, COUNT(o.id) AS orders, COALESCE(SUM(o.total), 0) AS spent
FROM customers AS c
LEFT JOIN orders AS o ON o.customer_id = c.id
GROUP BY c.id, c.name;
```

| name | orders | spent |
|---|---|---|
| An | 2 | 200 |
| Binh | 1 | 200 |
| Chi | 0 | 0 |

## Tránh dòng trùng ngoài ý muốn

1. Biết **quan hệ** giữa hai bảng (một–một, một–nhiều, nhiều–nhiều).
2. Kiểm tra **điều kiện ON** đúng cột khóa (thiếu điều kiện → nhân chéo mọi dòng).
3. **Đếm số dòng** trước và sau JOIN.
4. Cần một dòng mỗi thực thể → **GROUP BY** có chủ đích, không dùng `DISTINCT` để che lỗi JOIN sai.

## Index — mục đích

Index trên cột hay dùng để lọc/ghép (ví dụ `orders.customer_id`) giống **mục lục sách**: database tìm nhanh các dòng khớp thay vì quét toàn bảng. Đổi lại: tốn bộ nhớ và làm ghi (INSERT/UPDATE) chậm hơn một chút.


## Tóm tắt

1. SELECT … FROM … WHERE … ORDER BY.
2. JOIN giữ cặp dòng khớp ON; LEFT JOIN giữ cả dòng bên trái không khớp.
3. Một–nhiều → dòng lặp; GROUP BY để gộp.
4. Kiểm tra ON và số dòng; index cho cột lọc/ghép.
