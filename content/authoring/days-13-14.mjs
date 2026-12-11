// Mock interviews (Day 13 SE, Day 14 AI) and their repair phases.
// The mock questions below are newly authored assessment variants: the
// curriculum's own examples (first_single_alert, next-day electricity demand)
// were previewed in the source files, so they are used only for repair
// practice and are never presented as unseen.

export const extensionSpecs = {
  'd12-code-dp': {
    pattern_vi: 'DP một chiều (mở rộng, Day 12)',
    private: {
      answer_bearing_checks: [3],
      key_points: [
        'Defines the state: ways(i) = number of move sequences that reach position i exactly.',
        'Base cases: ways(0) = 1 (empty sequence) and ways(1) = 1; recurrence ways(i) = ways(i-1) + ways(i-2) because the last move was 1 or 2.',
        'Uses tabulation or memoization so each subproblem is solved once: O(n) time; O(1) or O(n) space.',
      ],
      common_mistakes: ['Plain recursion without memoization (exponential).', 'Wrong base case ways(2) = 1.', 'Reciting Fibonacci without explaining the state.'],
      hints: [
        'Hãy nghĩ về bước cuối cùng để tới vị trí n: nó dài 1 hay 2?',
        'Đặt ways(i) là số cách tới đúng vị trí i. ways(n) liên hệ thế nào với ways(n−1) và ways(n−2)? Base case là gì?',
        'Lưu hai giá trị trước đó: bắt đầu từ ways(0) = 1, ways(1) = 1, lặp i từ 2 đến n, cập nhật, trả ways(n).',
      ],
      solution: {
        code: 'def count_routes(n: int) -> int:\n    two_back, one_back = 1, 1  # ways(0), ways(1)\n    for _ in range(2, n + 1):\n        two_back, one_back = one_back, one_back + two_back\n    return one_back',
        explanation_vi: 'State ways(i); mỗi chuỗi tới i kết thúc bằng bước 1 (từ i−1) hoặc bước 2 (từ i−2). Mỗi bài toán con tính một lần: O(n) time, O(1) space.',
      },
      reference_tests: 'assert count_routes(1) == 1\nassert count_routes(2) == 2\nassert count_routes(3) == 3\nassert count_routes(5) == 8\nassert count_routes(30) == 1346269',
    },
  },
};

const SE_MOCK_PROBLEM = {
  title_en: 'Most frequent status code',
  prompt_en:
    'Given a list of integer status codes from a service log, return the code that appears most often. If several codes are tied, return the one whose first appearance is earliest in the list. Return None for an empty list. Do not modify the input.',
  signature: 'def most_common_code(codes: list[int]) -> int | None:',
  examples: [
    { input: '[500, 200, 404, 200, 500]', output: '500' },
    { input: '[]', output: 'None' },
  ],
  edge_cases: ['Empty list', 'One code', 'A tie between several codes', 'All codes different'],
  constraints: 'Treat integers as bounded-size values for complexity analysis. Do not use collections.Counter.most_common for the tie-break.',
};

