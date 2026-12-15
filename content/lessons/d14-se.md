## Mục tiêu hôm nay

Nắm bộ "viên gạch" cơ bản của **system design** ở mức junior: scale dọc và scale ngang, **stateless service**, **load balancer**, **cache** (cache-aside, TTL, invalidation), **replication / read replica**, **message queue**, **CDN**, **rate limiting**. Sau đó ghép chúng lại qua một thiết kế nhỏ — **URL shortener** — và học khung trả lời một câu system design trong phỏng vấn. Với junior, interviewer không chờ một kiến trúc hoàn hảo; họ muốn thấy bạn **hỏi rõ yêu cầu, suy luận có thứ tự và nói ra được trade-off**.

## 1. Scale: dọc hay ngang, và vì sao cần stateless

| | Vertical scaling (scale up) | Horizontal scaling (scale out) |
|---|---|---|
| Cách làm | máy mạnh hơn: thêm CPU, RAM | thêm nhiều máy chạy song song |
| Ưu | đơn giản, không sửa code | gần như không giới hạn, chịu lỗi tốt (một máy chết vẫn còn máy khác) |
| Nhược | có trần phần cứng, đắt, một điểm chết (single point of failure) | cần load balancer, service phải **stateless** |

**Stateless service**: server không giữ dữ liệu của user trong bộ nhớ giữa các request (session, giỏ hàng...). Trạng thái được đẩy ra ngoài — database, Redis, hoặc token do client gửi. Khi đó request nào đến server nào cũng xử lý được, và thêm/bớt server thoải mái.

**Load balancer** đứng trước các server, phân phối request (round robin, least connections), chạy **health check** để ngừng gửi request tới server hỏng, và thường làm luôn việc kết thúc HTTPS.

## 2. Cache: cache-aside, TTL, invalidation

Đọc từ RAM (Redis) mất dưới 1 ms; đọc database có thể mất 5–50 ms. Cache giữ **kết quả hay được đọc** để giảm tải database và giảm độ trễ.

Mẫu phổ biến nhất là **cache-aside (lazy loading)**: đọc cache trước; nếu **miss** thì đọc database rồi ghi vào cache kèm **TTL** (thời gian sống).

```python
now = 0                                  # đồng hồ giả lập (giây)
database = {"abc": "https://example.com/a-very-long-page"}
cache: dict[str, tuple[str, int]] = {}   # key -> (value, expires_at)
TTL = 60
stats = {"hit": 0, "miss": 0}

def get_url(code: str) -> str | None:
    entry = cache.get(code)
    if entry and entry[1] > now:        # còn hạn → cache hit
        stats["hit"] += 1
        return entry[0]
    stats["miss"] += 1                        # miss hoặc hết hạn → đọc DB
    value = database.get(code)
    if value is not None:
        cache[code] = (value, now + TTL)
    return value

get_url("abc"); get_url("abc"); get_url("abc")
print(stats)   # {'hit': 2, 'miss': 1}
now = 61                                      # quá TTL
get_url("abc")
print(stats)   # {'hit': 2, 'miss': 2}
```

**Invalidation** (làm mất hiệu lực cache) là phần khó: khi dữ liệu trong database đổi, cache có thể trả giá trị cũ. Các cách: đặt **TTL** ngắn (chấp nhận cũ tối đa vài giây/phút), **xóa key** khỏi cache ngay khi ghi database, hoặc **write-through** (ghi cache và database cùng lúc). Chỉ cache dữ liệu đọc nhiều, chấp nhận hơi cũ; đừng cache số dư tài khoản ngân hàng.

## 3. Database replication, message queue, CDN, rate limiting

**Replication và read replica**: một **primary** nhận mọi lệnh ghi, và sao chép dữ liệu sang nhiều **replica** chỉ đọc. Hệ thống đọc nhiều (thường gấp 10–100 lần ghi) chia tải đọc sang replica. Trade-off: replication thường **bất đồng bộ** nên replica có thể chậm vài trăm ms (**replication lag**) — user vừa sửa hồ sơ có thể thấy dữ liệu cũ nếu đọc từ replica (cách xử lý: đọc từ primary ngay sau khi ghi). Replica cũng giúp **failover** khi primary chết.

