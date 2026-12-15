## Mục tiêu hôm nay

Hiểu phần "bảo mật cơ bản" mà backend junior nào cũng bị hỏi: phân biệt **authentication** và **authorization**, lưu **mật khẩu** đúng cách (hash chậm + salt), so sánh **session + cookie** với **JWT**, nắm luồng **OAuth 2.0 / OpenID Connect** ở mức tổng quan, và kể được 3 lỗ hổng kinh điển (**SQL injection, XSS, CSRF**) cùng cách phòng.

## 1. Authentication vs authorization

| | Authentication (AuthN) | Authorization (AuthZ) |
|---|---|---|
| Câu hỏi | **Bạn là ai?** | **Bạn được làm gì?** |
| Ví dụ | đăng nhập bằng email + mật khẩu, OTP, Google login | chỉ admin được xóa user; user chỉ xem đơn của chính mình |
| Lỗi HTTP khi thất bại | 401 Unauthorized | 403 Forbidden |

Lỗi authorization rất phổ biến là **IDOR**: `GET /orders/351` trả về đơn của người khác chỉ vì server kiểm tra "đã đăng nhập" mà quên kiểm tra "đơn này có thuộc về bạn không". Quy tắc: **mọi** endpoint phải kiểm tra quyền trên **server**, không tin việc UI đã ẩn nút.

## 2. Lưu mật khẩu: hash chậm + salt

Không bao giờ lưu mật khẩu dạng **plain text**, cũng không mã hóa hai chiều (encrypt) — vì ai có key là giải ra được. Ta lưu **hash một chiều**, và khi đăng nhập thì hash mật khẩu nhập vào rồi so sánh.

Nhưng **không dùng hash nhanh** như MD5, SHA-1, SHA-256 trần: GPU tính được hàng tỉ hash mỗi giây, và mật khẩu phổ biến đã có sẵn trong bảng tra (**rainbow table**). Hai biện pháp:
- **Salt**: chuỗi ngẫu nhiên riêng cho mỗi user, lưu cạnh hash. Hai người cùng mật khẩu `123456` sẽ có hash khác nhau → bảng tra sẵn vô dụng.
- **Hàm hash chậm, có tham số độ khó**: **bcrypt**, **argon2** (khuyến nghị hiện nay), **scrypt**, hoặc **PBKDF2** với nhiều vòng lặp. Chậm vài chục mili giây với một lần đăng nhập thì không sao, nhưng làm brute force chậm đi hàng triệu lần.

Ví dụ chỉ dùng thư viện chuẩn (salt cố định để kết quả in ra lặp lại được; code thật dùng `os.urandom(16)`):

```python
import hashlib
import hmac

ITERATIONS = 100_000

def hash_password(password: str, salt: bytes) -> bytes:
    return hashlib.pbkdf2_hmac("sha256", password.encode(), salt, ITERATIONS)

def verify_password(password: str, salt: bytes, stored: bytes) -> bool:
    candidate = hash_password(password, salt)
    return hmac.compare_digest(candidate, stored)   # so sánh thời gian hằng

salt = bytes.fromhex("8f1c2a7d9b3e4f60a1b2c3d4e5f60718")
stored = hash_password("correct horse", salt)
print(stored.hex()[:16])   # '4024dc78a3dc1e33'
print(len(stored))   # 32
print(verify_password("correct horse", salt, stored))   # True
print(verify_password("Correct horse", salt, stored))   # False

other_salt = bytes.fromhex("00112233445566778899aabbccddeeff")
print(hash_password("correct horse", other_salt) == stored)   # False
print(hashlib.sha256(b"123456").hexdigest()[:16])   # '8d969eef6ecad3c2'
```

- Dòng cuối: SHA-256 trần của `123456` **luôn** ra cùng giá trị → tra Google là thấy; đó là lý do cần salt. `hmac.compare_digest` so sánh mất thời gian như nhau dù sai ở byte đầu hay byte cuối → chống **timing attack**.
- Trong dự án thật: dùng thư viện `argon2-cffi` hoặc `bcrypt`, chúng tự sinh salt và gói salt + tham số vào chuỗi lưu trữ.

## 3. Session + cookie vs JWT

Sau khi đăng nhập, server cần "nhớ" bạn ở các request sau (HTTP là stateless). Hai cách phổ biến:

