export const STATUS_VI = {
  lesson: 'Đang học lý thuyết',
  awaiting_answer: 'Chờ trả lời',
  draft_saved: 'Đã lưu nháp',
  submitted: 'Đã nộp',
  evaluating: 'Đang chấm',
  feedback_ready: 'Có nhận xét',
  retry: 'Đang làm lại',
  completed: 'Đã xong bước',
  skipped: 'Bỏ qua tạm thời',
};
export const PHASE_VI = {
  algorithms: 'Algorithms',
  ai: 'AI',
  se: 'Software engineering',
  english: 'English & checkpoint',
  mock: 'Mock interview',
  repair: 'Chữa bài',
};
export const VERDICT_VI = {
  correct: 'Đúng',
  partially_correct: 'Đúng một phần',
  incorrect: 'Chưa đúng',
  not_assessed: 'Chưa đánh giá',
};
export const OUTCOME_VI = {
  independent: 'Tự làm được và giải thích được',
  assisted: 'Làm được khi có gợi ý',
  attempted: 'Đã thử nhưng chưa vững',
  not_assessed: 'Chưa đánh giá',
  not_started: 'Chưa làm',
};
export const REVIEW_STATUS_VI = {
  submitted: 'Đã nộp – chờ chấm',
  queued_mock: 'Đã ghi nhận – chấm sau khi kết thúc mock',
  evaluating: 'Đang chấm',
  feedback_ready: 'Có nhận xét',
  grading_failed: 'Chấm lỗi – có thể chấm lại',
  pending_review: 'Chờ chấm – chưa đánh giá',
  recorded: 'Đã ghi nhận',
};
export const MODE_VI = {
  practice: 'Luyện tập',
  mock_strict: 'Mock nghiêm túc',
  assisted: 'Luyện tập có hướng dẫn (có hỗ trợ)',
  no_ai: 'Tự học (không AI)',
};
export const SAVE_VI = {
  idle: '',
  dirty: 'Chưa lưu…',
  saving: 'Đang lưu…',
  saved: 'Đã lưu',
  offline: 'Offline – bản nháp được giữ trên máy, sẽ tự lưu khi có mạng',
  error: 'Lưu thất bại – sẽ thử lại',
  conflict: 'Có phiên bản mới hơn từ thiết bị khác',
  auth: 'Phiên đăng nhập hết hạn – bản nháp giữ trên máy',
};
export const NEXT_ACTION_VI = {
  continue: 'Có thể đi tiếp.',
  retry: 'Nên sửa nhanh và nộp lại.',
  repair_exercise: 'Nên làm lại phần nhỏ hơn: mở gợi ý cấp tiếp theo hoặc dry run với một ví dụ nhỏ, rồi nộp lại.',
  review_lesson: 'Nên đọc lại bài học (nút “Bài học”) rồi thử lại.',
};
export const REASON_VI = {
  error: 'Từng sai',
  hint_used: 'Cần gợi ý',
  solution_viewed: 'Đã xem lời giải',
  self_reported: 'Tự đánh giá chưa vững',
  skipped: 'Bỏ qua',
};