export default [
  {
    day: 13,
    mock: { rubric: 'mock_se', minutes: 30 },
    steps: [
      {
        id: 'd13-m1',
        slot: 'mock',
        phase: 'mock',
        kind: 'text',
        minutes: 3,
        title_vi: 'Self-introduction và xác nhận yêu cầu',
        prompt_en:
          'Please introduce yourself in about one minute: your background and what kind of engineering work you enjoy. Then tell me which language you will use today and ask any question you have about the interview format.',
        rubric: 'mock_se',
        mock_criteria: ['communication'],
        private: {
          key_points: ['Clear, structured introduction (background → relevant experience → interest).', 'Confirms Python and asks a sensible clarifying question about format.'],
          common_mistakes: ['Reading a long résumé.', 'No question or confirmation.'],
          hints: [],
          solution: {
            answer_en:
              'Example: Hi, I am ... I studied ... and most recently worked on ... I enjoy building reliable back-end services and data tools. I will use Python today. Could you tell me whether you would like me to talk through my approach before I start coding?',
            explanation_vi: 'Ngắn, có cấu trúc, xác nhận yêu cầu.',
          },
        },
      },
      {
        id: 'd13-m2',
        slot: 'mock',
        phase: 'mock',
        kind: 'text',
        minutes: 4,
        title_vi: 'Một câu thiết kế API',
        prompt_en:
          'A `POST /orders` endpoint sometimes creates the same order twice: the client times out and retries, but the first request had already succeeded. Why does this happen, and how would you change the API so a retry is safe?',
        rubric: 'mock_se',
        mock_criteria: ['python_se'],
        private: {
          key_points: ['A timeout does not mean the request failed: the server may have committed the order before the response was lost, and POST is not idempotent, so the retry creates a second order.', 'Fix: an idempotency key sent by the client and stored with a unique constraint; a repeated key returns the original result instead of creating a new order.', 'Mentions a trade-off or detail: how long keys are kept, same key with a different body → 409/422, or using PUT with a client-chosen ID.'],
          common_mistakes: ['Blaming the client and only saying "do not retry".', 'Checking "does a similar order exist?" without a unique key, which still races.'],
          hints: [],
          solution: {
            answer_en:
              'A timeout only tells the client it did not get a response; the server may already have saved the order. POST is not idempotent, so the retry is treated as a new request and creates a duplicate. I would have the client send an idempotency key, for example a UUID in an Idempotency-Key header, and store it with the order under a unique constraint. If the same key arrives again, the server returns the original response instead of creating another order. The key should be kept for a limited time, and a reused key with a different body should be rejected.',
            explanation_vi: 'Timeout không có nghĩa là thất bại; POST không idempotent → dùng idempotency key + unique constraint.',
          },
        },
      },
      {
        id: 'd13-m3',
        slot: 'mock',
        phase: 'mock',
        kind: 'code',
        minutes: 15,
        title_vi: 'Một bài live coding',
        ...SE_MOCK_PROBLEM,
        rubric: 'mock_se',
        mock_criteria: ['correctness', 'reasoning_complexity'],
        private: {
          key_points: [
            'Clarifies requirements (tie-break, empty input) before coding.',
            'Counts with a dict in one pass; then finds the best code with a tie-break by first appearance (e.g., iterate the original list or dict insertion order, update only on strictly greater count).',
            'Correct on ties: [500, 200, 404, 200, 500] → 500; empty → None.',
            'O(n) time, O(k) space; explains the reasoning.',
          ],
          common_mistakes: ['Using max(counts, key=counts.get) without explaining that dict insertion order provides the tie-break.', 'Returning the last tied code.', 'Crashing on an empty list.'],
          hints: [],
          solution: {
            code: 'def most_common_code(codes: list[int]) -> int | None:\n    counts: dict[int, int] = {}\n    for code in codes:\n        counts[code] = counts.get(code, 0) + 1\n    best_code = None\n    best_count = 0\n    for code, count in counts.items():  # insertion order = first appearance\n        if count > best_count:\n            best_code, best_count = code, count\n    return best_code',
            explanation_vi: 'Dict giữ thứ tự chèn = thứ tự xuất hiện đầu tiên; chỉ cập nhật khi lớn hơn hẳn nên hòa thì giữ mã xuất hiện trước. O(n) time, O(k) space.',
          },
          reference_tests:
            'assert most_common_code([500, 200, 404, 200, 500]) == 500\nassert most_common_code([]) is None\nassert most_common_code([404]) == 404\nassert most_common_code([1, 2, 3]) == 1\nassert most_common_code([3, 1, 1, 3, 2, 2]) == 3\nassert most_common_code([2, 9, 9]) == 9\nsrc = [1, 1]\nmost_common_code(src)\nassert src == [1, 1]',
        },
      },
      {
        id: 'd13-m4',
        slot: 'mock',
        phase: 'mock',
        kind: 'text',
        minutes: 4,
        title_vi: 'Testing hoặc debugging của chính bài đó',
        prompt_en:
          'List the tests you would run for your most_common_code function. For each test, give the input, the expected output and the bug it would catch. If one of them failed, how would you debug it?',
        rubric: 'mock_se',
        mock_criteria: ['testing_debugging'],
        private: {
          key_points: ['Tests: empty list → None; single code; tie where the earlier code must win (and a tie where the later one appears first in count order); all different → first code; input unchanged.', 'Each test linked to a specific bug.', 'Debugging: reproduce with the failing input, dry run or print counts and the running best, fix, re-run all tests.'],
          common_mistakes: ['Only the example from the prompt.'],
          hints: [],
          solution: {
            answer_en:
              'An empty list should return None, which catches crashes on max of an empty collection. [404] should return 404. [3, 1, 1, 3] should return 3, which catches choosing the later code in a tie. [1, 2, 3] should return 1. I would also check the input is unchanged. If a test failed, I would reproduce it with that input, print the counts dictionary and the current best after each step, compare with my expectation, fix the code and re-run every test.',
            explanation_vi: 'Test gắn với lỗi; quy trình debug.',
          },
        },
      },
      {
        id: 'd13-m5',
        slot: 'mock',
        phase: 'mock',
        kind: 'text',
        minutes: 4,
        title_vi: 'Một câu software engineering',
        prompt_en: 'How would you test and review the function you just wrote before using it in a production service?',
        rubric: 'mock_se',
        mock_criteria: ['python_se', 'communication'],
        private: {
          key_points: ['Automated unit tests including edge cases, run in CI; maybe property-style checks against a simple reference.', 'Clear contract: types, None for empty input, no mutation; input validation at the service boundary.', 'Code review for readability and complexity; consider integration issues (very large logs, streaming input, non-integer codes, performance, logging).'],
          common_mistakes: ['"I would run it on the sample and check it works."'],
          hints: [],
          solution: {
            answer_en:
              'I would turn my edge cases into automated unit tests that run in CI, and compare the function against a simple reference implementation on random inputs. I would document the contract with type hints and a docstring, including None for empty input and that the input is not modified. In review I would check naming, complexity and how it is called: for example, whether codes arrive as a huge list that should be streamed, and whether invalid values are validated before they reach this function.',
            explanation_vi: 'Test tự động, hợp đồng, review, tích hợp.',
          },
        },
      },
      {
        id: 'd13-r1',
        slot: 'repair',
        phase: 'repair',
        kind: 'reflection',
        minutes: 5,
        title_vi: 'Nhận xét và chấm theo rubric',
        prompt_en:
          'Read the mock feedback for each question. Write the single most important error to fix first, the evidence from your answer, and why it matters in an interview. You may answer in Vietnamese or English.',
        rubric: 'formative',
        private: {
          key_points: ['Chooses one error backed by the mock evidence; distinguishes a temporary syntax slip from a pattern gap.'],
          common_mistakes: ['Listing everything without priority.'],
          hints: ['Nhìn tiêu chí có điểm thấp nhất so với điểm tối đa.', 'Lỗi đó là lỗi syntax nhất thời hay lỗ hổng về pattern/tư duy?', 'Lỗi ưu tiên → bằng chứng → lý do quan trọng.'],
          solution: { answer_en: 'Example: My most important error was the tie-break; I returned the last tied code. Evidence: my code used >= when updating. It matters because it is a correctness bug, not a style issue.', explanation_vi: 'Một lỗi, có bằng chứng.' },
        },
      },
      {
        id: 'd13-r2',
        slot: 'repair',
        phase: 'repair',
        kind: 'code',
        minutes: 15,
        from: 'exercise',
        title_vi: 'Sửa một lỗi trọng tâm',
        practiced_note_vi: 'Bài này đã xuất hiện trong tài liệu lộ trình nên là bài luyện có chuẩn bị, không tính là đề chưa từng thấy.',
        rubric: 'algorithms',
        private: {
          answer_bearing_checks: [],
          key_points: ['First pass counts each code with a dict; second pass over the ORIGINAL list returns the first code whose count is 1.', 'Returns None when none; empty list handled; input unchanged; O(n) time, O(k) space.'],
          common_mistakes: ['Second pass over a set (loses order).', 'Returning the first code that appears once among the codes seen so far in a single pass.'],
          hints: [
            'Bạn chỉ biết một mã xuất hiện "đúng một lần trong cả list" sau khi đã xem hết list.',
            'Lượt 1 đếm bằng dict; lượt 2 cần duyệt theo thứ tự nào để tìm mã "đầu tiên"?',
            'Đếm tần suất → duyệt lại codes theo thứ tự gốc → gặp mã có count 1 thì trả → hết vòng trả None.',
          ],
          solution: {
            code: 'def first_single_alert(codes: list[int]) -> int | None:\n    counts: dict[int, int] = {}\n    for code in codes:\n        counts[code] = counts.get(code, 0) + 1\n    for code in codes:\n        if counts[code] == 1:\n            return code\n    return None',
            explanation_vi: 'Hai lượt: đếm rồi duyệt theo thứ tự gốc. O(n) time, O(k) space.',
          },
          reference_tests:
            'assert first_single_alert([8, 4, 8, 6, 4, 2]) == 6\nassert first_single_alert([3, 3]) is None\nassert first_single_alert([]) is None\nassert first_single_alert([5]) == 5\nassert first_single_alert([1, 2, 3]) == 1',
        },
      },
      {
        id: 'd13-r3',
        slot: 'repair',
        phase: 'repair',
        kind: 'code',
        minutes: 5,
        title_vi: 'Thử lại không nhìn lời giải',
        prompt_en:
          'Without looking at earlier answers, write most_common_code again from memory. Then, in comments, trace it on codes = [5, 1, 5, 1, 2], state the result, and give its time and auxiliary space.',
        signature: 'def most_common_code(codes: list[int]) -> int | None:',
        examples: [{ input: '[5, 1, 5, 1, 2]', output: '(trace it yourself)' }],
        edge_cases: ['Tie between the first two codes', 'Empty list'],
        constraints: 'Same contract as the mock problem.',
        rubric: 'algorithms',
        private: {
          key_points: ['Correct implementation with tie-break; trace shows counts {5: 2, 1: 2, 2: 1} and result 5.', 'O(n) time, O(k) space.'],
          common_mistakes: ['Returning 1 for the tie.'],
          hints: ['Nhớ lại: hai việc — đếm, rồi chọn theo thứ tự xuất hiện.', 'Khi hòa, điều kiện cập nhật nên là > hay >=?', 'Đếm bằng dict → duyệt dict (thứ tự chèn) → cập nhật khi lớn hơn hẳn.'],
          solution: {
            code: 'def most_common_code(codes: list[int]) -> int | None:\n    counts: dict[int, int] = {}\n    for code in codes:\n        counts[code] = counts.get(code, 0) + 1\n    best_code, best_count = None, 0\n    for code, count in counts.items():\n        if count > best_count:\n            best_code, best_count = code, count\n    return best_code\n# Trace [5, 1, 5, 1, 2]: counts = {5: 2, 1: 2, 2: 1}; 5 is seen first with 2, 1 ties but is not greater -> 5.\n# Time O(n), auxiliary space O(k) for k distinct codes.',
            explanation_vi: 'Kết quả 5.',
          },
          reference_tests: 'assert most_common_code([5, 1, 5, 1, 2]) == 5\nassert most_common_code([]) is None',
        },
      },
      {
        id: 'd13-r4',
        slot: 'repair',
        phase: 'repair',
        kind: 'reflection',
        minutes: 5,
        title_vi: 'Checkpoint và lịch ôn',
        prompt_en:
          'Checkpoint: what did you actually complete independently in the mock, what help did you use, which error still needs work, and on which learning day will you review it? Do not predict whether you will pass.',
        rubric: 'formative',
        private: {
          key_points: ['Separates independent work from assisted work; names one error and a concrete review day.'],
          common_mistakes: ['Predicting interview success.'],
          hints: ['Xem cột "hỗ trợ" trong lịch sử.', 'Một lỗi cụ thể và một bài luyện cụ thể.', 'Độc lập → hỗ trợ → lỗi → ngày ôn.'],
          solution: { answer_en: 'Example: I completed the coding question independently but my tie-break was wrong; I used no hints in the mock and two hints in repair. I will review tie-breaking with counts on Day 14 and again after the mock.', explanation_vi: 'Ghi nhận trung thực.' },
        },
      },
    ],
  },

  {
    day: 14,
    mock: { rubric: 'mock_ai', minutes: 30 },
    scenario_en:
      'Scenario for this mock: a city bike-sharing company wants to predict how many bikes will be rented at each station tomorrow, using two years of hourly rental records, weather data and a calendar of holidays and events. The company also runs an internal assistant that answers mechanics\' questions from maintenance manuals using retrieval-augmented generation (RAG).',
    steps: [
      {
        id: 'd14-m1',
        slot: 'mock',
        phase: 'mock',
        kind: 'text',
        minutes: 3,
        title_vi: 'Self-introduction và bối cảnh bài toán',
        prompt_en:
          'Briefly introduce yourself. Then restate the bike-demand problem in your own words: what exactly would the model predict, for which unit and time horizon, and which decision would the prediction support? State any assumptions.',
        rubric: 'mock_ai',
        mock_criteria: ['framing', 'communication'],
        private: {
          key_points: ['Target: number of rentals per station for the next day (or per hour tomorrow); unit and horizon explicit.', 'Decision: rebalancing trucks, staffing, maintenance scheduling.', 'States assumptions and asks a clarifying question (granularity, new stations).'],
          common_mistakes: ['Jumping to model names.'],
          hints: [],
          solution: { answer_en: 'Example: The model predicts the number of rentals at each station for each hour of the next day, so the operations team can plan where to move bikes overnight. I assume predictions are made in the evening with data up to that time.', explanation_vi: 'Đơn vị, thời gian, quyết định.' },
        },
      },
      {
        id: 'd14-m2',
        slot: 'mock',
        phase: 'mock',
        kind: 'text',
        minutes: 8,
        title_vi: 'ML nền tảng',
        prompt_en:
          'Is this a regression or a classification task as stated? Propose a simple baseline and a first model. Which features would be available at prediction time, and how would you know the model is better than the baseline?',
        rubric: 'mock_ai',
        mock_criteria: ['fundamentals', 'framing'],
        private: {
          key_points: ['Regression (count target), possibly with a count-appropriate loss.', 'Baseline: same hour last week / historical average for station-hour-weekday.', 'First model: gradient-boosted trees or linear model with calendar, weather forecast (not actual), lagged demand, station features.', 'Compare on the same time-based validation with MAE/RMSE.'],
          common_mistakes: ['Using tomorrow\'s actual weather as a feature.', 'No baseline.'],
          hints: [],
          solution: { answer_en: 'It is regression because the target is a count. A baseline is the average rentals for the same station, weekday and hour over recent weeks. A first model could be gradient-boosted trees using calendar features, holidays, weather forecasts and lagged demand. I would only use features known the evening before, and compare MAE with the baseline on a later time period.', explanation_vi: 'Regression, baseline, feature có sẵn.' },
        },
      },
      {
        id: 'd14-m3',
        slot: 'mock',
        phase: 'mock',
        kind: 'text',
        minutes: 8,
        title_vi: 'Data split, leakage và evaluation',
        prompt_en:
          'How would you split the data into training, validation and test sets? Name two specific ways leakage could happen in this project, and which metric or metrics you would report and why.',
        rubric: 'mock_ai',
        mock_criteria: ['data_leakage', 'evaluation'],
        private: {
          key_points: ['Time-based split (train on earlier months, validate and test on later ones) or rolling-origin evaluation; no random shuffling.', 'Leakage examples: actual observed weather instead of forecast; features aggregated over periods including the target day; scaling/encoding fit on all data; station-level statistics computed with future data.', 'Metrics: MAE (interpretable in bikes), maybe RMSE or error per station; compare with baseline; look at errors on holidays/events.'],
          common_mistakes: ['Random split for time series.'],
          hints: [],
          solution: { answer_en: 'I would split by time: train on the first eighteen months, validate on the next three and test on the last three, or use rolling windows. Leakage could come from using the observed weather instead of the forecast available the evening before, or from rolling averages that include the day being predicted. I would report MAE because it is in bikes and easy to explain, broken down by station and for holidays, always next to the baseline.', explanation_vi: 'Chia theo thời gian; leakage cụ thể; MAE.' },
        },
      },
      {
        id: 'd14-m4',
        slot: 'mock',
        phase: 'mock',
        kind: 'text',
        minutes: 6,
        title_vi: 'Tình huống LLM/RAG',
        prompt_en:
          'A mechanic reports that the maintenance assistant confidently gave a wrong torque value for a brake part. How would you find out whether retrieval or generation caused it, and what would you change in each case?',
        rubric: 'mock_ai',
        mock_criteria: ['fundamentals', 'evaluation'],
        private: {
          key_points: ['Inspect logged retrieved chunks for that query: correct manual section present or not.', 'Retrieval fix: chunking tables, metadata filters by part model, hybrid keyword search, better query.', 'Generation fix: prompt to quote values verbatim with citation, refuse when unsure; check conflicting manual versions.', 'Add to evaluation set; safety-critical numbers need citations.'],
          common_mistakes: ['Immediately fine-tuning.'],
          hints: [],
          solution: { answer_en: 'I would look at the logged retrieval results for that question. If the correct manual page was not retrieved, it is a retrieval problem: tables may be chunked badly or the wrong bike model was matched, so I would add metadata filters and keyword search. If the page was retrieved but the answer was wrong, it is generation: I would require the answer to quote the value with a citation and to say it is unsure otherwise. I would add this case to the evaluation set.', explanation_vi: 'Phân biệt bằng log truy xuất.' },
        },
      },
      {
        id: 'd14-m5',
        slot: 'mock',
        phase: 'mock',
        kind: 'text',
        minutes: 5,
        title_vi: 'AI pipeline và triển khai',
        prompt_en:
          'After deploying the bike-demand model, what would you monitor? How would you tell a service failure apart from data drift or a drop in prediction quality? Mention one limitation of your approach.',
        rubric: 'mock_ai',
        mock_criteria: ['deployment_limits', 'communication'],
        private: {
          key_points: ['Service health: latency, errors, missing predictions, input validation failures.', 'Data drift: feature distributions vs training (weather, new stations, schema changes).', 'Quality: MAE once actuals arrive, compared to baseline; per-station.', 'Versioning of model and data; limitation such as new stations without history or rare events.'],
          common_mistakes: ['Only monitoring accuracy.'],
          hints: [],
          solution: { answer_en: 'I would monitor three layers. Service health: request errors, latency and whether every station got a prediction. Input data: feature distributions compared with training, missing weather data or new stations. Quality: MAE against actual rentals the next day, compared with the baseline. A service failure shows up as errors or missing outputs, drift as changed inputs, and quality loss as rising error even when inputs look normal. One limitation is that new stations have no history.', explanation_vi: 'Ba tầng theo dõi.' },
        },
      },
      {
        id: 'd14-r1',
        slot: 'repair',
        phase: 'repair',
        kind: 'reflection',
        minutes: 5,
        title_vi: 'Nhận xét và chấm theo rubric',
        prompt_en:
          'Read the mock feedback. Write the biggest gap in your AI reasoning (framing, data/leakage, evaluation, fundamentals or deployment), the evidence from your answers, and whether you will repair it with the concept question or the coding exercise in the next step. You may answer in Vietnamese or English.',
        rubric: 'formative',
        private: {
          key_points: ['Chooses the biggest gap based on evidence; chooses the repair format accordingly (concept repair if the AI gap is large).'],
          common_mistakes: [],
          hints: ['Tiêu chí nào thấp nhất so với điểm tối đa?', 'Nếu lỗ hổng AI lớn, dùng trọn 15 phút cho phần AI.', 'Lỗ hổng → bằng chứng → lựa chọn bài sửa.'],
          solution: { answer_en: 'Example: My biggest gap was leakage: I proposed a random split and used observed weather. I will use the concept repair question.', explanation_vi: '' },
        },
      },
      {
        id: 'd14-r2',
        slot: 'repair',
        phase: 'repair',
        kind: 'text',
        minutes: 15,
        title_vi: 'Sửa một lỗi tư duy hoặc coding nhỏ',
        prompt_en: 'How would you build and evaluate a first model to predict next-day electricity demand using historical data?',
        practiced_note_vi: 'Câu hỏi điện năng đã xuất hiện trong tài liệu lộ trình nên đây là bài sửa lỗi có chuẩn bị. Nếu lỗ hổng chính là coding, chọn biến thể coding.',
        rubric: 'ai',
        variants: ['default', 'd14-code'],
        private: {
          key_points: ['Frames target (daily or hourly demand for the next day) and decision; regression.', 'Features available at prediction time (calendar, holidays, temperature forecast, lagged demand); seasonal-naive baseline.', 'Time-based split, leakage control (no actual future weather, no future aggregates), MAE/MAPE vs baseline, error analysis on peaks and holidays.'],
          common_mistakes: ['Random split.', 'Skipping baseline.'],
          hints: ['Bắt đầu từ: dự đoán chính xác cái gì, vào lúc nào, dùng cho quyết định gì?', 'Feature nào thực sự có sẵn vào tối hôm trước? Baseline đơn giản nhất là gì?', 'Khung: framing → baseline → feature có sẵn → chia theo thời gian → metric so với baseline → phân tích lỗi.'],
          solution: {
            answer_en:
              'I would predict total demand for each hour of the next day, made the evening before. As a baseline I would use the same hour one week earlier. Features would be calendar and holiday indicators, temperature forecasts and lagged demand up to the prediction time, never actual future weather. I would split by time and evaluate with MAE and MAPE against the baseline, then analyse errors on peaks and holidays before trying a more complex model.',
            explanation_vi: 'Quy trình có giả định và kiểm soát leakage.',
          },
        },
      },
      {
        id: 'd14-r3',
        slot: 'repair',
        phase: 'repair',
        kind: 'text',
        minutes: 5,
        title_vi: 'Trả lời lại không nhìn ghi chú',
        prompt_en:
          'Without notes, answer again the mock question where your feedback showed the biggest gap. Keep it under 150 words and state your assumptions.',
        rubric: 'formative',
        private: {
          key_points: ['Improved answer addressing the specific gap from feedback; assumptions stated.'],
          common_mistakes: ['Copying the previous answer.'],
          hints: ['Đọc lại câu hỏi mock tương ứng, không đọc nhận xét.', 'Tập trung vào đúng tiêu chí bị điểm thấp.', 'Giả định → ý chính → cách kiểm tra.'],
          solution: { answer_en: 'Depends on the chosen question; see the corresponding mock model answer.', explanation_vi: '' },
        },
      },
      {
        id: 'd14-r4',
        slot: 'repair',
        phase: 'repair',
        kind: 'reflection',
        minutes: 5,
        title_vi: 'Chốt danh sách cần ôn',
        prompt_en:
          'Choose at most three items to keep practising before your interviews. For each: the evidence from a mock, the concrete exercise you will practise, and when. If you have days left before 7 January 2027, start with the most important error rather than new topics.',
        rubric: 'formative',
        private: {
          key_points: ['At most three items, each with mock evidence and a concrete exercise.'],
          common_mistakes: ['A long list of new topics.'],
          hints: ['Lấy bằng chứng từ cả hai buổi mock.', 'Mỗi mục: lỗi → bài luyện → thời điểm.', 'Tối đa ba mục, ưu tiên lỗi nền tảng.'],
          solution: { answer_en: 'Example: 1) Tie-breaking with counts (Day 13 mock coding): redo most_common_code on new data on the next study day. 2) Time-based splits (Day 14 Q3): answer the electricity question again in two days. 3) Testing before saying done: write four tests for every practice problem.', explanation_vi: '' },
        },
      },
    ],
  },
];