**Session (stateful)**: server tạo `session_id` ngẫu nhiên, lưu `session_id → user_id` trong database/Redis, gửi về trình duyệt qua cookie. Mỗi request, trình duyệt tự gửi cookie, server tra bảng session.

```http
HTTP/1.1 200 OK
Set-Cookie: session_id=9f8a7c...; HttpOnly; Secure; SameSite=Lax; Max-Age=3600
```

| Thuộc tính cookie | Tác dụng |
|---|---|
| `HttpOnly` | JavaScript không đọc được cookie → XSS khó đánh cắp session |
| `Secure` | chỉ gửi qua HTTPS |
| `SameSite=Lax/Strict` | hạn chế gửi cookie khi request đến từ trang khác → giảm CSRF |
| `Max-Age` / `Expires` | thời hạn |

**JWT (stateless token)**: server ký một token chứa thông tin user; client gửi lại trong header `Authorization: Bearer <token>`. Server chỉ cần **kiểm tra chữ ký**, không cần tra database. Cấu trúc: `header.payload.signature`, mỗi phần mã hóa base64url. Payload **chỉ được mã hóa base64, không bí mật** — ai cũng đọc được, nên không để mật khẩu hay dữ liệu nhạy cảm trong đó.

```python
import base64
import json

SECRET = b"server-secret-key"

def b64url(data: bytes) -> str:
    return base64.urlsafe_b64encode(data).rstrip(b"=").decode()

def sign_token(payload: dict) -> str:
    header = b64url(json.dumps({"alg": "HS256", "typ": "JWT"}, separators=(",", ":")).encode())
    body = b64url(json.dumps(payload, separators=(",", ":")).encode())
    signature = hmac.new(SECRET, f"{header}.{body}".encode(), hashlib.sha256).digest()
    return f"{header}.{body}.{b64url(signature)}"

def verify_token(token: str, now: int) -> bool:
    header, body, signature = token.split(".")
    expected = hmac.new(SECRET, f"{header}.{body}".encode(), hashlib.sha256).digest()
    if not hmac.compare_digest(b64url(expected), signature):
        return False                                   # bị sửa hoặc sai key
    payload = json.loads(base64.urlsafe_b64decode(body + "=" * (-len(body) % 4)))
    return now < payload["exp"]                        # còn hạn?

token = sign_token({"sub": "42", "role": "user", "exp": 1700000900})
print(token.split(".")[0])   # 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9'
print(verify_token(token, now=1700000000))   # True
print(verify_token(token, now=1700001000))   # False

forged_body = b64url(b'{"sub":"42","role":"admin","exp":1700000900}')
h, _, s = token.split(".")
print(verify_token(f"{h}.{forged_body}.{s}", now=1700000000))   # False
```

Kẻ tấn công sửa `role` thành `admin` nhưng không có `SECRET` nên không tạo được chữ ký khớp. Trong dự án thật dùng thư viện (ví dụ PyJWT) thay vì tự viết.

| | Session + cookie | JWT |
|---|---|---|
| Trạng thái | server lưu session | stateless, server chỉ kiểm chữ ký |
| Thu hồi (logout, khóa tài khoản) | **dễ**: xóa session | **khó**: token còn hiệu lực đến `exp` |
| Mở rộng nhiều server | cần kho session chung (Redis) | dễ, server nào có key cũng kiểm được |
| Kích thước | cookie nhỏ | token lớn hơn, gửi kèm mọi request |
| Hợp với | web app truyền thống | API, mobile, nhiều service |

Cách làm phổ biến với JWT: **access token ngắn hạn** (5–15 phút) + **refresh token** dài hạn lưu ở server (thu hồi được) — chấp nhận trễ tối đa vài phút khi cần thu hồi.

## 4. OAuth 2.0 và OpenID Connect (tổng quan)

- **OAuth 2.0** là chuẩn **ủy quyền**: cho app A truy cập tài nguyên của bạn ở dịch vụ B (ví dụ đọc Google Calendar) **mà không đưa mật khẩu** cho A. A nhận **access token** có phạm vi (**scope**) giới hạn.
- **OpenID Connect (OIDC)** là lớp **xác thực** xây trên OAuth 2.0: thêm **ID token** (một JWT) cho biết "user này là ai". Nút "Đăng nhập bằng Google" là OIDC.

Luồng **Authorization Code** (kèm **PKCE** cho app mobile/SPA):

