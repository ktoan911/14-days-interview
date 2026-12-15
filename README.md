# Bootcamp phỏng vấn AI & Software Engineer — 14 ngày

Website học cá nhân: mỗi ngày 60 phút **đọc 3 bài lý thuyết**, mở thẳng vào bài chưa học. Giao diện và bài học bằng tiếng Việt; thuật ngữ và câu trả lời phỏng vấn mẫu bằng tiếng Anh.

- **Chỉ có lý thuyết, không có bài tập** (theo yêu cầu 2026-12-15): bài tập bạn tự luyện trên LeetCode. Ứng dụng không còn câu hỏi, bài nộp, gợi ý, lời giải, chấm điểm hay mock.
- **Mỗi ngày đủ cả 3 mảng, theo thứ tự:** Thuật toán (25′) → AI (20′) → Software Engineering (15′). Đọc xong bấm **“Đã học xong — sang bài tiếp”**; bài đã học vẫn mở lại được bất cứ lúc nào.
- **Bài Thuật toán** = lý thuyết + **đúng 1 ví dụ LeetCode Easy** giải chi tiết: đề nói gì, nhận diện pattern, brute force, lời giải tối ưu, **vì sao lời giải đúng** (bảng trace từng bước), độ phức tạp, lỗi hay gặp, cách nói khi phỏng vấn (tiếng Anh).
- **Bài AI và SE** có ví dụ cụ thể, bảng so sánh và mục “Câu phỏng vấn thường gặp” kèm câu trả lời mẫu bằng tiếng Anh (để đọc, không phải để nộp).
- Mọi đoạn Python trong bài học đều chạy được; `npm run test:lessons` chạy chúng và so với output ghi trong comment.

| Day | Thuật toán · ví dụ LeetCode Easy | AI | Software Engineering |
|---|---|---|---|
| 1 | Big O, đếm bằng dict · 242 Valid Anagram | AI/ML/DL, supervised, regression vs classification | OOP và 4 trụ cột |
| 2 | Set · 217 Contains Duplicate | Train/val/test, overfitting, leakage | Git: commit, branch, merge, rebase |
| 3 | Hash map · 1 Two Sum | Confusion matrix, precision, recall, F1 | SOLID |
| 4 | Two pointers · 125 Valid Palindrome | Baseline, regularization | Design patterns |
| 5 | Stack/queue · 20 Valid Parentheses | Linear & logistic regression | Networking: DNS, TCP/UDP, HTTPS |
| 6 | Binary search · 704 Binary Search | Gradient descent, learning rate | Process, thread, concurrency |
| 7 | Một lần duyệt, min tới hiện tại · 121 Best Time to Buy and Sell Stock | Decision tree, random forest, boosting | Clean code, type hints |
| 8 | Sliding window · 643 Maximum Average Subarray I | Neural network, forward pass | Unit test |
| 9 | Linked list · 206 Reverse Linked List | Backpropagation, batch, epoch | Inheritance vs composition |
| 10 | Recursion, binary tree · 104 Maximum Depth of Binary Tree | Token, embedding, fine-tuning | REST và HTTP |
| 11 | Sorting, merge · 88 Merge Sorted Array | RAG | Authentication, authorization, bảo mật web |
| 12 | Dynamic programming · 70 Climbing Stairs | Đánh giá AI/RAG, phân tích lỗi | SQL và JOIN |
| 13 | Queue từ 2 stack, amortized · 232 Implement Queue using Stacks | Transformer, attention, LLM | Index, transaction, ACID |
| 14 | Con trỏ đọc/ghi + bảng nhận diện pattern · 283 Move Zeroes | ML trong production | System design cơ bản |

Không có graph / BFS / DFS. Day 13–14 là ngày học thường (không còn mock).

> Đây là chương trình luyện tập tự thiết kế, không phải dự đoán đề thật. Điểm chỉ để theo dõi nội bộ, không phải xác suất đỗ.

---

## 1. Kiến trúc (và vì sao không dùng Next.js)

Prompt ưu tiên Next.js + Supabase. Môi trường xây dựng không cài được gói npm, nên thay vì giao một ứng dụng Next.js chưa từng được chạy, mình dùng một kiến trúc đơn giản hơn **không có dependency nào** và đã chạy, kiểm thử đầy đủ:

| Phần | Cách làm |
|---|---|
| Giao diện | HTML + JavaScript module thuần trong `public/` (không cần build) |
| API | Một Vercel Function duy nhất `api/index.js` (Web `fetch` handler, Node 22) → `server/` |
| Đăng nhập | Supabase Auth qua REST API chính thức; token nằm trong cookie HttpOnly, trình duyệt không đọc được |
| Dữ liệu | Supabase Postgres qua PostgREST RPC. Mọi bảng học viên có **RLS** theo `auth.uid()`; server gọi bằng token của chính người dùng |
| Đáp án riêng | Bảng `answer_specs` không có quyền cho `anon`/`authenticated`; chỉ server (secret key) đọc |
| AI | Anthropic Messages API gọi từ server, kết quả có cấu trúc được kiểm tra trước khi lưu/hiển thị |

Những gì khác với prompt và lý do:
- **Không dùng SDK chính thức** (`@supabase/supabase-js`, `@anthropic-ai/sdk`) vì không cài được; thay vào đó gọi đúng các HTTP API được tài liệu hóa. Hành vi tương đương; nếu sau này muốn chuyển sang SDK thì chỉ cần thay `server/store/supabase.js`, `server/auth/supabase.js`, `server/ai/anthropic.js`.
- **JavaScript thay vì TypeScript**, để chạy trực tiếp trên Vercel và trình duyệt mà không cần bước build.
- **Chưa bật chạy Python** (Pyodide): môi trường này không tải được Pyodide từ CDN để kiểm chứng, và prompt yêu cầu bỏ hẳn nếu chưa làm an toàn được. Nút “Chạy test” bị tắt kèm giải thích; nhận xét code luôn ghi là “AI review”.

Đối chiếu nội dung JSON với file Word: xem `content/source/RECONCILIATION.md`.

---

## 2. Cài đặt Supabase (một lần, ~10 phút)

1. Tạo **một project mới riêng** cho ứng dụng này tại https://supabase.com (migration thu hồi quyền mặc định trên schema `public`, nên đừng dùng chung project với ứng dụng khác).
2. Vào **SQL Editor** → New query → dán toàn bộ nội dung file `supabase/migrations/20261211000000_bootcamp_init.sql` → Run.
3. Tiếp tục dán và chạy lần lượt:
   - `supabase/migrations/20261211100000_theory_first.sql`
   - `supabase/migrations/20261211200000_remove_python_syntax.sql`
   - `supabase/migrations/20261215000000_reading_only.sql`
   - `supabase/seed/01_curriculum.sql` (nội dung khóa học — chạy **cuối cùng**)

   Hoặc dùng dòng lệnh: `psql "<connection string của project>" -f <file>` cho từng file theo đúng thứ tự trên.
4. **Authentication → Sign In / Providers → Email**: bật Email. Nếu chỉ một mình bạn dùng, có thể tắt *Confirm email* để đăng ký xong là vào học ngay; nếu để bật, hãy mở thư xác nhận trước khi đăng nhập. Sau khi tạo tài khoản của bạn, có thể tắt *Allow new users to sign up* để không ai khác đăng ký.
5. **Project Settings → API Keys**: chép
   - Project URL → `SUPABASE_URL`
   - Publishable key (`sb_publishable_…`) → `SUPABASE_PUBLISHABLE_KEY`
   - Secret key (`sb_secret_…`) → `SUPABASE_SECRET_KEY` (**chỉ đặt ở server/Vercel, không bao giờ để trong code trình duyệt**)

   Project cũ dùng khóa kiểu `anon` / `service_role` vẫn chạy với tên biến `SUPABASE_ANON_KEY` / `SUPABASE_SERVICE_ROLE_KEY`.

---

## 3. Đưa lên Vercel

1. Vercel → **Add New → Project** → chọn repo này. Framework: *Other* (đã cấu hình trong `vercel.json`, không cần build tool).
2. **Settings → Environment Variables**: thêm các biến ở mục 2 và mục 4 (xem `.env.example`).
3. Deploy. Lệnh build chỉ kiểm tra nội dung đã sinh còn khớp (`npm run vercel-build`), không tải gói nào.
4. Mở địa chỉ Vercel → tạo tài khoản → ứng dụng mở thẳng vào bài lý thuyết Day 1 “Big O và chi phí của thao tác”.