export const d14CodeVariant = {
  id: 'd14-code',
  from: 'exercise',
  kind: 'code',
  rubric: 'algorithms',
  pattern_vi: 'Đếm theo điều kiện (bài chữa Day 14)',
  private: {
    answer_bearing_checks: [],
    key_points: ['Single pass over paired labels (zip) counting the four cases with positive class 1.', 'Does not swap true and predicted labels; returns all four keys even for empty input; inputs unchanged.', 'O(n) time, O(1) space.'],
    common_mistakes: ['Swapping fp and fn.', 'Missing keys when a case never occurs.'],
    hints: [
      'Với mỗi cặp (nhãn thật, nhãn dự đoán) có đúng bốn khả năng. Đó là những khả năng nào?',
      'Duyệt song song hai list bằng zip; khởi tạo dict với cả bốn key bằng 0.',
      'Khởi tạo {"tp": 0, "fp": 0, "tn": 0, "fn": 0} → với mỗi (t, p): tăng đúng một key theo bảng → trả dict.',
    ],
    solution: {
      code: 'def confusion_counts(y_true: list[int], y_pred: list[int]) -> dict[str, int]:\n    counts = {"tp": 0, "fp": 0, "tn": 0, "fn": 0}\n    for actual, predicted in zip(y_true, y_pred):\n        if predicted == 1:\n            counts["tp" if actual == 1 else "fp"] += 1\n        else:\n            counts["fn" if actual == 1 else "tn"] += 1\n    return counts',
      explanation_vi: 'FP: dự đoán 1 nhưng thật là 0; FN: dự đoán 0 nhưng thật là 1. O(n).',
    },
    reference_tests:
      "assert confusion_counts([1,0,1,0], [1,1,0,0]) == {'tp': 1, 'fp': 1, 'tn': 1, 'fn': 1}\nassert confusion_counts([], []) == {'tp': 0, 'fp': 0, 'tn': 0, 'fn': 0}\nassert confusion_counts([0,0], [1,1]) == {'tp': 0, 'fp': 2, 'tn': 0, 'fn': 0}\nassert confusion_counts([1,0], [1,0]) == {'tp': 1, 'fp': 0, 'tn': 1, 'fn': 0}",
  },
};

