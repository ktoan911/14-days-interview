## Mục tiêu hôm nay

Nắm **mạng máy tính ở mức một developer cần**: chuyện gì xảy ra khi gõ một URL vào trình duyệt (DNS, TCP handshake, TLS/HTTPS, HTTP request/response, render), IP và port, **TCP vs UDP**, và phân biệt **latency vs bandwidth**. Đây là câu hỏi "kinh điển" vì nó cho thấy bạn hiểu cả hệ thống từ đầu đến cuối.

## 1. Giải phẫu một URL, IP và port

```python
from urllib.parse import urlsplit

u = urlsplit("https://shop.example.com:8443/products/42?color=red#reviews")
print([u.scheme, u.hostname, u.port])    # ['https', 'shop.example.com', 8443]
print([u.path, u.query, u.fragment])     # ['/products/42', 'color=red', 'reviews']
print(urlsplit("https://example.com/").port)   # None
```

- **scheme** (`https`) quyết định giao thức; khi không ghi port, dùng port mặc định (`https` → 443, `http` → 80).
- **hostname** là tên dễ nhớ; máy tính cần **IP address** — "địa chỉ nhà" của một máy trên mạng. IPv4 dài 32 bit (`142.250.66.78`), IPv6 dài 128 bit (`2001:db8::1`).
- **port** (0–65535) là "số phòng" trong nhà: chỉ ra **tiến trình nào** trên máy đó nhận dữ liệu. Một kết nối được xác định bởi (IP nguồn, port nguồn, IP đích, port đích, giao thức).
- **fragment** (`#reviews`) không bao giờ được gửi lên server; trình duyệt tự dùng để cuộn trang.

Port hay gặp: 22 SSH, 53 DNS, 80 HTTP, 443 HTTPS, 5432 PostgreSQL, 6379 Redis. Dải IP **private** (`10.x`, `172.16–31.x`, `192.168.x`) chỉ dùng trong mạng nội bộ; ra Internet phải qua **NAT** của router.

```python
import ipaddress
print([ipaddress.ip_address("192.168.1.10").is_private, ipaddress.ip_address("8.8.8.8").is_private])   # [True, False]
```

## 2. Gõ URL và nhấn Enter: toàn cảnh

```text
Trình duyệt                                                    Server
   | 1. DNS: shop.example.com -> 93.184.216.34                   |
   |    (cache trình duyệt -> OS -> resolver -> root -> .com     |
   |     -> authoritative name server)                           |
   |                                                             |
   | 2. TCP handshake (port 443)                                 |
   |---------------- SYN --------------------------------------->|
   |<--------------- SYN-ACK ------------------------------------|
   |---------------- ACK --------------------------------------->|
   |                                                             |
   | 3. TLS handshake: ClientHello -> ServerHello + certificate, |
   |    hai bên thống nhất khóa phiên (session key)              |
   |                                                             |
   | 4. HTTP request (đã mã hóa): GET /products/42               |
   |------------------------------------------------------------>|
   |<------------ 5. HTTP response: 200 OK + HTML ---------------|
   |                                                             |
   | 6. Parse HTML, tải thêm CSS/JS/ảnh, render ra màn hình      |
```

**Bước 1 — DNS.** Trình duyệt hỏi "tên này ứng với IP nào?". Thứ tự: cache của trình duyệt → cache hệ điều hành (và file `hosts`) → **recursive resolver** (của nhà mạng hoặc `8.8.8.8`). Nếu resolver chưa biết, nó hỏi lần lượt **root server** → server của **TLD** (`.com`) → **authoritative name server** của domain, rồi cache kết quả theo **TTL**. Đó là lý do đổi DNS cần thời gian mới "lan" hết.

**Bước 2 — TCP 3-way handshake.** SYN → SYN-ACK → ACK để hai bên đồng ý mở kết nối và thống nhất số thứ tự gói tin. Tốn 1 vòng đi-về (**RTT**) trước khi gửi được dữ liệu.

**Bước 3 — TLS (chữ "S" trong HTTPS).** Server gửi **certificate**; trình duyệt kiểm tra certificate được một **CA** tin cậy ký và đúng tên miền (chống giả mạo). Hai bên dùng mã hóa bất đối xứng để thỏa thuận một **khóa đối xứng** chung, rồi mã hóa toàn bộ dữ liệu sau đó bằng khóa này (nhanh hơn). TLS 1.3 chỉ tốn thêm 1 RTT. Kết quả: **bảo mật** (không ai đọc trộm), **toàn vẹn** (không ai sửa được), **xác thực** (đúng là server thật).

**Bước 4–5 — HTTP.**

```http
GET /products/42?color=red HTTP/1.1
Host: shop.example.com
Accept: text/html
Cookie: session=abc123

HTTP/1.1 200 OK
Content-Type: text/html; charset=utf-8
Cache-Control: max-age=60

<!doctype html><html>...</html>
```

**Bước 6 — Render (mức cao).** Trình duyệt parse HTML thành **DOM**, CSS thành **CSSOM**, chạy JavaScript, tính layout rồi vẽ (paint). Mỗi CSS/JS/ảnh được tham chiếu lại có thể là một request nữa — nhờ **keep-alive** và HTTP/2 chúng dùng lại kết nối đã mở thay vì handshake lại từ đầu.