```text
Browser                App                               Google              API
   |-- 1. bấm Login --->|                                   |                 |
   |<- 2. redirect -----|                                   |                 |
   |-- 3. client_id, scope, state, PKCE; login ------------>|                 |
   |<- 4. redirect /callback?code=XYZ&state=... ------------|                 |
   |-- 5. code -------->|                                   |                 |
   |                    |-- 6. code + secret/PKCE --------->|                 |
   |                    |<- 7. access_token, id_token ------|                 |
   |                    |-- 8. Bearer access_token -------------------------->|
```

Ý chính: **code** đi qua trình duyệt nhưng chỉ dùng được một lần và phải đổi kèm bí mật; **token** đi trực tiếp giữa server với server. Tham số `state` chống giả mạo redirect.

## 5. Ba lỗ hổng kinh điển và cách phòng

| Lỗ hổng | Là gì | Phòng thế nào |
|---|---|---|
| **SQL injection** | input được nối thẳng vào câu SQL: `"... WHERE name = '" + name + "'"` với `name = "' OR '1'='1"` | luôn dùng **parameterized query** (`WHERE name = ?`) hoặc ORM |
| **XSS** (Cross-Site Scripting) | trang hiển thị input của user như HTML → chạy script của kẻ tấn công trong trình duyệt nạn nhân | **escape output** theo ngữ cảnh (template tự escape, `textContent` thay vì `innerHTML`), Content-Security-Policy, cookie `HttpOnly` |
| **CSRF** (Cross-Site Request Forgery) | trang độc lừa trình duyệt gửi request kèm cookie đăng nhập của nạn nhân tới site thật | cookie `SameSite`, **CSRF token** trong form, không dùng GET để thay đổi dữ liệu |

Thêm vài nguyên tắc: luôn dùng **HTTPS**, **rate limit** endpoint đăng nhập, không log mật khẩu/token, trả thông báo lỗi chung chung ("sai email hoặc mật khẩu") để không lộ email nào đã đăng ký.

## Câu phỏng vấn thường gặp

**"What is the difference between authentication and authorization?"**

> Authentication verifies who the user is, for example with a password or an OTP. Authorization decides what that authenticated user is allowed to do, like whether they can delete another user's data. A failed authentication usually returns 401, while an authenticated user without permission gets 403. Authorization must be checked on the server for every request, not just hidden in the UI.

**"How should passwords be stored?"**

> Never in plain text and never with a fast hash like MD5 or plain SHA-256. I would use a slow, salted password hashing function such as argon2 or bcrypt, with a unique random salt per user. The salt defeats precomputed rainbow tables, and the slowness makes brute-force attacks expensive. When verifying, I hash the input with the same salt and compare in constant time.

**"Sessions or JWT — what are the trade-offs?"**

> With sessions, the server stores session state and the browser sends a session ID in an HttpOnly, Secure cookie; revoking access is easy because you just delete the session. JWTs are signed, self-contained tokens, so any server with the key can verify them without a database lookup, which scales well for APIs. The downside is revocation: a JWT stays valid until it expires, so I would use short-lived access tokens with refresh tokens that the server can revoke.

**"What is OAuth 2.0, and how is it different from OpenID Connect?"**

> OAuth 2.0 is an authorization framework: it lets an app get a scoped access token to call an API on a user's behalf without seeing the user's password. OpenID Connect is built on top of OAuth 2.0 and adds authentication, returning an ID token that says who the user is. "Login with Google" uses OpenID Connect, usually with the authorization code flow plus PKCE.

## Tóm tắt

1. Authentication = bạn là ai (401); authorization = bạn được làm gì (403); kiểm tra quyền trên server ở mọi endpoint.
2. Mật khẩu: hash chậm (argon2/bcrypt/PBKDF2) + salt riêng mỗi user, so sánh thời gian hằng; không plain text, không MD5/SHA trần.
3. Session + cookie (`HttpOnly`, `Secure`, `SameSite`) dễ thu hồi; JWT stateless, dễ mở rộng nhưng khó thu hồi → access token ngắn hạn + refresh token.
4. OAuth 2.0 = ủy quyền bằng access token; OIDC thêm ID token để đăng nhập; luồng authorization code (+ PKCE).
5. SQL injection → parameterized query; XSS → escape output; CSRF → SameSite + CSRF token.