// Hints for mock questions. They are NEVER served while a mock is in strict
// mode; they become available only after the learner explicitly switches the
// session to assisted practice (recorded as assisted).
export const mockHints = {
  'd13-m1': [
    'Cấu trúc 3 phần: hiện tại bạn làm gì → một kinh nghiệm liên quan → điều bạn quan tâm ở vị trí này.',
    'Sau phần giới thiệu, xác nhận ngôn ngữ và hỏi một câu về cách phỏng vấn diễn ra.',
    '"Hi, I am ... Recently I ... I enjoy ... I will use Python. Could you ...?"',
  ],
  'd13-m2': [
    'Client bị timeout có chắc là server chưa lưu đơn hàng không?',
    'POST không idempotent: gửi lại là một yêu cầu mới. Server cần một cách nhận ra "đây là lần gửi lại".',
    'Nguyên nhân (timeout ≠ thất bại) → idempotency key + unique constraint → trả lại kết quả cũ → một chi tiết (thời hạn key, key trùng nhưng body khác).',
  ],
  'd13-m3': [
    'Có hai việc: biết mỗi mã xuất hiện bao nhiêu lần, và chọn mã thắng theo luật hòa.',
    'Dict đếm tần suất; dict trong Python giữ thứ tự chèn = thứ tự xuất hiện đầu tiên.',
    'Đếm → duyệt theo thứ tự xuất hiện → chỉ cập nhật khi số lần lớn hơn hẳn → list rỗng trả None.',
  ],
  'd13-m4': [
    'Mỗi test nên nhắm một lỗi có thể xảy ra trong code của bạn.',
    'Nghĩ về: rỗng, một phần tử, hòa, tất cả khác nhau, input không bị sửa.',
    'Mỗi dòng: input → expected → lỗi bị bắt. Cuối cùng: cách tái hiện và in trạng thái để debug.',
  ],
  'd13-m5': [
    'Production cần nhiều hơn "chạy đúng với ví dụ".',
    'Test tự động, hợp đồng (type hints, docstring), review, và cách hàm được gọi trong hệ thống.',
    'Unit test + CI → hợp đồng input/output → review → rủi ro tích hợp (dữ liệu lớn, dữ liệu sai).',
  ],
  'd14-m1': [
    'Mô hình dự đoán đại lượng nào, cho đơn vị nào (trạm? giờ?), trước bao lâu?',
    'Ai dùng dự đoán và để quyết định gì (ví dụ điều xe giữa các trạm)?',
    'Target → đơn vị và thời điểm → quyết định → giả định.',
  ],
  'd14-m2': [
    'Đầu ra là số lượng hay nhãn?',
    'Baseline đơn giản dựa trên lịch sử cùng trạm, cùng giờ, cùng thứ. Feature nào đã biết vào tối hôm trước?',
    'Loại bài toán → baseline → mô hình đầu tiên → feature có sẵn → so sánh trên cùng tập validation theo thời gian.',
  ],
  'd14-m3': [
    'Dữ liệu theo thời gian: chia ngẫu nhiên có vấn đề gì?',
    'Leakage = thông tin không có lúc dự đoán. Thời tiết thực tế ngày mai có sẵn vào tối nay không?',
    'Chia theo thời gian → hai ví dụ leakage cụ thể → metric dễ giải thích, so với baseline.',
  ],
  'd14-m4': [
    'Bằng chứng đầu tiên: những đoạn tài liệu nào đã được đưa cho mô hình?',
    'Đoạn đúng vắng mặt → một loại lỗi; có mặt nhưng trả lời sai → loại kia.',
    'Xem log truy xuất → phân loại → cách sửa cho từng loại → thêm vào bộ đánh giá.',
  ],
  'd14-m5': [
    'Có ba thứ có thể hỏng: dịch vụ, dữ liệu vào, chất lượng dự đoán.',
    'Mỗi loại có tín hiệu riêng: lỗi/latency, phân phối feature, sai số khi có nhãn thật.',
    'Liệt kê theo ba tầng → cách phân biệt → một giới hạn (ví dụ trạm mới).',
  ],
};
