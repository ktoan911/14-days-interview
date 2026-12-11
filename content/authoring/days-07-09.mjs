// Original teaching content for Days 7–9.

const CORE_POOL_1_6 = ['cv-first-repeat', 'cv-pair-difference', 'cv-reverse-in-place', 'cv-backspace', 'cv-insert-position'];

export default [
  {
    day: 7,
    steps: [
      {
        id: 'd07-review',
        slot: 'review',
        phase: 'algorithms',
        kind: 'text',
        minutes: 3,
        title_vi: 'Ôn nhanh nội dung Day 6 và Day 4',
        prompt_en:
          'State the loop condition you used in binary search and what it says about the search range. Then describe how the two pointers move in your palindrome check when one side is punctuation.',
        rubric: 'formative',
        review_of: [6, 4],
        private: {
          key_points: ['while left <= right (closed range): at least one candidate remains; or left < right for half-open.', 'Only the pointer on the punctuation side moves; the other stays until both point at alphanumeric characters.'],
          common_mistakes: ['Moving both pointers when only one side is punctuation.'],
          hints: ['Khoảng của bạn là đóng hay nửa mở?', 'Nếu bên trái là dấu phẩy, con trỏ nào nên đứng yên?', 'Hai câu: điều kiện + ý nghĩa; cách di chuyển khi gặp ký tự bị bỏ qua.'],
          solution: {
            answer_en:
              'I used while left <= right with a closed range, which means at least one candidate index is still possible. In the palindrome check, if the left character is punctuation I move only left forward, and if the right one is punctuation I move only right backward; I compare only when both point at letters or digits.',
            explanation_vi: 'Quy ước khoảng và di chuyển có điều kiện.',
          },
        },
      },
      {
        id: 'd07-concept',
        slot: 'concept',
        phase: 'algorithms',
        kind: 'text',
        minutes: 7,
        title_vi: 'Chọn một điểm yếu từ nhật ký',
        prompt_en:
          'Look at your review log for Days 1–6. Pick one weak point. In English, describe (1) what went wrong or where you needed a hint, (2) the rule or check you will use next time, and (3) which variant problem below you will retry and why.',
        rubric: 'formative',
        lesson_vi: `**Tuần 1 không học thuật toán mới.**

Dùng bảng "Ôn tập" (nút *Lịch sử & ôn tập*) để xem bằng chứng thật: bài nào cần gợi ý, bài nào đã xem lời giải, lỗi nào lặp lại.

Quy tắc chọn:
1. Ưu tiên pattern nền tảng: list/dict/loop → hashing → Big O → two pointers → stack → binary search.
2. Chọn lỗi xuất hiện nhiều lần hoặc cần nhiều gợi ý nhất.
3. Nếu chưa có bằng chứng (chưa làm bài nào), làm lại Two Sum với dữ liệu mới.

Nếu list/dict/loop còn yếu, buổi kế tiếp dành để sửa trước khi thêm pattern mới.`,
        private: {
          key_points: ['Names a concrete weak point backed by a real attempt (hint used, wrong case, wrong complexity).', 'States an actionable rule (e.g., "check before insert", "write the loop condition first").', 'Chooses a retry variant that matches the weak pattern.'],
          common_mistakes: ['Generic statements like "I need to practise more".'],
          hints: ['Mở lịch sử: bài nào bạn dùng nhiều gợi ý nhất?', 'Quy tắc tốt là thứ bạn có thể kiểm tra được trong 10 giây khi code.', '"My weak point was ... because ... Next time I will ... I will retry ... because it uses the same pattern."'],
          solution: {
            answer_en:
              'Example: My weak point was Two Sum: I stored the current number before checking for its complement, so [3] with target 6 matched itself. Next time I will write the check-then-insert order as a comment before coding and test a case with equal values. I will retry the "two readings with a given gap" variant because it uses the same dictionary pattern.',
            explanation_vi: 'Bằng chứng cụ thể + quy tắc hành động + lựa chọn bài phù hợp.',
          },
        },
      },
      {
        id: 'd07-code',
        slot: 'code',
        phase: 'algorithms',
        kind: 'code',
        minutes: 20,
        from: 'exercise',
        title_vi: 'Một bài coding độc lập',
        rubric: 'algorithms',
        counts: true,
        variant_rule_vi:
          'Chọn một biến thể của bài yếu nhất trong Days 1–6. Nếu chưa có nhật ký đánh giá, dùng đề Two Sum mặc định. Chỉ làm một bài.',
        variants: ['default', ...CORE_POOL_1_6],
        private: {
          answer_bearing_checks: [],
          key_points: [
            'Same contract as Day 3 Two Sum with new data: one pass with value → index dict, check before insert.',
            'Handles negatives ([-3, 8, 4, 6], target 1 → [0, 2]) and equal values; returns indices.',
            'Explains the simple O(n^2) approach and the O(n) time / O(n) space approach.',
          ],
          common_mistakes: ['Same as Day 3: inserting before checking, returning values.'],
          hints: [
            'Bạn đã từng làm bài này. Trước khi code, hãy nói điều kiện của một cặp hợp lệ.',
            'Thông tin nào về các số đã đi qua giúp bạn trả lời ngay "số còn thiếu đã xuất hiện chưa, ở đâu"?',
            'Duyệt (i, x) → needed = target - x → có trong dict thì trả [dict[needed], i] → không thì lưu x → i.',
          ],
          solution: {
            code: 'def two_sum(nums: list[int], target: int) -> list[int]:\n    index_by_value: dict[int, int] = {}\n    for i, value in enumerate(nums):\n        needed = target - value\n        if needed in index_by_value:\n            return [index_by_value[needed], i]\n        index_by_value[value] = i\n    raise ValueError("no valid pair")',
            explanation_vi: 'Như Day 3. Lần này tự kiểm tra với số âm và cặp dùng phần tử cuối.',
          },
          reference_tests:
            'assert sorted(two_sum([1, 8, 5, 6], 9)) == [0, 1]\nassert sorted(two_sum([-3, 8, 4, 6], 1)) == [0, 2]\nassert sorted(two_sum([2, 2], 4)) == [0, 1]\nassert sorted(two_sum([1, 4, 9, 3], 12)) == [2, 3]',
        },
      },
      {
        id: 'd07-ai',
        slot: 'ai',
        phase: 'ai',
        kind: 'text',
        minutes: 15,
        from: 'ai',
        title_vi: 'Ôn AI tuần 1',
        rubric: 'ai',
        counts: true,
        lesson_vi: `**Ôn lại ba ý hay nhầm của tuần 1**

1. **Leakage**: dữ liệu chưa có lúc dự đoán thật lọt vào huấn luyện/đánh giá. Hỏi: "Tại thời điểm dự đoán, feature này đã tồn tại chưa?"
2. **Overfitting**: train tốt hơn validation nhiều. Trước khi đổi mô hình, kiểm tra dữ liệu và cách chia.
3. **Metric theo mục tiêu**: chọn precision/recall/MAE... theo chi phí lỗi, không theo thói quen.

*Chỉ khi còn thời gian:* **Decision tree** là chuỗi câu hỏi chia dữ liệu ("nhiệt độ > 30?" → "cuối tuần?" → dự đoán). Cây quá sâu dễ overfit vì mỗi lá chỉ còn vài ví dụ.`,
        private: {
          key_points: [
            'Offers several hypotheses: overfitting (model too complex, too little data), distribution shift between train and validation, leakage in training features, preprocessing or split bugs.',
            'Proposes how to check each (learning curves, compare distributions, inspect features available at prediction time, re-run split).',
            'Does not claim a single cause without evidence; first check: whether the split/pipeline is correct.',
          ],
          common_mistakes: ['Answering only "overfitting, add regularisation".'],
          hints: ['Có ít nhất hai loại nguyên nhân: do mô hình và do dữ liệu/pipeline.', 'Với mỗi giả thuyết, bằng chứng nào xác nhận hoặc bác bỏ nó?', 'Khung: kiểm tra pipeline/split trước → overfitting (learning curve) → shift (so sánh phân phối) → leakage (feature có sẵn lúc dự đoán?) → rồi mới đổi mô hình.'],
          solution: {
            answer_en:
              'A large gap suggests the model does not generalise, but I would not assume one cause. First I would check the pipeline: that training and validation were split correctly and preprocessed the same way. Then I would look for overfitting, for example with a learning curve or a simpler model. I would compare the feature distributions of the two sets to detect a shift, such as validation coming from a later period. I would also check for leakage: a feature that is only available in the training data or contains future information would make training look unrealistically good.',
            explanation_vi: 'Nhiều giả thuyết + cách kiểm tra từng cái.',
          },
        },
      },
      {
        id: 'd07-se',
        slot: 'se',
        phase: 'se',
        kind: 'text',
        minutes: 10,
        from: 'se',
        title_vi: 'Clean code và type hints',
        rubric: 'se',
        counts: true,
        sources_extra: ['git'],
        lesson_vi: `**Code dễ đọc, dễ test**

Trước:
\`\`\`python
def f(d, x):
    for k in d:
        if d[k] > x:
            print(k)
\`\`\`

Sau:
\`\`\`python
def products_above(prices: dict[str, float], limit: float) -> list[str]:
    """Return product names whose price is above limit."""
    return [name for name, price in prices.items() if price > limit]
\`\`\`

- Tên nói lên mục đích; type hints ghi rõ hợp đồng.
- Hàm nhỏ, một trách nhiệm; **trả về** kết quả thay vì \`print\` → dễ viết test.
- Tránh side effect ẩn (sửa input, biến toàn cục).
- **Git** (bổ sung từ danh mục nguồn): mỗi thay đổi nhỏ là một commit có thông điệp rõ; xem \`git diff\` trước khi commit để reviewer dễ theo dõi.`,
        private: {
          key_points: ['Proposes a concrete change (rename variables, add type hints/docstring, return instead of print, split a function, remove a side effect).', 'Explains why it helps reading or testing (e.g., returning values allows assert-based tests).'],
          common_mistakes: ['Only naming principles ("SOLID", "clean code") without a concrete change.'],
          hints: ['Chọn một hàm cụ thể bạn đã viết trong tuần.', 'Thay đổi nào giúp viết assert dễ hơn?', '"In my ... function I would ... because ... This makes it easier to test since ..."'],
          solution: {
            answer_en:
              'In my bracket validator I would rename the list "s" to "waiting_openers" and add type hints, so a reader knows what the stack holds and what the function returns. I would also make sure it returns a boolean instead of printing, so another engineer can write simple assert-based tests for edge cases like an empty string or a closing bracket first.',
            explanation_vi: 'Thay đổi cụ thể + lý do liên quan tới đọc/test.',
          },
        },
      },
      {
        id: 'd07-en',
        slot: 'english',
        phase: 'english',
        kind: 'text',
        minutes: 5,
        from: 'english',
        title_vi: 'English và điều chỉnh tuần 2',
        rubric: 'english',
        counts: true,
        private: {
          key_points: ['Describes one specific mistake, how it was discovered (test, dry run, error message, hint) and the fix.'],
          common_mistakes: ['Vague: "I made some mistakes in coding."'],
          hints: ['Một lỗi thật, càng cụ thể càng tốt.', 'Bạn phát hiện nó bằng cách nào?', '"One mistake I made was ... I found it when ... I fixed it by ..."'],
          solution: {
            answer_en:
              'One mistake I made this week was in binary search: I set left = mid instead of mid + 1, so the loop never ended for a target larger than every element. I found it when I dry-ran a one-element list and saw that the range did not shrink. I fixed it by always excluding mid from the next range.',
            explanation_vi: 'Lỗi cụ thể → cách phát hiện → cách sửa.',
          },
        },
      },
    ],
  },

  {
    day: 8,
    steps: [
      {
        id: 'd08-review',
        slot: 'review',
        phase: 'algorithms',
        kind: 'text',
        minutes: 3,
        title_vi: 'Ôn nhanh nội dung Day 7, 5 và 1',
        prompt_en:
          'In one sentence, how do you check that brackets are closed in the correct nesting order? In one more sentence, what does n mean when you say a function is O(n)?',
        rubric: 'formative',
        review_of: [7, 5, 1],
        private: {
          key_points: ['Each closing bracket must match the most recent unclosed opening bracket (top of a stack); at the end none remain.', 'n is the size of the input, e.g. the number of elements in the list.'],
          common_mistakes: ['Saying n is "the number of operations".'],
          hints: ['Dấu đóng khớp với dấu mở nào?', 'n đo kích thước của cái gì?', 'Hai câu ngắn.'],
          solution: {
            answer_en:
              'Every closing bracket must match the most recent opening bracket that is still open, which I track with a stack, and the stack must be empty at the end. When I say O(n), n is the size of the input, such as the number of elements in the list.',
            explanation_vi: 'Nhắc lại hai ý cốt lõi.',
          },
        },
      },
      {
        id: 'd08-concept',
        slot: 'concept',
        phase: 'algorithms',
        kind: 'text',
        minutes: 7,
        title_vi: 'Cửa sổ có kích thước cố định',
        prompt_en:
          'For `temps = [2, 5, 1, 4, 6]` and windows of 3 consecutive days: (1) list each window and its sum. (2) When the window moves one step to the right, which value leaves and which value enters? (3) Is `[2, 1, 6]` a contiguous block of this list? Why or why not?',
        rubric: 'formative',
        lesson_vi: `**Đoạn liên tiếp (contiguous) khác dãy con (subsequence)**

Với \`[a, b, c, d]\`: \`[b, c]\` là đoạn liên tiếp; \`[a, c]\` là dãy con nhưng *không* liên tiếp.

**Hình ảnh cửa sổ**: một khung kính dài 3 ô trượt trên băng chuyền đồ vật. Mỗi lần dịch phải một ô, một đồ vật **rời** khung ở bên trái, một đồ vật **vào** khung ở bên phải; hai đồ vật ở giữa vẫn ở nguyên.

- Cách đơn giản: tính lại tổng từng cửa sổ — đúng, nhưng mỗi cửa sổ đọc lại k phần tử.
- Câu hỏi cần tự trả lời: phần nào của công việc đang bị lặp lại giữa hai cửa sổ liền nhau?
- Cẩn thận với giá trị khởi tạo khi dữ liệu có thể âm.`,
        private: {
          key_points: ['Windows: [2,5,1]=8, [5,1,4]=10, [1,4,6]=11.', 'First move: 2 leaves, 4 enters; second move: 5 leaves, 6 enters.', '[2,1,6] is not contiguous: it skips elements.'],
          common_mistakes: ['Listing only two windows.', 'Treating any subsequence as a window.'],
          hints: ['Có bao nhiêu cửa sổ dài 3 trong 5 phần tử?', 'So sánh hai cửa sổ liền nhau: phần tử nào khác nhau?', 'Trả lời 3 ý: danh sách cửa sổ + tổng; phần tử ra/vào; định nghĩa liên tiếp.'],
          solution: {
            answer_en:
              '(1) [2, 5, 1] sums to 8, [5, 1, 4] to 10 and [1, 4, 6] to 11. (2) On the first move 2 leaves and 4 enters; on the second, 5 leaves and 6 enters. (3) No. [2, 1, 6] skips 5 and 4, so its elements are not next to each other in the list.',
            explanation_vi: 'n - k + 1 cửa sổ; mỗi lần dịch: một ra, một vào.',
          },
        },
      },
      {
        id: 'd08-code',
        slot: 'code',
        phase: 'algorithms',
        kind: 'code',
        minutes: 20,
        from: 'exercise',
        title_vi: 'Bài coding trung bình đoạn liên tiếp',
        rubric: 'algorithms',
        counts: true,
        private: {
          answer_bearing_checks: [1],
          key_points: [
            'Computes the sum of the first k readings, then slides: add the entering reading, subtract the leaving one, tracking the best sum.',
            'Initialises the best value from the first window (not 0), so all-negative inputs work.',
            'Returns best_sum / k as a float; O(n) time, O(1) extra space; each element enters and leaves the window once.',
          ],
          common_mistakes: ['Initialising best to 0.', 'Off-by-one in the slide loop (missing the last window).', 'Recomputing sum(readings[i:i+k]) each time (O(n·k)) without discussing it.'],
          hints: [
            'Hai cửa sổ liền nhau dùng chung k − 1 phần tử. Bạn có cần cộng lại tất cả không?',
            'Giữ một biến tổng của cửa sổ hiện tại và một biến tổng tốt nhất. Giá trị tốt nhất ban đầu nên lấy từ đâu?',
            'Tổng k phần tử đầu → best = tổng đó → với i từ k đến cuối: tổng += readings[i] − readings[i − k], cập nhật best → trả best / k.',
          ],
          solution: {
            code: 'def best_block_average(readings: list[int], k: int) -> float:\n    window_sum = sum(readings[:k])\n    best_sum = window_sum\n    for i in range(k, len(readings)):\n        window_sum += readings[i] - readings[i - k]\n        best_sum = max(best_sum, window_sum)\n    return best_sum / k',
            explanation_vi: 'best_sum lấy từ cửa sổ đầu tiên nên đúng với dữ liệu toàn âm. Mỗi phần tử vào và ra cửa sổ đúng một lần: O(n) time, O(1) space.',
          },
          reference_tests:
            'assert abs(best_block_average([3, -2, 5, 1], 2) - 3.0) < 1e-9\nassert abs(best_block_average([-7, -3, -5], 2) - (-4.0)) < 1e-9\nassert abs(best_block_average([4, -1, 2], 1) - 4.0) < 1e-9\nassert abs(best_block_average([1, 2, 3], 3) - 2.0) < 1e-9\nassert abs(best_block_average([2, 2, 2, 2], 2) - 2.0) < 1e-9\nassert abs(best_block_average([-1, -2, -3, -4], 2) - (-1.5)) < 1e-9',
        },
      },
      {
        id: 'd08-ai',
        slot: 'ai',
        phase: 'ai',
        kind: 'text',
        minutes: 15,
        from: 'ai',
        title_vi: 'Neural network, forward pass và activation',
        rubric: 'ai',
        counts: true,
        lesson_vi: `**Một neuron**: nhân từng input với **weight**, cộng **bias**, rồi đưa qua **activation**.

\`\`\`text
z = w1·x1 + w2·x2 + b
a = activation(z)        # ví dụ ReLU: max(0, z)
\`\`\`

Ví dụ: x = (2, 1), w = (0.5, −1), b = 0.2 → z = 1 − 1 + 0.2 = 0.2 → ReLU(z) = 0.2.

- **Forward pass**: tính lần lượt từ input qua các tầng đến prediction.
- Nếu mọi activation đều tuyến tính, ghép nhiều tầng vẫn chỉ là **một** phép biến đổi tuyến tính — mạng sâu không mạnh hơn một tầng.
- Activation phi tuyến (ReLU, sigmoid, tanh) cho phép mạng biểu diễn quan hệ cong, ngưỡng, tương tác giữa các feature.`,
        private: {
          key_points: [
            'Without nonlinearity, a stack of linear layers collapses into a single linear transformation.',
            'Nonlinear activations let the network represent nonlinear relationships (curves, thresholds, interactions), e.g. XOR-like patterns.',
            'Names an example activation (ReLU, sigmoid).',
          ],
          common_mistakes: ['Saying activations are only for normalising outputs.', 'Saying they make training faster as the main reason.'],
          hints: ['Ghép hai hàm tuyến tính với nhau cho ra loại hàm gì?', 'Dữ liệu thật có quan hệ thẳng hay cong?', 'Khung: nhiều tầng tuyến tính = một tầng → activation phi tuyến phá vỡ điều đó → ví dụ quan hệ cần phi tuyến.'],
          solution: {
            answer_en:
              'If every layer only computed a weighted sum, stacking layers would still produce one linear function, so a deep network would be no more expressive than a single layer. A nonlinear activation such as ReLU, applied after each layer, lets the network combine simple pieces into curved decision boundaries and thresholds, so it can model nonlinear relationships like interactions between features.',
            explanation_vi: 'Phi tuyến = khả năng biểu diễn.',
          },
        },
      },
      {
        id: 'd08-se',
        slot: 'se',
        phase: 'se',
        kind: 'text',
        minutes: 10,
        from: 'se',
        title_vi: 'Unit test và edge cases',
        rubric: 'se',
        counts: true,
        lesson_vi: `**Arrange – Act – Assert với pytest**

\`\`\`python
def test_average_ignores_order():
    readings = [4, 1, 3]                 # Arrange
    result = average(readings)           # Act
    assert abs(result - 8 / 3) < 1e-9    # Assert
\`\`\`

- Mỗi test nhắm **một lỗi cụ thể** có thể xảy ra.
- Test biên: nhỏ nhất (k = 1), lớn nhất (k = n), giá trị âm, nhiều đáp án bằng nhau.
- So sánh số thực bằng sai số nhỏ (\`abs(a - b) < 1e-9\` hoặc \`pytest.approx\`).
- Chạy: \`pytest -q\`.`,
        private: {
          key_points: [
            'Lists several tests, each with the bug it targets: all-negative readings (wrong initial best = 0), k = len (only one window / loop bounds), k = 1 (window logic), example with the best block at the end (missed last window), ties.',
            'Uses tolerance for floats; mentions arrange/act/assert or pytest.',
          ],
          common_mistakes: ['Only the sample example.', 'Tests without stating the targeted bug.'],
          hints: ['Lỗi nào bạn có thể mắc khi khởi tạo? Khi dừng vòng lặp?', 'Mỗi test nên gắn với một lỗi cụ thể.', 'Liệt kê 4–5 test dạng "input → expected → bug it catches".'],
          solution: {
            answer_en:
              'First, all-negative readings like [-7, -3, -5] with k = 2, expecting -4.0, to catch initialising the best value to zero. Second, k equal to the length, to check the loop bounds when there is only one window. Third, k = 1, to check that each single element is considered. Fourth, a case where the best block is the last one, to catch an off-by-one that skips the final window. I would compare floats with a small tolerance.',
            explanation_vi: 'Test gắn với lỗi cụ thể.',
          },
        },
      },
      {
        id: 'd08-en',
        slot: 'english',
        phase: 'english',
        kind: 'text',
        minutes: 5,
        from: 'english',
        title_vi: 'English và checkpoint',
        rubric: 'english',
        counts: true,
        private: {
          key_points: ['One element leaves on the left and one enters on the right; the sum is updated by subtracting and adding; the middle stays.'],
          common_mistakes: ['Saying the whole window is recomputed.'],
          hints: ['Bên trái chuyện gì xảy ra? Bên phải?', 'Tổng thay đổi thế nào?', '"When the window moves by one position, ... leaves, ... enters, so the sum ..."'],
          solution: {
            answer_en:
              'When the window moves by one position, the oldest element on the left leaves and a new element on the right enters, while the elements in the middle stay. So I update the sum by subtracting the element that left and adding the one that entered, instead of adding up the whole window again.',
            explanation_vi: 'Mô tả cập nhật trạng thái.',
          },
        },
      },
    ],
  },

  {
    day: 9,
    steps: [
      {
        id: 'd09-review',
        slot: 'review',
        phase: 'algorithms',
        kind: 'text',
        minutes: 3,
        title_vi: 'Ôn nhanh nội dung Day 8, 6 và 2',
        prompt_en:
          'Why would starting the best window sum at 0 be wrong for all-negative readings? Then give the worst-case number of comparisons for binary search on 1,000 items, approximately.',
        rubric: 'formative',
        review_of: [8, 6, 2],
        private: {
          key_points: ['0 is larger than every possible negative sum, so the function would return 0 even though no window has sum 0.', 'About 10 comparisons (2^10 = 1024).'],
          common_mistakes: ['Saying 500 comparisons.'],
          hints: ['So sánh 0 với tổng âm lớn nhất.', '2 mũ mấy thì vượt 1000?', 'Hai câu.'],
          solution: {
            answer_en:
              'If every reading is negative, every window sum is negative, so a starting value of 0 would never be replaced and the function would return an average that no window has. Binary search on 1,000 items needs about 10 comparisons in the worst case, because 2 to the power of 10 is 1,024.',
            explanation_vi: 'Khởi tạo từ dữ liệu thật; log₂1000 ≈ 10.',
          },
        },
      },
      {
        id: 'd09-concept',
        slot: 'concept',
        phase: 'algorithms',
        kind: 'text',
        minutes: 7,
        title_vi: 'Node, next và tham chiếu',
        prompt_en:
          'Given nodes `a -> b -> c -> None`, you run `a.next = c`. (1) What does the list starting at `a` look like now? (2) What happened to `b`? (3) Describe a situation where this kind of change would cause a bug.',
        rubric: 'formative',
        lesson_vi: `**Linked list: mỗi node biết node kế tiếp**

\`\`\`python
class Node:
    def __init__(self, value, next=None):
        self.value = value
        self.next = next

head = Node(5, Node(8, Node(1)))   # 5 -> 8 -> 1 -> None
node = head
while node is not None:            # duyệt
    print(node.value)
    node = node.next
\`\`\`

- \`head\` là node đầu; danh sách rỗng là \`None\`.
- Gán \`x.next = ...\` **đổi mũi tên**, không tạo node mới.
- Nếu đổi mũi tên mà không còn biến nào trỏ tới phần phía sau, phần đó **mất liên lạc**.
- Dry run bằng hình: vẽ hộp cho mỗi node, mũi tên cho mỗi \`next\`, và nhãn cho mỗi biến.`,
        private: {
          key_points: ['a -> c -> None.', 'b is skipped; it still exists if another variable refers to it, but it is no longer reachable from a.', 'Bug: if b was the only reference to the rest of the list, those nodes are lost; or reassigning next before saving it during traversal.'],
          common_mistakes: ['Saying b is deleted immediately.', 'Saying c is copied.'],
          hints: ['Vẽ ba hộp và mũi tên, rồi đổi đúng một mũi tên.', 'Còn đường nào từ a đi tới b không?', 'Lỗi xảy ra khi bạn đổi mũi tên mà không giữ tham chiếu tới phần chưa xử lý.'],
          solution: {
            answer_en:
              '(1) a -> c -> None. (2) b is skipped: it still exists if some variable still refers to it, but it can no longer be reached from a. (3) If b were the only way to reach the rest of a longer list and no other variable referred to it, changing a.next would lose all those nodes. This happens when you overwrite next before saving the node it pointed to.',
            explanation_vi: 'Đổi mũi tên có thể làm mất phần còn lại.',
          },
        },
      },
      {
        id: 'd09-code',
        slot: 'code',
        phase: 'algorithms',
        kind: 'code',
        minutes: 20,
        from: 'exercise',
        title_vi: 'Bài coding đảo linked list',
        rubric: 'algorithms',
        counts: true,
        starter_prefix:
          'class Node:\n    def __init__(self, value: int, next: "Node | None" = None):\n        self.value = value\n        self.next = next\n\n',
        variant_rule_vi: 'Nếu nền tảng list/dict/loop chưa ổn (xem nhật ký Day 7), thay bằng một lần làm lại bài core. Chỉ làm một bài.',
        variants: ['default', 'cv-first-repeat', 'cv-pair-difference', 'cv-backspace', 'cv-insert-position'],
        private: {
          answer_bearing_checks: [0, 1],
          key_points: [
            'Iterative: keep previous (initially None) and current; save current.next before changing it; point current.next to previous; advance both.',
            'Returns previous (the new head) after the loop; handles None and one node.',
            'O(n) time, O(1) extra space; reuses existing nodes.',
          ],
          common_mistakes: ['Overwriting current.next before saving it (losing the rest).', 'Returning the old head.', 'Leaving the old head pointing to the second node (creates a cycle).'],
          hints: [
            'Khi đổi mũi tên của node hiện tại, bạn còn đi tiếp tới node sau bằng cách nào?',
            'Cần ba tham chiếu: node trước (đã đảo), node hiện tại, và node kế tiếp (lưu tạm).',
            'previous = None, current = head → khi current không None: lưu next_node = current.next; current.next = previous; previous = current; current = next_node → trả previous.',
          ],
          solution: {
            code: 'def reverse_chain(head: Node | None) -> Node | None:\n    previous = None\n    current = head\n    while current is not None:\n        next_node = current.next\n        current.next = previous\n        previous = current\n        current = next_node\n    return previous',
            explanation_vi: 'Lưu next_node trước khi đổi mũi tên để không mất phần chưa duyệt. Node đầu cũ trỏ về None nên không có cycle. O(n) time, O(1) space.',
          },
          reference_tests:
            'class Node:\n    def __init__(self, value, next=None):\n        self.value = value\n        self.next = next\ndef build(vals):\n    head = None\n    for v in reversed(vals):\n        head = Node(v, head)\n    return head\ndef to_list(h):\n    out = []\n    seen = 0\n    while h is not None:\n        out.append(h.value)\n        h = h.next\n        seen += 1\n        assert seen < 100\n    return out\nassert to_list(reverse_chain(build([5, 8, 1]))) == [1, 8, 5]\nassert reverse_chain(None) is None\nassert to_list(reverse_chain(build([7]))) == [7]\nassert to_list(reverse_chain(build([1, 2]))) == [2, 1]\nassert to_list(reverse_chain(build([3, 3, 4]))) == [4, 3, 3]',
        },
      },
      {
        id: 'd09-ai',
        slot: 'ai',
        phase: 'ai',
        kind: 'text',
        minutes: 15,
        from: 'ai',
        title_vi: 'Backpropagation ở mức ý tưởng, batch và epoch',
        rubric: 'ai',
        counts: true,
        lesson_vi: `**Một bước huấn luyện gồm 4 việc**

1. **Forward**: tạo prediction từ input.
2. **Loss**: đo prediction sai bao nhiêu so với nhãn.
3. **Backward (backpropagation)**: tính gradient của loss theo từng tham số, đi ngược từ output về input bằng quy tắc dây chuyền.
4. **Update**: optimizer dùng gradient để chỉnh tham số.

**Batch và epoch bằng con số**: 10.000 ví dụ, batch size 100.
- Mỗi **batch** (100 ví dụ) → một lần cập nhật tham số.
- Một **epoch** = đi qua toàn bộ 10.000 ví dụ = 100 batch = 100 lần cập nhật.
- 5 epoch = 500 lần cập nhật.

Batch không liên quan tới số layer của mạng.`,
        private: {
          key_points: ['A batch is the subset of examples used for one gradient computation and parameter update.', 'An epoch is one full pass over the training dataset, i.e. (dataset size / batch size) updates.', 'Concrete numeric example.'],
          common_mistakes: ['Confusing batch with layer.', 'Saying an epoch is one update.'],
          hints: ['Batch trả lời câu hỏi: dùng bao nhiêu ví dụ cho *một* lần cập nhật?', 'Epoch trả lời: đã đi qua toàn bộ dữ liệu mấy lần?', 'Cho một ví dụ số: N ví dụ, batch size B → bao nhiêu cập nhật mỗi epoch?'],
          solution: {
            answer_en:
              'A batch is a small group of training examples used to compute one gradient and make one parameter update. An epoch is one full pass over the whole training set. For example, with 10,000 examples and a batch size of 100, one epoch contains 100 batches, so the model is updated 100 times per epoch.',
            explanation_vi: 'Ví dụ số cụ thể.',
          },
        },
      },
      {
        id: 'd09-se',
        slot: 'se',
        phase: 'se',
        kind: 'text',
        minutes: 10,
        from: 'se',
        title_vi: 'Inheritance và composition',
        rubric: 'se',
        counts: true,
        lesson_vi: `**"Là một" (is-a) hay "có một / dùng một" (has-a)?**

\`\`\`python
class Engine:
    def start(self) -> str:
        return "engine on"

class Car:                       # composition: Car HAS an Engine
    def __init__(self, engine: Engine):
        self.engine = engine
    def drive(self) -> str:
        return self.engine.start() + ", driving"
\`\`\`

- **Inheritance** hợp khi lớp con thật sự là một loại của lớp cha và dùng được ở mọi chỗ lớp cha được dùng.
- **Composition** hợp khi đối tượng *chứa* hoặc *sử dụng* một thành phần; dễ thay thế (ví dụ \`ElectricEngine\`) và dễ test bằng đối tượng giả.
- Mỗi object nên có một trách nhiệm rõ.`,
        private: {
          key_points: ['Composition when the relationship is has-a/uses-a rather than is-a.', 'Benefits: swap components at runtime, easier testing with fakes, avoids deep fragile hierarchies and inheriting unwanted behaviour.', 'Concrete example.'],
          common_mistakes: ['Saying inheritance is always bad.', 'No example.'],
          hints: ['Câu hỏi kiểm tra: "X là một loại Y" hay "X có/dùng một Y"?', 'Nghĩ tới việc thay thế một thành phần hoặc viết test với thành phần giả.', 'Khung: tiêu chí has-a → lợi ích cụ thể → ví dụ.'],
          solution: {
            answer_en:
              'Composition is better when the relationship is "has a" or "uses a" rather than "is a". For example, a ReportService uses a storage backend; it is not a kind of storage. If it holds a storage object, I can swap a database for a file store, or pass a fake in tests, without changing the class hierarchy. Inheritance would tie it to one parent and its behaviour, and deep hierarchies become fragile when the parent changes.',
            explanation_vi: 'Has-a vs is-a; dễ thay thế, dễ test.',
          },
        },
      },
      {
        id: 'd09-en',
        slot: 'english',
        phase: 'english',
        kind: 'text',
        minutes: 5,
        from: 'english',
        title_vi: 'English và checkpoint',
        rubric: 'english',
        counts: true,
        private: {
          key_points: ['Describes a pointer change in terms of nodes and arrows ("the second node now points back to the first node") rather than just variable names.'],
          common_mistakes: ['"current.next = previous" read aloud without meaning.'],
          hints: ['Dùng giá trị node (5, 8, 1) thay cho tên biến.', 'Mũi tên nào đổi, từ đâu sang đâu?', '"Before the change, the node with value 8 points to ... After the change, it points to ..."'],
          solution: {
            answer_en:
              'Before the change, the node holding 8 points forward to the node holding 1. I first remember that the node holding 1 is next, then I make the node holding 8 point back to the node holding 5. Its arrow now goes backwards, and because I saved the next node, I can still continue to 1.',
            explanation_vi: 'Giải thích bằng node và mũi tên.',
          },
        },
      },
    ],
  },
];
