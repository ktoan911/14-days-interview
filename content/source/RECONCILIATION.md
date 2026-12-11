# Đối chiếu Bootcamp_curriculum.json với Lo_trinh_AI_SE_14_ngay.docx

File JSON là đặc tả nội dung cuối cùng. File Word được đọc lúc biên soạn (không cần trình duyệt để mở). Dưới đây là mọi chỗ khác nhau và cách xử lý — không có chủ đề nào bị bỏ âm thầm.

| # | Chỗ khác nhau | Xử lý |
|---|---|---|
| 1 | Trạng thái đánh giá: JSON có 4 mức (Chưa làm / Đã thử nhưng chưa vững / Làm được khi có gợi ý / Tự làm được và giải thích được); Word có 3 mức (Chưa vững / Cần gợi ý / Tự làm được). | Dùng 4 mức của JSON. Mức "Tự làm được" của Word được giữ ý "xác nhận lại bằng một lần ôn sau đó" trong lịch ôn. |
| 2 | Word chia nhỏ điểm từng phần (Algorithms: đúng 20, cách làm/Big O 15, edge cases 10, dễ đọc 5; AI 15+10; SE 8+7; English 7+3). JSON chỉ có trọng số 50/25/15/10. | Dùng trọng số JSON và tiêu chí con của Word làm rubric (`content/authoring/rubrics.mjs`). |
| 3 | Quy tắc khi chậm tiến độ: Word "sau Ngày 6 chưa vững hashing/binary search → dùng Ngày 7, 11, 12"; JSON "đến Day 7 chưa viết được loop/dict → dùng Day 8 hoặc 9; Day 11 chỉ học graph khi sẵn sàng; Day 12 ưu tiên sửa lỗi core". | Giữ cả hai: Day 7, 9, 11, 12 đều có lựa chọn biến thể bài core; Day 9 và Day 11 cho phép thay bài linked list/graph. |
| 4 | Ôn tập quá tải: Word "chuyển sang Ngày 7 hoặc 12"; JSON "lùi mục đã vững". | Hệ thống chọn tối đa 2 mục đến hạn (ưu tiên mục từng sai/cần gợi ý), mục còn lại lùi sang buổi sau. |
| 5 | Day 6 exit ticket: Word "tự giải thích Big O bằng lời", JSON "cách nói O(log n) bằng lời". | Dùng câu của JSON. |
| 6 | Câu Big O Day 1: Word thêm "Assume constant-time integer addition; auxiliary space excludes the input." | Thêm vào phần ngữ cảnh của câu hỏi (cũng đúng yêu cầu của prompt). |
| 7 | `source_key_topics` trong JSON dùng khóa (python_tutorial, ml_introduction…) không khớp `source_catalog` (python_data, ml_intro…). | `source_catalog` là danh mục dùng thật; `source_key_topics` chỉ là mô tả, không dùng làm khóa. |
| 8 | `source_catalog` có Git và mục ưu tiên nhắc "Git", nhưng không ngày nào dạy Git. | Thêm một ý Git ngắn vào bài học SE Day 7 (commit nhỏ, xem diff trước khi commit), không thêm thời gian. |
| 9 | Mục ưu tiên nhắc "attention" nhưng không ngày nào có. | Thêm một đoạn ý tưởng về attention vào bài học AI Day 10, không thêm thời gian. |
| 10 | Day 13/14: JSON và Word đều yêu cầu đề mock mới, bài trong tài liệu chỉ để chữa bài. | Mock Day 13 dùng đề mới "Most frequent status code"; `first_single_alert` là bài chữa (ghi rõ đã từng thấy). Mock Day 14 dùng tình huống mới (dự báo thuê xe đạp + trợ lý bảo trì RAG); câu điện năng là bài chữa. |
| 11 | Day 7/11/12 yêu cầu "biến thể của bài yếu nhất" nhưng không có đề cụ thể. | Viết thêm 6 bài biến thể gốc (set, hash map, two pointers, stack, binary search, sliding window) kèm gợi ý, lời giải, test. |
| 12 | `lesson_focus_vi` là hướng dẫn cho gia sư. | Đưa vào dữ liệu riêng của server (ngữ cảnh cho AI), không hiển thị như bài học. Bài học hiển thị được viết mới. |
| 13 | `ai.success_vi`, `se.success_vi`, các `checks_vi` lộ đáp án. | Chuyển sang answer specification chỉ server đọc được. Danh sách check bị coi là lộ đáp án nằm trong `answer_bearing_checks` của từng bước. |
| 14 | Thứ tự trong ngày (JSON/Word): ôn 3′ → khái niệm 10′ → coding 17′ → AI → SE → English, và bài học chỉ là phần “tùy chọn”. | **Theo yêu cầu của người học (đã quên gần hết):** mỗi bước concept/AI/SE của Day 1–12 có bài lý thuyết chi tiết riêng (`content/lessons/`) phải đọc trước khi câu hỏi hiện ra; thứ tự mới là lý thuyết + câu kiểm tra 10′ → coding 17′ → ôn 3′ → AI 15′ → SE 10′ → English 5′. Day 1 giữ câu Big O dở dang ngay sau bài lý thuyết. Tổng thời gian và ngân sách từng phase không đổi. |
| 15 | Day 11 (JSON/Word): grid như graph, BFS/DFS, flood fill (có điều kiện). | **Theo yêu cầu của người học (chỉ Easy → Medium, không graph/BFS/DFS):** thay bằng sorting + grouping, bài Group Anagrams (LeetCode 49). Câu English Day 11 và câu ôn Day 12 đổi theo. Bảng nhận diện pattern Day 12 bỏ dòng graph. |
