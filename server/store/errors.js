import { AppError } from '../http.js';

// Maps exceptions raised by the SQL functions (raise exception '<code>') to
// learner-facing Vietnamese messages.
const KNOWN = {
  not_authenticated: [401, 'Bạn cần đăng nhập.'],
  not_found: [404, 'Không tìm thấy dữ liệu (hoặc dữ liệu không thuộc tài khoản này).'],
  too_large: [413, 'Nội dung quá dài.'],
  empty_answer: [400, 'Câu trả lời đang trống.'],
  bad_mode: [400, 'Chế độ nộp bài không hợp lệ.'],
  attempt_required: [409, 'Cần nộp ít nhất một lần thử trước.'],
  feedback_not_ready: [409, 'Chưa có nhận xét cho lần nộp này. Bạn có thể chờ chấm, thử chấm lại, hoặc chọn "Bỏ qua tạm thời".'],
  hint_out_of_order: [409, 'Gợi ý được mở lần lượt từng cấp.'],
  bad_action: [400, 'Thao tác không hợp lệ.'],
  bad_phase: [400, 'Phase không hợp lệ.'],
  bad_day: [400, 'Ngày không hợp lệ.'],
  bad_assessment: [400, 'Mức tự đánh giá không hợp lệ.'],
  mock_not_started: [409, 'Buổi mock chưa bắt đầu.'],
  unknown_curriculum: [500, 'Chưa nạp nội dung khóa học vào cơ sở dữ liệu (chạy supabase/seed/*.sql).'],
  attempt_immutable: [409, 'Lần nộp đã lưu không thể sửa.'],
};

export function mapDbError(message, status = 400) {
  const m = String(message || '');
  const key = Object.keys(KNOWN).find((k) => m === k || m.startsWith(k));
  if (key) {
    const [st, vi] = KNOWN[key];
    return new AppError(st, key, vi);
  }
  if (/foreign key|violates foreign key/i.test(m)) return new AppError(400, 'unknown_step', 'Bước học không tồn tại trong nội dung hiện tại.');
  if (/check constraint|invalid input/i.test(m)) return new AppError(400, 'bad_input', 'Dữ liệu gửi lên không hợp lệ.');
  if (/permission denied/i.test(m)) return new AppError(403, 'forbidden', 'Không có quyền thực hiện thao tác này.');
  console.error('[bootcamp] storage error:', m.slice(0, 300));
  return new AppError(status >= 500 ? 503 : 400, 'storage_error', 'Lưu trữ báo lỗi. Hãy thử lại; bản nháp vẫn được giữ trên trình duyệt.', { retryable: status >= 500 });
}
