# Bootcamp phỏng vấn AI & Software Engineer — 14 ngày

Website học cá nhân: mỗi ngày 60 phút, mở thẳng vào bước học chưa xong, **một câu hỏi mỗi lần**, câu hỏi và ô trả lời nằm cạnh nhau. Giao diện và nhận xét bằng tiếng Việt; đề bài, câu hỏi phỏng vấn và phần giải thích của bạn bằng tiếng Anh.

- **Lý thuyết trước, làm bài sau.** Day 1–12 mỗi ngày có 3 bài lý thuyết chi tiết (thuật toán, AI, SE) kèm ví dụ code chạy được và bảng trace từng bước. Câu hỏi của bước chỉ hiện ra sau khi bạn đọc xong và bấm “Đã đọc xong — làm câu hỏi”; bài coding và câu ôn có nút “Xem lại lý thuyết” của ngày đó.
- Thứ tự mỗi ngày (60 phút): lý thuyết thuật toán + câu kiểm tra (10′) → bài coding (17′) → câu ôn (3′) → AI (15′) → SE (10′) → English (5′). Day 1 làm câu Big O dở dang ngay sau bài lý thuyết.
- **Không dạy cú pháp Python.** Day 1–6 và Day 10 không có khối SE (trước đây là bài cú pháp Python); 10′ đó dồn sang AI (25′) và điểm ngày tính trên 85. Khối SE còn lại là kỹ năng kỹ sư: clean code + git (Day 7), unit test (Day 8), inheritance/composition (Day 9), REST/HTTP (Day 11), SQL (Day 12).
- LeetCode chỉ ở mức Easy → Medium vừa: array, set, hash map, two pointers, stack/queue, binary search, sliding window, linked list, đệ quy/cây cơ bản, sorting + grouping. **Không có graph / BFS / DFS** (Day 11 là Group Anagrams, LeetCode 49).
- 14 ngày, 83 bước học, 15 bài coding chính + bài biến thể/mở rộng, 2 buổi mock (SE ngày 13, AI ngày 14), mỗi buổi mock có bài hướng dẫn cách làm trước khi bắt đầu.
- Gợi ý 3 cấp, lời giải chỉ mở sau khi đã nộp và khi bạn bấm “Xem lời giải” (có ghi nhận).
- AI chấm bài thật qua server (Anthropic). Không có AI thì chạy chế độ tự học, **không bao giờ có điểm giả**.
- Tiến độ, bản nháp, các lần nộp lưu trong Supabase theo tài khoản, đồng bộ giữa thiết bị.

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
   - `supabase/seed/01_curriculum.sql` (nội dung khóa học)
   - `supabase/seed/02_answer_specs.sql` (gợi ý, lời giải, khóa chấm — chỉ server đọc được)
   - `supabase/migrations/20261211100000_theory_first.sql` (luồng “lý thuyết trước”; chạy **sau** 2 file seed)
   - `supabase/migrations/20261211200000_remove_python_syntax.sql` (xóa các bước dạy cú pháp Python đã bỏ; chạy **sau** 2 file seed)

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

## 4. Cấu hình AI chấm bài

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

Sửa nội dung: bài lý thuyết nằm trong `content/lessons/<step-id>.md`, câu hỏi/rubric trong `content/authoring/*.mjs`. Chạy `npm run build:content` và `npm run test:lessons` (chạy mọi ví dụ Python trong bài học, so với output ghi trong comment), rồi chạy lại 2 file seed trên Supabase. Hai file seed an toàn khi chạy lại và giữ nguyên tiến độ đã có.

**Cập nhật một project đã cài bản đầu tiên:** chạy `01_curriculum.sql` → `02_answer_specs.sql` → `migrations/20261211100000_theory_first.sql` → `migrations/20261211200000_remove_python_syntax.sql`. Migration theory_first đưa con trỏ của học viên về bước chưa xong sớm nhất trong ngày hiện tại (thường là bài lý thuyết mới).

**Cập nhật project đã có “lý thuyết trước”:** chạy `01_curriculum.sql` → `02_answer_specs.sql` → `migrations/20261211200000_remove_python_syntax.sql`. Migration này xóa 7 bước SE dạy cú pháp Python (`d01-se`…`d06-se`, `d10-se`) cùng bản nháp/bài nộp trên các bước đó, và chuyển học viên đang đứng ở bước đã xóa sang bước chưa xong sớm nhất của cùng ngày. Nếu chưa chạy migration này, ứng dụng vẫn có thể dẫn tới các bước cũ.

