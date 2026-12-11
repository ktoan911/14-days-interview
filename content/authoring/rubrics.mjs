// Rubric definitions. Weights for ordinary days follow the curriculum
// (Algorithms 50, AI 25, SE 15, Technical English 10; days without an SE
// block are scored out of 85) and the
// sub-criteria come from Table 3 of Lo_trinh_AI_SE_14_ngay.docx.
// Mock rubrics come from mock_rules of Day 13 and Day 14.

export const RUBRIC_VERSION = 'rubric-2026-12-11-v1';

export const RUBRICS = {
  algorithms: {
    id: 'algorithms',
    label_vi: 'Algorithms và coding',
    max: 50,
    criteria: [
      { id: 'correctness', label_vi: 'Đúng bài', max: 20 },
      { id: 'approach_complexity', label_vi: 'Cách làm và Big O', max: 15 },
      { id: 'edge_tests', label_vi: 'Edge cases và test', max: 10 },
      { id: 'clarity', label_vi: 'Code dễ đọc', max: 5 },
    ],
  },
  ai: {
    id: 'ai',
    label_vi: 'AI',
    max: 25,
    criteria: [
      { id: 'core_idea', label_vi: 'Hiểu ý chính', max: 15 },
      { id: 'application', label_vi: 'Áp dụng vào tình huống và trade-off', max: 10 },
    ],
  },
  se: {
    id: 'se',
    label_vi: 'Software engineering',
    max: 15,
    criteria: [
      { id: 'explanation', label_vi: 'Giải thích đúng', max: 8 },
      { id: 'decision', label_vi: 'Tìm lỗi hoặc đưa quyết định hợp lý', max: 7 },
    ],
  },
  english: {
    id: 'english',
    label_vi: 'Technical English',
    max: 10,
    criteria: [
      { id: 'followable', label_vi: 'Người nghe theo được', max: 7 },
      { id: 'terminology', label_vi: 'Dùng thuật ngữ rõ', max: 3 },
    ],
  },
  // Formative checks (review, concept checks, repair reflections) give feedback
  // but never count toward the daily total.
  formative: {
    id: 'formative',
    label_vi: 'Kiểm tra nhanh (không tính vào tổng ngày)',
    max: 10,
    criteria: [
      { id: 'understanding', label_vi: 'Hiểu đúng ý cần ôn', max: 7 },
      { id: 'expression', label_vi: 'Diễn đạt rõ', max: 3 },
    ],
  },
  mock_se: {
    id: 'mock_se',
    label_vi: 'Rubric mock Software Engineer',
    max: 100,
    criteria: [
      { id: 'correctness', label_vi: 'Tính đúng', max: 35 },
      { id: 'reasoning_complexity', label_vi: 'Reasoning/complexity', max: 20 },
      { id: 'testing_debugging', label_vi: 'Testing/debugging', max: 15 },
      { id: 'python_se', label_vi: 'Software engineering', max: 20 },
      { id: 'communication', label_vi: 'Giao tiếp', max: 10 },
    ],
  },
  mock_ai: {
    id: 'mock_ai',
    label_vi: 'Rubric mock AI Engineer',
    max: 100,
    criteria: [
      { id: 'framing', label_vi: 'Đặt bài toán', max: 20 },
      { id: 'data_leakage', label_vi: 'Dữ liệu/leakage', max: 20 },
      { id: 'evaluation', label_vi: 'Evaluation', max: 20 },
      { id: 'fundamentals', label_vi: 'ML/LLM fundamentals', max: 20 },
      { id: 'deployment_limits', label_vi: 'Triển khai và giới hạn', max: 10 },
      { id: 'communication', label_vi: 'Giao tiếp', max: 10 },
    ],
  },
};

export const DAILY_WEIGHTS = { algorithms: 50, ai: 25, se: 15, english: 10 };

export const ASSESSMENT_STATES = [
  { id: 'not_started', label_vi: 'Chưa làm' },
  { id: 'attempted', label_vi: 'Đã thử nhưng chưa vững' },
  { id: 'assisted', label_vi: 'Làm được khi có gợi ý' },
  { id: 'independent', label_vi: 'Tự làm được và giải thích được' },
];