Ngoài đời còn có thể xen vào: CDN trả nội dung từ server gần người dùng, load balancer chia tải, redirect `301` từ `http` sang `https`.

## 3. TCP vs UDP

| | TCP | UDP |
|---|---|---|
| Kết nối | có (handshake trước) | không, cứ gửi |
| Độ tin cậy | đảm bảo tới nơi, gửi lại gói mất | không đảm bảo, gói có thể mất |
| Thứ tự | đúng thứ tự | có thể lộn xộn |
| Kiểm soát tắc nghẽn | có (tự giảm tốc khi mạng nghẽn) | không |
| Overhead / độ trễ | cao hơn | thấp |
| Dùng cho | web (HTTP/1.1, HTTP/2), email, SSH, database | DNS, video call, game online, streaming, HTTP/3 (QUIC) |

Ví dụ trực giác: TCP như gửi thư bảo đảm có báo nhận; UDP như phát loa — nhanh, nhưng ai nghe sót thì thôi. Trong video call, một khung hình đến trễ thì vô dụng, nên thà bỏ qua còn hơn chờ gửi lại → UDP. **HTTP/3** chạy trên **QUIC** (dựa trên UDP) nhưng tự cài đặt độ tin cậy và mã hóa ở tầng trên để tránh một số hạn chế của TCP.

## 4. Latency vs bandwidth

- **Latency** (độ trễ): thời gian một gói tin đi từ A tới B (thường đo bằng **RTT** — đi và về). Phụ thuộc khoảng cách vật lý, số chặng, hàng đợi. Đơn vị: ms.
- **Bandwidth** (băng thông): lượng dữ liệu truyền được mỗi giây. Đơn vị: Mbps.
- Hình ảnh: đường ống nước — latency là **độ dài ống**, bandwidth là **độ to của ống**.

Ước lượng thô: thời gian ≈ số vòng đi-về × RTT + kích thước / bandwidth.

```python
def transfer_ms(size_mb: float, bandwidth_mbps: float, rtt_ms: float, round_trips: int = 1) -> int:
    return round(round_trips * rtt_ms + size_mb * 8 / bandwidth_mbps * 1000)

print(transfer_ms(0.01, 100, 100))      # 101
print(transfer_ms(0.01, 1000, 100))     # 100
print(transfer_ms(500, 100, 100))       # 40100
```

Với response API nhỏ (10 KB), tăng băng thông gấp 10 gần như **không giúp gì** — latency chiếm hết. Với file 500 MB, băng thông mới là nút thắt. Vì vậy để web nhanh hơn, ta **giảm số vòng đi-về** (gộp request, dùng lại kết nối, cache, CDN đặt server gần người dùng) chứ không chỉ "mua mạng to hơn".

## Câu phỏng vấn thường gặp

### 1. "What happens when you type a URL into the browser and press Enter?"
> The browser parses the URL and resolves the domain to an IP address through DNS, checking local caches first and then a recursive resolver. It opens a TCP connection with a three-way handshake to port 443, then performs a TLS handshake where it verifies the server certificate and agrees on a session key. It sends an encrypted HTTP GET request, receives a response with a status code, headers and HTML, then parses the HTML, fetches CSS, JavaScript and images, and renders the page.

### 2. "What is the difference between TCP and UDP?"
> TCP is connection-oriented and reliable: it guarantees delivery and ordering, retransmits lost packets and controls congestion, at the cost of extra latency. UDP is connectionless and has no delivery or ordering guarantees, but it is lightweight and fast. TCP fits web pages, APIs and databases, while UDP fits DNS, video calls and games where late data is useless.

### 3. "What is the difference between latency and bandwidth?"
> Latency is how long it takes for data to travel from one point to another, usually measured as round-trip time in milliseconds. Bandwidth is how much data can be transferred per second. For many small requests latency dominates, so reducing round trips with caching, connection reuse and CDNs helps more than increasing bandwidth.

### 4. "How does HTTPS keep data secure?"
> HTTPS is HTTP over TLS. During the handshake the server presents a certificate signed by a trusted certificate authority, so the client can verify it is talking to the real domain. The two sides then agree on a symmetric session key and encrypt all traffic, which provides confidentiality and integrity against eavesdropping and tampering.

## Tóm tắt

1. URL = scheme + host + port + path + query (+ fragment không gửi lên server); IP xác định máy, port xác định tiến trình.
2. Thứ tự khi mở trang: DNS → TCP handshake → TLS handshake → HTTP request/response → parse và render.
3. HTTPS = HTTP + TLS: certificate xác thực server, khóa phiên mã hóa dữ liệu.
4. TCP tin cậy, có thứ tự nhưng chậm hơn; UDP nhanh, không đảm bảo — chọn theo việc dữ liệu đến muộn còn giá trị không.
5. Latency là thời gian đi-về, bandwidth là lưu lượng; request nhỏ bị chi phối bởi latency, nên giảm số vòng đi-về.
