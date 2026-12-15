## Mục tiêu hôm nay

Nắm vững những gì interviewer kỳ vọng khi hỏi về **REST API**: cấu trúc một HTTP request/response, ý nghĩa các **method** và tính **idempotent**, chọn **status code** đúng, **validate input** ở biên hệ thống, thiết kế **URL theo tài nguyên**, và **pagination**. Ví dụ xuyên suốt: API quản lý đơn hàng `/orders`.

## 1. HTTP: request và response

Client (trình duyệt, app mobile, service khác) gửi **request**, server trả **response**. Cả hai gồm: dòng đầu, **headers** (metadata), và **body** (dữ liệu, thường là JSON).

```http
POST /orders HTTP/1.1
Host: api.shop.example
Content-Type: application/json
Authorization: Bearer <token>

{"product_id": 7, "quantity": 2}
```

```http
HTTP/1.1 201 Created
Content-Type: application/json
Location: /orders/351

{"id": 351, "product_id": 7, "quantity": 2, "status": "pending"}
```

- Request: **method** + **path** (+ query string như `?status=paid`) + headers + body.
- Response: **status code** + headers + body. Header `Location` chỉ tới tài nguyên vừa tạo.
- HTTP là **stateless**: mỗi request phải mang đủ thông tin (ví dụ token), server không "nhớ" request trước.

## 2. Method, safe và idempotent

REST: URL là **danh từ** (tài nguyên), method là **động từ**.

| Method | Ý nghĩa | Ví dụ | Safe | Idempotent |
|---|---|---|---|---|
| GET | đọc | `GET /orders/351` | có | có |
| POST | tạo mới / hành động | `POST /orders` | không | **không** |
| PUT | thay thế toàn bộ | `PUT /orders/351` | không | có |
| PATCH | sửa một phần | `PATCH /orders/351` | không | không bắt buộc |
| DELETE | xóa | `DELETE /orders/351` | không | có |

- **Safe**: không thay đổi dữ liệu trên server.
- **Idempotent**: gọi 1 lần hay N lần thì **trạng thái server** như nhau. `DELETE /orders/351` hai lần: đơn vẫn bị xóa (lần hai có thể trả 404, nhưng trạng thái không đổi thêm). `POST /orders` hai lần: **hai đơn**.

Vì sao quan trọng? Mạng chập chờn → client **retry**. Retry GET/PUT/DELETE an toàn; retry POST có thể tạo trùng. Cách chống: client gửi header **`Idempotency-Key`** (một UUID cho mỗi lần bấm "Đặt hàng"), server nhớ key đã xử lý:

```python
processed: dict[str, dict] = {}
orders: list[dict] = []

def create_order(body: dict, idempotency_key: str) -> dict:
    if idempotency_key in processed:          # retry: trả lại kết quả cũ
        return processed[idempotency_key]
    order = {"id": 350 + len(orders) + 1, **body}
    orders.append(order)
    processed[idempotency_key] = order
    return order

print(create_order({"product_id": 7}, "key-abc"))   # {'id': 351, 'product_id': 7}
print(create_order({"product_id": 7}, "key-abc"))   # {'id': 351, 'product_id': 7}
print(len(orders))   # 1
```

## 3. Status code — nhóm và mã hay dùng

| Nhóm | Ý nghĩa | Mã hay gặp |
|---|---|---|
| 2xx | thành công | 200 OK, 201 Created, 204 No Content |
| 3xx | chuyển hướng | 301 Moved Permanently, 304 Not Modified |
| 4xx | lỗi **phía client** | 400 Bad Request, 401 Unauthorized, 403 Forbidden, 404 Not Found, 409 Conflict, 422 Unprocessable Content, 429 Too Many Requests |
| 5xx | lỗi **phía server** | 500 Internal Server Error, 502 Bad Gateway, 503 Service Unavailable |

Những cặp hay bị hỏi:
- **401 vs 403**: 401 = chưa xác thực (không có/sai token); 403 = đã biết bạn là ai nhưng **không có quyền**.
- **400 vs 422**: 400 = request hỏng (JSON sai cú pháp); 422 = cú pháp đúng nhưng dữ liệu vi phạm quy tắc (`quantity: -3`). Nhiều API dùng 400 cho cả hai — quan trọng là **nhất quán**.
- **404 vs 409**: 404 = tài nguyên không tồn tại; 409 = xung đột trạng thái (hủy đơn đã giao, email đã tồn tại).
- **500**: chỉ dành cho lỗi của server; **không** dùng 500 cho input sai.

## 4. Validate input ở biên và định dạng lỗi nhất quán

Không bao giờ tin dữ liệu từ client. Kiểm tra ngay khi request vào, trước khi chạm database:

```python
def validate_order(body: dict) -> list[str]:
    errors = []
    if not isinstance(body.get("product_id"), int):
        errors.append("product_id must be an integer")
    qty = body.get("quantity")
    if not isinstance(qty, int) or qty < 1:
        errors.append("quantity must be an integer >= 1")
    return errors

print(validate_order({"product_id": 7, "quantity": 2}))   # []
print(validate_order({"product_id": 7, "quantity": -3}))   # ['quantity must be an integer >= 1']
print(len(validate_order({})))   # 2
```

Có lỗi → trả 400/422 với body có cấu trúc cố định để client xử lý tự động:

```json
{
  "error": {
    "code": "invalid_quantity",
    "message": "quantity must be at least 1",
    "field": "quantity"
  }
}
```

Không trả **200** kèm chữ "error", không để lộ stack trace hay câu SQL nội bộ ra ngoài.

## 5. Thiết kế URL theo tài nguyên

| Nên | Không nên | Vì sao |
|---|---|---|
| `GET /orders` | `GET /getAllOrders` | method đã là động từ |
| `GET /orders/351` | `GET /order?id=351` | id là một phần định danh tài nguyên |
| `GET /customers/1/orders` | `GET /ordersOfCustomer/1` | quan hệ cha–con thể hiện bằng đường dẫn |
| `GET /orders?status=paid&sort=-created_at` | `GET /paidOrdersSorted` | lọc/sắp xếp dùng query string |
| `POST /orders/351/cancel` | `GET /cancelOrder/351` | hành động thay đổi dữ liệu không bao giờ dùng GET |

Danh từ số nhiều, chữ thường, nối bằng `-`. Khi cần thay đổi không tương thích, dùng **versioning**: `/v1/orders` → `/v2/orders`.

## 6. Pagination — không trả cả triệu dòng một lần

**Offset pagination**: `GET /orders?limit=20&offset=40` — dễ hiểu, nhảy tới trang bất kỳ; nhưng chậm với offset lớn (database vẫn phải bỏ qua 40 dòng đầu) và bị lệch khi có dòng mới chèn vào giữa lúc đang lật trang.

**Cursor pagination**: `GET /orders?limit=20&after=351` — server trả kèm `next_cursor` (ví dụ id cuối trang). Ổn định và nhanh (dùng index: `WHERE id > 351`), nhưng không nhảy tới "trang 50" được.

```python
all_ids = list(range(1, 8))   # id các đơn: 1..7

def page_by_cursor(after: int, limit: int) -> dict:
    items = [i for i in all_ids if i > after][:limit]
    next_cursor = items[-1] if len(items) == limit else None
    return {"items": items, "next_cursor": next_cursor}

print(page_by_cursor(0, 3))   # {'items': [1, 2, 3], 'next_cursor': 3}
print(page_by_cursor(3, 3))   # {'items': [4, 5, 6], 'next_cursor': 6}
print(page_by_cursor(6, 3))   # {'items': [7], 'next_cursor': None}
```

## Câu phỏng vấn thường gặp

**"What does idempotent mean, and which HTTP methods are idempotent?"**

> An operation is idempotent if doing it once or many times leaves the server in the same state. GET, PUT and DELETE are idempotent, POST is not, and PATCH is not guaranteed to be. This matters because clients retry on network failures; to make POST safe to retry, the client can send an idempotency key and the server returns the stored result for a repeated key.

**"What is the difference between 401 and 403?"**

> 401 Unauthorized means the request is not authenticated: the token is missing, invalid or expired, so the client should log in again. 403 Forbidden means the server knows who you are, but you do not have permission for this resource. Logging in again will not fix a 403.

**"How would you design a REST API for orders?"**

> I would model orders as a resource: `GET /orders` with filters and pagination, `POST /orders` to create, `GET /orders/{id}` to read, `PATCH /orders/{id}` to update, and an explicit action like `POST /orders/{id}/cancel`. I would validate input at the boundary and return 201 with a Location header on create, 404 for missing orders and 400 or 422 with a consistent error body for invalid data. I would also version the API and support an idempotency key on order creation.

**"Offset or cursor pagination — which would you choose?"**

> Offset pagination is simple and lets users jump to any page, so it is fine for small admin tables. For large or frequently changing data, like a feed, I prefer cursor pagination: it uses an indexed condition like `id > last_seen`, so it stays fast and does not skip or duplicate items when new rows are inserted.

## Tóm tắt

1. URL = tài nguyên (danh từ số nhiều); method = hành động; HTTP là stateless.
2. GET/PUT/DELETE idempotent, POST thì không → dùng `Idempotency-Key` để retry an toàn.
3. 2xx thành công, 4xx lỗi client, 5xx lỗi server; phân biệt 401/403, 400/422, 404/409.
4. Validate input ở biên, lỗi có định dạng nhất quán, không lộ chi tiết nội bộ.
5. Pagination: offset đơn giản; cursor nhanh và ổn định cho dữ liệu lớn.