Ứng dụng chỉ dùng một function (`api/index.js`, tối đa 60 giây cho lượt chấm AI). Các tệp trong `public/` là tĩnh; file JSON gốc, lời giải và khóa chấm **không** nằm trong `public/`.

---

## 4. Cấu hình AI (không bắt buộc)

Lộ trình hiện tại chỉ có bài đọc nên **không cần AI**. Phần chấm bài bằng AI vẫn còn trong code (không bước nào dùng tới); bỏ qua mục này là được.

Đặt trên Vercel (hoặc `.env.local` khi chạy máy):

```
AI_PROVIDER=anthropic
ANTHROPIC_API_KEY=sk-ant-...      # tạo tại https://console.anthropic.com (gói Claude.ai không kèm API key)
AI_MODEL=<tên mô hình mà khóa của bạn dùng được>
```

Sau khi deploy: **Cài đặt → “Kiểm tra kết nối AI (gọi thật)”** gọi `GET /v1/models/{AI_MODEL}` để xác nhận khóa và mô hình. Tùy chọn: `AI_TIMEOUT_MS` (mặc định 45000), `AI_MAX_CALLS_PER_HOUR` (mặc định 40/giờ/người), `AI_MAX_OUTPUT_TOKENS`, `ANTHROPIC_VERSION`.

Không đặt AI → chế độ tự học: bài nộp ở trạng thái *chờ chấm*, bạn tự đánh giá để lên lịch ôn, không có điểm. Có thể bật/tắt AI cho riêng mình trong Cài đặt (“Tự học không dùng AI”).

---

## 5. Sao lưu tiến độ

**Cài đặt → Xuất tiến độ (JSON)** tải về toàn bộ dữ liệu của bạn (`schema_version: 1`): tiến độ, bản nháp, mọi lần nộp, nhận xét, gợi ý đã dùng, lịch ôn, các buổi học. **Nhập từ file** kiểm tra định dạng rồi gộp vào tài khoản hiện tại; bản ghi trùng (theo `submission_id`) được bỏ qua, dữ liệu nhập có nhãn “nhập từ sao lưu”. File xuất từ chế độ xem trước cục bộ cũng nhập được vào tài khoản Supabase.

---

## 6. Chạy trên máy

Yêu cầu: Node 22. Không cần `npm install` (không có dependency).

```bash
npm run dev            # http://localhost:3000
```

- Không có biến môi trường → **chế độ xem trước cục bộ**: ghi rõ trên màn hình rằng dữ liệu chỉ nằm trong trình duyệt này, không đồng bộ, không có AI; có xuất/nhập file.
- Có `.env.local` với Supabase (và AI) → chạy đầy đủ như trên Vercel.
- Phát triển với Postgres local (không cần Supabase): `DATABASE_URL=postgres://... npm run db:local`, rồi đặt `BOOTCAMP_DEV_DATABASE_URL` và `BOOTCAMP_DEV_AUTH_SECRET`. Chế độ này tự bị tắt trên Vercel/production.

Sửa nội dung: bài học nằm trong `content/lessons/<step-id>.md` (`dNN-concept` = Thuật toán, `dNN-ai`, `dNN-se`), tiêu đề ngày, ví dụ LeetCode và tài liệu tham khảo trong `content/authoring/plan.mjs`. Chạy `npm run build:content` và `npm run test:lessons` (chạy mọi ví dụ Python trong bài học, so với output ghi trong comment), rồi chạy lại `supabase/seed/01_curriculum.sql` trên Supabase. File seed an toàn khi chạy lại và giữ nguyên tiến độ đã có.

**Cập nhật project đang chạy bản có câu hỏi/bài tập lên bản chỉ đọc (2026-12-15)** — làm **trước** khi merge/deploy code mới:
1. (Nên làm) Cài đặt → **Xuất tiến độ (JSON)** để giữ bản sao lưu.
2. Supabase SQL Editor: chạy `supabase/seed/01_curriculum.sql` (thêm 42 bài đọc).
3. Chạy `supabase/migrations/20261215000000_reading_only.sql`. Migration này:
   - thay hàm `bootcamp_step_action`: “Đã học xong” trên bài đọc sẽ hoàn thành bài và chuyển sang bài tiếp;
   - xóa mọi bước câu hỏi/bài tập/mock cũ cùng bản nháp, gợi ý, lời giải đã xem, lịch ôn, buổi mock và các lần nộp trên các bước đó; xóa toàn bộ `answer_specs`. Các lần nộp trên bài vẫn còn (`dNN-concept`, `dNN-ai`, `dNN-se`) được giữ làm lịch sử;
   - các bài đổi chủ đề (`d07-concept`, `d07-ai`, `d10-se`, `d11-concept`, `d11-se`, `d12-concept`) được đặt lại thành chưa học;
   - đưa con trỏ về bài chưa học sớm nhất.
   Migration tự dừng với thông báo rõ ràng nếu bạn chạy nó trước file seed, và chạy lại lần hai không gây hại.