---

## 7. Kiểm thử đã chạy

| Lệnh | Nội dung | Kết quả |
|---|---|---|
| `npm test` | Nội dung 14 ngày (60 phút/ngày, đúng ngân sách từng phase, không lộ đáp án), lý thuyết đứng trước mỗi khối, không còn graph/BFS/DFS, không còn bài cú pháp Python, cách tính điểm, lịch ôn, kiểm tra output AI | 12/12 |
| `npm run test:content-python` | Chạy mọi lời giải mẫu với test tham chiếu bằng Python | 23/23 |
| `npm run test:lessons` | Chạy 46 ví dụ code trong bài lý thuyết, so với output ghi trong comment | 46/46 |
| `TEST_DATABASE_URL=… npm run test:db` | Postgres thật với RLS: người dùng B không đọc/sửa được dữ liệu của A, `answer_specs` bị chặn, nộp bài idempotent, attempt bất biến, gợi ý theo thứ tự, timer không đếm đôi, mock giữ điểm | 9/9 |
| `TEST_DATABASE_URL=… npm run test:api` | Toàn bộ API: double-submit, chấm đồng thời, timeout/lỗi 500/JSON sai vẫn giữ bài, chấm lại cùng attempt, chèn lệnh vào câu trả lời, mock, cách ly người dùng, xung đột bản nháp, xuất/nhập, chế độ không AI, refresh token | 18/18 |
| `API_TEST_BACKEND=supabase … npm run test:api` | Cùng bộ test nhưng đi qua adapter Supabase thật (REST Auth + PostgREST RPC) trên một bộ giả lập Supabase dùng Postgres thật | 18/18 |
| `TEST_DATABASE_URL=… npm run test:e2e` | Trình duyệt Chromium thật, màn hình desktop 1280px và điện thoại 390px: bài lý thuyết → câu hỏi, autosave, timer, chấm AI, mock, xung đột, offline | 26/26 |

`test:e2e` cần Playwright (`PLAYWRIGHT_MODULE` trỏ tới bản đã cài nếu không nằm trong `node_modules`). AI trong các test này là một server giả lập Anthropic API; **chưa có lượt gọi thật nào thành công** vì môi trường xây dựng không có API key. Adapter đã được gọi tới `api.anthropic.com` thật với khóa sai và nhận đúng lỗi xác thực (`ai_auth`).

---

## 8. Giới hạn còn lại

- **Chưa kiểm chứng trên Supabase và Vercel thật** (môi trường xây dựng không truy cập được supabase.com). Mã gọi đúng API đã tài liệu hóa và đã chạy qua bộ giả lập; lần deploy đầu tiên hãy làm theo mục 2–4 và thử đăng ký/nộp một câu.
- **Chưa có lượt chấm AI thật** (thiếu key). Bấm “Kiểm tra kết nối AI” sau khi đặt key.
- **Không chạy Python** trong ứng dụng (xem mục 1). Hãy tự chạy code trên máy hoặc LeetCode.
- Gợi ý/lời giải được giữ ở server như một tính năng học tập, không phải bảo mật thi cử. Nếu repo GitHub để **public**, nội dung lời giải trong `content/` và `server/generated/` ai cũng xem được — nên để repo **private**.
- Timer chỉ đếm khi tab đang mở và bạn đã bấm Bắt đầu; nếu mất mạng lâu, mỗi lần đồng bộ được cộng tối đa 10 phút.

---

## 9. Bắt đầu học hôm nay

1. Mở địa chỉ Vercel của bạn (hoặc `http://localhost:3000`), đăng nhập.
2. Ứng dụng tự mở bước chưa xong gần nhất — lần đầu là **Day 1 · bài lý thuyết “Big O và chi phí của thao tác”**.
3. Bấm **Bắt đầu** trên thanh trên cùng để tính giờ học tích cực. Đọc lý thuyết và tự chạy thử ví dụ, bấm **Đã đọc xong — làm câu hỏi**, trả lời bằng tiếng Anh, **Nộp bài**, đọc nhận xét, rồi **Tiếp tục**. Thanh bước dưới tiêu đề ngày cho biết bạn đang ở đâu trong 6 bước của hôm nay.
4. Hết buổi: **Kết thúc buổi**. Hôm sau mở lại là đúng chỗ đang dở.