**Message queue** (RabbitMQ, Kafka, SQS) cho **việc chạy nền, bất đồng bộ**: API chỉ đẩy job vào queue rồi trả `202 Accepted` ngay; **worker** lấy job ra xử lý (gửi email, resize ảnh, tạo báo cáo). Lợi ích: phản hồi nhanh, hấp thụ đột biến tải, worker lỗi thì job được retry. Vì job có thể chạy lại, worker nên **idempotent**.

**CDN** (Content Delivery Network): mạng server đặt gần người dùng khắp thế giới, cache **nội dung tĩnh** (ảnh, JS, CSS, video). User ở Hà Nội tải ảnh từ server ở Singapore thay vì Mỹ → nhanh hơn, và server gốc đỡ tải.

**Rate limiting**: giới hạn số request mỗi client trong một khoảng thời gian (ví dụ 5 lần đăng nhập/phút/IP), vượt thì trả **429 Too Many Requests**. Bảo vệ khỏi lạm dụng, brute force, và một client làm sập cả hệ thống. Thuật toán đơn giản nhất là **fixed window**:

```python
LIMIT = 3
WINDOW = 60
counters: dict[tuple[str, int], int] = {}

def allow(client: str, now: int) -> bool:
    key = (client, now // WINDOW)             # cửa sổ 60 giây hiện tại
    counters[key] = counters.get(key, 0) + 1
    return counters[key] <= LIMIT

print([allow("ip-1", t) for t in (1, 5, 10, 20)])   # [True, True, True, False]
print(allow("ip-1", 65))   # True
```

Trong hệ thống nhiều server, bộ đếm phải nằm ở chỗ dùng chung (Redis), không phải trong RAM từng server. Thuật toán mượt hơn: **sliding window**, **token bucket**.

## 4. Ví dụ thiết kế: URL shortener

**Bước 1 — Yêu cầu.** Chức năng: tạo link ngắn từ URL dài; truy cập link ngắn thì redirect tới URL gốc; (tùy chọn) link hết hạn, thống kê click. Phi chức năng: redirect phải **nhanh** (< 50 ms), **sẵn sàng cao**, mã ngắn khó đoán.

**Bước 2 — Ước lượng.** Giả sử 1 triệu link mới/ngày, tỉ lệ đọc:ghi = 100:1.

```python
new_links_per_day = 1_000_000
print(round(new_links_per_day / 86_400))   # 12
print(round(new_links_per_day * 100 / 86_400))   # 1157
print(new_links_per_day * 365 * 5 * 500 / 10**9)   # 912.5
```

Khoảng 12 lượt ghi/giây, ~1.2 nghìn redirect/giây (đỉnh có thể gấp vài lần), 5 năm × 500 byte/link ≈ 1 TB. Kết luận: hệ thống **đọc rất nhiều** → cache và read replica quan trọng; ghi thì một database xử lý dư sức.

**Bước 3 — API.**

```http
POST /api/v1/links        {"url": "https://...", "expires_at": null}   → 201 {"code": "15FTGg"}
GET  /{code}              → 301/302, Location: https://...   (404 nếu không có)
```

**Bước 4 — Data model.** Bảng `links(code PRIMARY KEY, long_url, user_id, created_at, expires_at)`. Truy vấn chính là tra theo `code` → primary key là đủ.

**Bước 5 — Sinh mã.** Lấy id tự tăng (hoặc từ một bộ cấp id) rồi đổi sang **base62** (`0-9a-zA-Z`): 7 ký tự cho 62⁷ ≈ 3.5 nghìn tỉ mã, không bao giờ trùng. Hash URL rồi cắt ngắn cũng được nhưng phải xử lý va chạm.

```python
ALPHABET = "0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ"

def encode_base62(n: int) -> str:
    if n == 0:
        return ALPHABET[0]
    digits = []
    while n > 0:
        n, r = divmod(n, 62)
        digits.append(ALPHABET[r])
    return "".join(reversed(digits))

print(encode_base62(125))   # '21'
print(encode_base62(1_000_000_000))   # '15FTGg'
print(62 ** 7)   # 3521614606208
```