4. Merge/deploy code mới. Nếu code mới chạy với cơ sở dữ liệu chưa cập nhật, ứng dụng báo “Cơ sở dữ liệu chưa được cập nhật…” kèm tên 2 file cần chạy, thay vì mở sai bài.

File `supabase/seed/02_answer_specs.sql` không còn nữa (không còn đáp án để chấm).

---

## 7. Kiểm thử đã chạy

| Lệnh | Nội dung |
|---|---|
| `npm test` | 14 ngày × 3 bài (Thuật toán, AI, SE), 60 phút/ngày, không bước nào có câu hỏi, mỗi bài Thuật toán có đúng 1 ví dụ LeetCode Easy (không trùng) kèm link, lời giải và phần “vì sao”, không có graph/BFS/DFS |
| `npm run test:lessons` | Chạy mọi ví dụ Python trong 42 bài học, so với output ghi trong comment |
| `TEST_DATABASE_URL=… npm run test:db` | Postgres thật với RLS: “Đã học xong” hoàn thành bài và chuyển con trỏ đúng một lần, đọc trước không kéo con trỏ, mở lại bài, học hết 42 bài thì “finished”, B không đọc/sửa được tiến độ của A, `answer_specs` bị chặn, timer không đếm đôi, xuất dữ liệu |
| `TEST_DATABASE_URL=… npm run test:api` (và `API_TEST_BACKEND=supabase`) | API: luồng đọc bài, đọc trước/mở lại, các endpoint câu hỏi trả `reading_only`, cách ly người dùng, xuất/nhập, không có AI, refresh token, giới hạn kích thước |
| `TEST_DATABASE_URL=… npm run test:e2e` | Chromium thật, desktop 1280px và điện thoại 390px: mở Day 1, “Đã học xong” sang AI rồi SE, tổng kết ngày, mở lại bài đã học, lộ trình 14 ngày, timer, đăng xuất/đăng nhập, chế độ cục bộ và dữ liệu cục bộ cũ |

`test:e2e` cần Playwright (`PLAYWRIGHT_MODULE` trỏ tới bản đã cài nếu không nằm trong `node_modules`).

---

## 8. Giới hạn còn lại

- **Chưa kiểm chứng trên Supabase và Vercel thật** (môi trường xây dựng không truy cập được supabase.com). Mã gọi đúng API đã tài liệu hóa và đã chạy qua bộ giả lập; lần deploy đầu tiên hãy làm theo mục 2–4 và thử đăng ký/nộp một câu.
- **Không chạy Python** trong ứng dụng (xem mục 1). Hãy tự chạy ví dụ trên máy hoặc làm lại bài trên LeetCode.
- Timer chỉ đếm khi tab đang mở và bạn đã bấm Bắt đầu; nếu mất mạng lâu, mỗi lần đồng bộ được cộng tối đa 10 phút.

---

## 9. Bắt đầu học hôm nay

1. Mở địa chỉ Vercel của bạn (hoặc `http://localhost:3000`), đăng nhập.
2. Ứng dụng tự mở bài chưa học gần nhất — lần đầu là **Day 1 · Thuật toán “Big O và đếm bằng dict”**.
3. Bấm **Bắt đầu** trên thanh trên cùng để tính giờ. Đọc bài, tự chạy thử ví dụ, rồi bấm **Đã học xong — sang bài tiếp**. Mỗi ngày: Thuật toán → AI → SE. Thanh bước dưới tiêu đề ngày cho biết bạn đang ở bài nào.
4. Sau bài Thuật toán, tự làm lại bài LeetCode Easy của ngày trên leetcode.com mà không nhìn lời giải.
5. Hết buổi: **Kết thúc buổi**. Hôm sau mở lại là đúng chỗ đang dở.
