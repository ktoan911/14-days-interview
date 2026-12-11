## HTTP: request và response

Client (trình duyệt, app) gửi **request**, server trả **response**.

```text
POST /orders HTTP/1.1
Content-Type: application/json

{"product_id": 7, "quantity": 2}
```

```text
HTTP/1.1 201 Created
Content-Type: application/json

{"id": 351, "product_id": 7, "quantity": 2, "status": "pending"}
```

## Method — động từ của REST

| Method | Ý nghĩa | Ví dụ |
|---|---|---|
| GET | đọc | `GET /orders/351` |
| POST | tạo mới | `POST /orders` |
| PUT | thay thế toàn bộ | `PUT /orders/351` |
| PATCH | sửa một phần | `PATCH /orders/351` |
| DELETE | xóa | `DELETE /orders/351` |

REST: URL là **danh từ** (tài nguyên: `/orders`, `/orders/351`), method là **động từ**.

## Status code — nhóm và mã hay dùng

| Nhóm | Ý nghĩa | Mã hay gặp |
|---|---|---|
| 2xx | thành công | 200 OK, 201 Created, 204 No Content |
| 4xx | lỗi **phía client** | 400 Bad Request, 401 Unauthorized, 403 Forbidden, **404 Not Found**, 409 Conflict, 422 Unprocessable Content, 429 Too Many Requests |
| 5xx | lỗi **phía server** | 500 Internal Server Error, 503 Service Unavailable |

## Ví dụ: hai loại lỗi phải phân biệt

1. `GET /orders/999` mà đơn 999 không tồn tại → **404 Not Found**.
2. `POST /orders` với body `{"product_id": 7, "quantity": -3}` → dữ liệu không hợp lệ → **400** (hoặc **422**), kèm chi tiết trường sai.

Định dạng lỗi **nhất quán** để client xử lý tự động:

```json
{
  "error": {
    "code": "invalid_quantity",
    "message": "quantity must be at least 1",
    "field": "quantity"
  }
}
```

Không trả **200** kèm chữ "error", không để lộ stack trace nội bộ, không dùng 500 cho lỗi do input.

## Validate input ở biên hệ thống

```python
def validate_order(body: dict) -> list[str]:
    errors = []
    if not isinstance(body.get("product_id"), int):
        errors.append("product_id must be an integer")
    qty = body.get("quantity")
    if not isinstance(qty, int) or qty < 1:
        errors.append("quantity must be an integer >= 1")
    return errors

print(validate_order({"product_id": 7, "quantity": -3}))   # ['quantity must be an integer >= 1']
```

Có lỗi → trả 400/422 kèm danh sách lỗi; không có → xử lý tiếp.

## Idempotent

GET, PUT, DELETE nên **idempotent**: gọi nhiều lần cho cùng kết quả như gọi một lần. POST thì không — nên dùng **idempotency key** để bấm "Đặt hàng" hai lần không tạo hai đơn.


## Tóm tắt

1. URL = tài nguyên; method = hành động.
2. 2xx thành công, 4xx lỗi client, 5xx lỗi server.
3. 404 không có tài nguyên; 400/422 dữ liệu sai.
4. Định dạng lỗi nhất quán; validate ở biên.
5. POST cần idempotency key để chống tạo trùng.