**Bước 6 — Kiến trúc tổng thể.**

```text
                         ┌──────────── CDN (trang web tĩnh)
 User ──► Load balancer ─┤
                         └──► App servers (stateless, nhiều bản)
                                  │  1. đọc Redis cache (cache-aside, TTL)
                                  │  2. miss → đọc read replica
                                  ▼
                       Redis cache     DB primary ──replication──► read replicas
                                  │
                                  └──► Message queue ──► Worker ghi thống kê click
```

**Bước 7 — Bottleneck và trade-off.** Redirect 301 (trình duyệt tự cache, giảm tải nhưng mất thống kê) vs 302 (mọi click đều qua server). Mã dễ đoán nếu id tăng dần → có thể xáo trộn id hoặc dùng mã ngẫu nhiên. Rate limit API tạo link để chống spam. Khi dữ liệu quá lớn cho một máy → **sharding** theo `code`.

## 5. Khung trả lời câu system design

| Bước | Làm gì | Thời gian gợi ý (45 phút) |
|---|---|---|
| 1. Requirements | hỏi lại chức năng chính, quy mô, yêu cầu độ trễ/nhất quán; nói rõ phạm vi | 5 phút |
| 2. Estimates | QPS đọc/ghi, dung lượng; chỉ cần đúng bậc độ lớn | 3–5 phút |
| 3. API | các endpoint chính, input/output | 5 phút |
| 4. Data model | bảng/collection, khóa chính, index; chọn SQL hay NoSQL và vì sao | 5 phút |
| 5. High-level design | vẽ hộp và mũi tên: client → LB → service → cache/DB/queue | 10–15 phút |
| 6. Bottlenecks | điểm nghẽn, single point of failure, cách scale, trade-off | phần còn lại |

Mẹo: **nói to suy nghĩ**, bắt đầu đơn giản (một server + một database) rồi mới thêm thành phần khi có lý do, và với mỗi thành phần thêm vào hãy nói nó giải quyết vấn đề gì và đánh đổi gì.

## Câu phỏng vấn thường gặp

**"What is the difference between vertical and horizontal scaling?"**

> Vertical scaling means making one machine bigger, with more CPU or memory; it is simple but has a hardware limit and remains a single point of failure. Horizontal scaling means adding more machines behind a load balancer; it scales further and tolerates failures, but the service must be stateless, with state stored in a shared database or cache.

**"How does caching work, and what are its risks?"**

> With the cache-aside pattern, the application reads from a cache such as Redis first; on a miss it reads the database and stores the result with a TTL. This reduces latency and database load for read-heavy data. The main risk is stale data, so I set a reasonable TTL and delete the cache key when the underlying data changes. I avoid caching data that must always be exactly up to date.

**"When would you use a message queue?"**

> When work does not need to finish before responding to the user, like sending emails, processing images or recording analytics. The API puts a job on the queue and returns quickly, and workers process jobs at their own pace, which also absorbs traffic spikes. Since jobs can be retried, the workers should be idempotent.

**"Design a URL shortener."**

> I would first clarify requirements and estimate scale: for example one million new links per day and a hundred times more redirects, so the system is read-heavy. The API has a POST to create a link and a GET on the short code that returns a redirect. I would store links in a table keyed by the short code, generated by encoding a unique id in base62. Stateless app servers sit behind a load balancer, with a Redis cache in front of the database and read replicas for redirects, plus a queue for click analytics and rate limiting on link creation.

## Tóm tắt

1. Scale ngang cần service stateless + load balancer; scale dọc đơn giản nhưng có trần và là single point of failure.
2. Cache-aside + TTL giảm độ trễ và tải DB; khó nhất là invalidation (dữ liệu cũ).
3. Read replica chia tải đọc (chú ý replication lag); message queue cho việc nền; CDN cho nội dung tĩnh; rate limiting trả 429.
4. URL shortener: đọc nhiều hơn ghi → cache + replica; mã ngắn = base62 của id duy nhất.
5. Khung trả lời: requirements → estimates → API → data model → high-level design → bottlenecks, luôn nêu trade-off.
