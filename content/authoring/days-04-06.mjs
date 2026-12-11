// Original teaching content for Days 4–6.

export default [
  {
    day: 4,
    steps: [
      {
        id: 'd04-review',
        slot: 'review',
        phase: 'algorithms',
        kind: 'text',
        minutes: 3,
        title_vi: 'Ôn nhanh nội dung Day 3 và Day 1',
        prompt_en:
          'Explain how your Two Sum solution avoids using the same index twice. Then state the time and auxiliary space of count_frequencies from Day 1, with one short reason each.',
        rubric: 'formative',
        review_of: [3, 1],
        private: {
          key_points: [
            'Checks for the complement before storing the current element (or uses j > i in the brute force), so an element cannot pair with itself.',
            'count_frequencies: O(n) time (one pass), O(k) auxiliary space for k distinct values.',
          ],
          common_mistakes: ['Not knowing why the order of check and insert matters.'],
          hints: ['Với [3] và target 6, điều gì ngăn 3 ghép với chính nó?', 'Thứ tự "kiểm tra" và "lưu" trong vòng lặp quyết định điều đó.', 'Hai câu: cơ chế tránh trùng index; Big O của hàm đếm kèm lý do.'],
          solution: {
            answer_en:
              'I look for the complement in the dictionary before I store the current value, so the dictionary only contains earlier indices and an element cannot be paired with itself. count_frequencies takes O(n) time because it visits each element once, and O(k) auxiliary space because the dictionary has one entry per distinct value.',
            explanation_vi: 'Kiểm tra trước, lưu sau.',
          },
        },
      },
      {
        id: 'd04-concept',
        slot: 'concept',
        phase: 'algorithms',
        kind: 'text',
        minutes: 7,
        title_vi: 'Two pointers bằng sơ đồ vị trí',
        prompt_en:
          'For the list `[1, 3, 5, 7, 9]`, start with `left = 0` and `right = 4`. Both pointers move one step inward after each comparison while `left < right`. (1) Which (left, right) pairs are compared? (2) Which index is never compared, and why is that acceptable when checking whether a sequence is symmetric?',
        rubric: 'formative',
        lesson_vi: `**Hai con trỏ từ hai đầu**

\`\`\`text
index:  0   1   2   3   4
value:  r   a   d   a   r
        L               R    so sánh r–r
            L       R        so sánh a–a
                L=R          dừng: còn một ký tự ở giữa
\`\`\`

- **Invariant** (điều luôn đúng): mọi cặp *bên ngoài* L và R đã được kiểm tra và khớp.
- Điều kiện dừng thường là \`left < right\`. Khi hai con trỏ gặp nhau, phần còn lại có tối đa một phần tử.
- Luôn kiểm tra index hợp lệ trước khi đọc \`s[left]\`.
- Chuẩn hóa ký tự: \`"A".lower() == "a"\`, \`"7".isalnum()\` là True, \`"!".isalnum()\` là False.
- Tạo chuỗi đã làm sạch trước cũng được nếu giúp viết đúng; chi phí là thêm bộ nhớ O(n).`,
        private: {
          key_points: [
            'Pairs compared: (0, 4) and (1, 3).',
            'Index 2 (the middle) is never compared; a single middle element equals itself, so it cannot break symmetry.',
          ],
          common_mistakes: ['Including (2, 2).', 'Saying the loop stops at left <= right without explaining.'],
          hints: ['Viết bảng: mỗi vòng left và right bằng bao nhiêu, rồi kiểm tra điều kiện left < right.', 'Khi left = right = 2, điều kiện còn đúng không?', 'Trả lời: danh sách cặp; index bị bỏ qua; vì sao phần tử ở giữa không ảnh hưởng tính đối xứng.'],
          solution: {
            answer_en:
              '(1) The pairs (0, 4) and (1, 3). (2) Index 2 is never compared because when left and right both reach 2, the condition left < right is false. That is fine: a single middle element is equal to itself, so it cannot make the sequence non-symmetric.',
            explanation_vi: 'Phần tử giữa không cần so sánh.',
          },
        },
      },
      {
        id: 'd04-code',
        slot: 'code',
        phase: 'algorithms',
        kind: 'code',
        minutes: 20,
        from: 'exercise',
        title_vi: 'Bài coding đối xứng',
        rubric: 'algorithms',
        counts: true,
        private: {
          answer_bearing_checks: [],
          key_points: [
            'Ignores non-alphanumeric characters and compares letters case-insensitively.',
            'Either builds a cleaned lowercase string and compares from both ends, or moves two pointers over the original string skipping non-alphanumeric characters.',
            'Returns True for empty or punctuation-only input; never reads outside valid indices.',
            'Time O(n); auxiliary space O(n) if a cleaned copy is built, O(1) with two pointers on the original string.',
          ],
          common_mistakes: [
            'Forgetting to lowercase.',
            'Skipping loops that can run past the other pointer (left exceeds right) and index out of range.',
            'Comparing the original string with its reverse without cleaning.',
          ],
          hints: [
            'Những ký tự nào thực sự tham gia so sánh, và "A" với "a" có được coi là giống nhau không?',
            'Có thể làm sạch thành một chuỗi mới trước, hoặc dùng hai index left/right và bỏ qua ký tự không phải chữ/số.',
            'Phiên bản dễ viết đúng: tạo chuỗi chỉ gồm ký tự isalnum đã lower → left = 0, right = len - 1 → trong khi left < right: khác nhau thì return False; tiến vào trong → return True.',
          ],
          solution: {
            code: 'def is_palindrome(message: str) -> bool:\n    left, right = 0, len(message) - 1\n    while left < right:\n        if not message[left].isalnum():\n            left += 1\n        elif not message[right].isalnum():\n            right -= 1\n        else:\n            if message[left].lower() != message[right].lower():\n                return False\n            left += 1\n            right -= 1\n    return True',
            explanation_vi:
              'Mỗi vòng chỉ di chuyển một con trỏ khi gặp ký tự bị bỏ qua, nên điều kiện left < right luôn được kiểm tra lại trước khi đọc — không truy cập ngoài biên. Mọi cặp ngoài [left, right] đã khớp (invariant). Time O(n), space O(1). Phiên bản tạo chuỗi sạch trước cũng đúng, tốn thêm O(n) bộ nhớ.',
          },
          reference_tests:
            "assert is_palindrome('Never odd or even') is True\nassert is_palindrome('solar') is False\nassert is_palindrome('') is True\nassert is_palindrome('!?,') is True\nassert is_palindrome('a.') is True\nassert is_palindrome('ab') is False\nassert is_palindrome('No lemon, no melon') is True\nassert is_palindrome('0P') is False\nassert is_palindrome('abba') is True",
        },
      },
      {
        id: 'd04-ai',
        slot: 'ai',
        phase: 'ai',
        kind: 'text',
        minutes: 15,
        from: 'ai',
        title_vi: 'Baseline, overfitting và regularization',
        rubric: 'ai',
        counts: true,
        lesson_vi: `**Baseline là mốc so sánh bắt buộc**

Ví dụ dự báo số khách mỗi ngày của quán cà phê:
- Baseline 1: "ngày mai = hôm nay".
- Baseline 2: trung bình cùng thứ trong 4 tuần trước.

Nếu một mô hình phức tạp không thắng baseline trên **validation**, chưa có lý do dùng nó.

**Đọc chênh lệch train/validation**
- Train rất tốt, validation kém → nghi overfitting (mô hình nhớ nhiễu) hoặc phân phối train/validation khác nhau.
- Cả hai đều kém → underfitting hoặc feature thiếu thông tin.

**Regularization** (ý tưởng): phạt độ phức tạp — ví dụ giới hạn độ sâu cây, phạt trọng số lớn (L2) — để mô hình ưu tiên quy luật đơn giản hơn.`,
        private: {
          key_points: [
            'Compares training vs validation performance to check for overfitting; considers regularisation or a simpler model.',
            'Checks the data: split correctness, distribution shift between train and validation, leakage, label/feature bugs, preprocessing differences.',
            'Checks the evaluation itself: same metric, same validation data, enough data; does not assume complexity implies quality.',
          ],
          common_mistakes: ['Immediately tuning more hyperparameters without diagnosis.', 'Assuming the baseline must be wrong.'],
          hints: ['Bắt đầu bằng con số train của mô hình phức tạp: tốt hay kém?', 'Nếu train tốt mà validation kém → giả thuyết A; nếu cả hai kém → giả thuyết B. Còn dữ liệu và cách đánh giá thì sao?', 'Khung: so sánh train/validation → kiểm tra dữ liệu (split, shift, leakage, lỗi pipeline) → kiểm tra cách đánh giá → hành động (regularize, đơn giản hóa, thêm dữ liệu).'],
          solution: {
            answer_en:
              'First I would compare the complex model\'s training and validation scores. If training is much better, it is probably overfitting, so I would try regularisation, a simpler configuration or more data. If both are poor, the model may be underfitting or the features may be wrong. I would also check the data pipeline: whether training and validation are split correctly, whether their distributions differ, and whether preprocessing is applied the same way to both. Finally I would confirm that both models are evaluated with the same metric on the same validation data. A simple baseline winning is a useful signal, not something to ignore.',
            explanation_vi: 'Giả thuyết + bước kiểm tra; không chọn mô hình theo độ phức tạp.',
          },
        },
      },
      {
        id: 'd04-se',
        slot: 'se',
        phase: 'se',
        kind: 'text',
        minutes: 10,
        from: 'se',
        title_vi: 'Copy và comprehension',
        rubric: 'se',
        counts: true,
        lesson_vi: `**Tên biến là nhãn dán lên đối tượng**

\`\`\`python
a = [1, 2]
b = a          # b và a cùng một list
c = a.copy()   # list mới (shallow copy)
b.append(3)
print(a, c)    # [1, 2, 3] [1, 2]
\`\`\`

- **Shallow copy** chỉ sao chép lớp ngoài: \`grid2 = grid.copy()\` với \`grid = [[0], [0]]\` vẫn dùng chung các list con.
- \`copy.deepcopy\` sao chép cả các tầng bên trong.
- **List comprehension**: \`[x * 2 for x in values if x > 0]\` tạo list mới, không sửa \`values\`.
- Kiểm chứng nhanh bằng \`is\`: \`b is a\` → True nghĩa là cùng đối tượng.`,
        private: {
          key_points: [
            'No: assignment binds a second name to the same list object; changes through one name are visible through the other.',
            'Verifies with a tiny example or the is operator.',
            'Independent copy: list.copy(), list(...), slicing [:], or copy.deepcopy for nested lists (shallow vs deep).',
          ],
          common_mistakes: ['Believing b = a copies.', 'Not mentioning nested structures stay shared in a shallow copy.'],
          hints: ['Sau b = a, có bao nhiêu list tồn tại trong bộ nhớ?', 'Thử b.append(...) rồi in a. Toán tử is cho biết điều gì?', 'Khung: câu trả lời có/không → giải thích tên và đối tượng → ví dụ kiểm chứng → cách tạo bản sao (shallow/deep).'],
          solution: {
            answer_en:
              'No. Assignment only gives the same list a second name, so both variables refer to one object. If I run b = a and then b.append(3), printing a also shows 3, and a is b returns True. To get an independent copy I would use a.copy() or a[:]. For nested lists that is only a shallow copy, so the inner lists are still shared; copy.deepcopy copies them too.',
            explanation_vi: 'Phân biệt tên biến và đối tượng; shallow vs deep copy.',
          },
        },
      },
      {
        id: 'd04-en',
        slot: 'english',
        phase: 'english',
        kind: 'text',
        minutes: 5,
        from: 'english',
        title_vi: 'English và checkpoint',
        rubric: 'english',
        counts: true,
        private: {
          key_points: ['Uses a concrete four-character input such as "abBA" or "a,b!".', 'Narrates pointer positions and comparisons step by step and states the result.'],
          common_mistakes: ['Using an input that is not four characters.', 'Describing code without positions.'],
          hints: ['Chọn một input 4 ký tự có cả chữ hoa và chữ thường.', 'Nói vị trí left/right ở từng bước và ký tự được so sánh.', '"Take ... First, left is at 0 and right is at 3; ... Then ... Finally ... so it returns ..."'],
          solution: {
            answer_en:
              'Take "abBA". First, left is at index 0 and right is at index 3; "a" and "A" match after lowercasing, so both pointers move inward. Next, left is 1 and right is 2; "b" and "B" also match. Now left is no longer smaller than right, so the loop stops and the function returns True.',
            explanation_vi: 'Dry run bằng lời với vị trí cụ thể.',
          },
        },
      },
    ],
  },

  {
    day: 5,
    steps: [
      {
        id: 'd05-review',
        slot: 'review',
        phase: 'algorithms',
        kind: 'text',
        minutes: 3,
        title_vi: 'Ôn nhanh nội dung Day 4 và Day 2',
        prompt_en:
          'Describe the loop condition in your palindrome solution and one off-by-one error it prevents. Then explain in one sentence why a set is enough for has_duplicate.',
        rubric: 'formative',
        review_of: [4, 2],
        private: {
          key_points: [
            'while left < right: stops when pointers meet or cross; prevents comparing the middle with itself or reading past each other / out of range.',
            'has_duplicate only needs to know whether an ID was seen, not how many times.',
          ],
          common_mistakes: ['Using right = len(s) as the starting index.'],
          hints: ['Right bắt đầu ở len(s) hay len(s) - 1?', 'Điều gì xảy ra nếu điều kiện là left <= right hoặc không kiểm tra lại sau khi bỏ qua ký tự?', 'Hai câu: điều kiện vòng lặp + lỗi tránh được; lý do set đủ dùng.'],
          solution: {
            answer_en:
              'My loop runs while left < right, and right starts at len(message) - 1, so I never read an index past the end and the pointers stop as soon as they meet. A set is enough for has_duplicate because I only need to know whether an ID has been seen before, not how many times.',
            explanation_vi: 'Điều kiện dừng và biên khởi tạo.',
          },
        },
      },
      {
        id: 'd05-concept',
        slot: 'concept',
        phase: 'algorithms',
        kind: 'text',
        minutes: 7,
        title_vi: 'LIFO, FIFO, list và deque',
        prompt_en:
          'You push "A", "B", "C" onto a stack, pop once, then push "D". (1) What is popped next? (2) If the same operations used a queue (enqueue instead of push, dequeue instead of pop), what is dequeued next? (3) Why is `list.pop(0)` a poor choice for a large queue in Python?',
        rubric: 'formative',
        lesson_vi: `**Stack (LIFO) — như nút Undo**

\`\`\`python
history = []
history.append("type a")     # push
history.append("type b")
history.pop()                # "type b" — việc làm sau cùng được hoàn tác trước
\`\`\`

**Queue (FIFO) — như hàng chờ in tài liệu**

\`\`\`python
from collections import deque
jobs = deque(["report", "invoice"])
jobs.append("photo")         # vào cuối hàng
jobs.popleft()               # "report" — ai đến trước được phục vụ trước
\`\`\`

- \`list.pop()\` ở cuối là O(1); \`list.pop(0)\` phải dời mọi phần tử còn lại → O(n).
- Trước khi \`pop\`, hãy chắc chắn cấu trúc không rỗng (pop list rỗng gây IndexError).
- Câu hỏi thiết kế: *thứ gì đang chờ được xử lý, và cái nào phải xử lý trước?*`,
        private: {
          key_points: ['Stack: pop removes C; push D; next pop returns D.', 'Queue: dequeue removes A; enqueue D; next dequeue returns B.', 'list.pop(0) shifts all remaining elements: O(n); collections.deque.popleft is O(1).'],
          common_mistakes: ['Answering C for the stack.', 'Answering D for the queue.'],
          hints: ['Vẽ cấu trúc sau mỗi thao tác.', 'Stack lấy phần tử *mới nhất*; queue lấy phần tử *cũ nhất*.', 'Trả lời 3 ý, ý 3 nói về việc dời phần tử và deque.'],
          solution: {
            answer_en:
              '(1) The stack holds A, B, C; the first pop removes C; after pushing D the next pop returns D. (2) The queue holds A, B, C; the first dequeue removes A; after enqueueing D the next dequeue returns B. (3) list.pop(0) has to shift every remaining element one position left, which is O(n); collections.deque supports popleft in O(1).',
            explanation_vi: 'LIFO vs FIFO; deque cho queue.',
          },
        },
      },
      {
        id: 'd05-code',
        slot: 'code',
        phase: 'algorithms',
        kind: 'code',
        minutes: 20,
        from: 'exercise',
        title_vi: 'Bài coding dấu ngoặc',
        rubric: 'algorithms',
        counts: true,
        private: {
          answer_bearing_checks: [0, 2],
          key_points: [
            'Uses a stack of opening brackets that are still waiting to be closed.',
            'On a closing bracket: if the stack is empty or its top is not the matching opener, return False; otherwise pop.',
            'After the loop, return True only if the stack is empty (no unclosed openers).',
            'Time O(n), auxiliary space O(n) in the worst case (all openers).',
          ],
          common_mistakes: [
            'Counting brackets of each type (fails on "([)]").',
            'Popping from an empty stack.',
            'Returning True without checking leftover openers.',
          ],
          hints: [
            'Khi gặp một dấu đóng, nó phải khớp với dấu mở nào — dấu mở đầu tiên hay dấu mở *gần nhất chưa được đóng*?',
            'Một stack lưu các dấu mở đang chờ đóng; một dict ánh xạ dấu đóng → dấu mở tương ứng giúp so khớp.',
            'Các bước: duyệt ký tự → dấu mở thì push → dấu đóng thì kiểm tra stack rỗng/không khớp → pop → cuối cùng kiểm tra stack.',
          ],
          solution: {
            code: 'def valid_brackets(commands: str) -> bool:\n    opener_for = {")": "(", "]": "[", "}": "{"}\n    waiting: list[str] = []\n    for ch in commands:\n        if ch in opener_for:\n            if not waiting or waiting[-1] != opener_for[ch]:\n                return False\n            waiting.pop()\n        else:\n            waiting.append(ch)\n    return not waiting',
            explanation_vi:
              'Stack waiting giữ các dấu mở chưa được đóng, dấu mới nhất ở đỉnh. Dấu đóng phải khớp với đỉnh — đó là lý do "([)]" sai dù số lượng mỗi loại bằng nhau. Kết thúc phải còn stack rỗng. Time O(n), space O(n).',
          },
          reference_tests:
            "assert valid_brackets('{[()]}') is True\nassert valid_brackets('([)]') is False\nassert valid_brackets('') is True\nassert valid_brackets(')(') is False\nassert valid_brackets('((') is False\nassert valid_brackets('()[]{}') is True\nassert valid_brackets(']') is False",
        },
      },
      {
        id: 'd05-ai',
        slot: 'ai',
        phase: 'ai',
        kind: 'text',
        minutes: 15,
        from: 'ai',
        title_vi: 'Linear, logistic regression và ý nghĩa đầu ra',
        rubric: 'ai',
        counts: true,
        lesson_vi: `**Cùng tên "regression", khác mục tiêu**

- **Linear regression**: dự đoán một số liên tục. Ví dụ: giá thuê căn hộ = w₁·diện tích + w₂·số phòng + b.
- **Logistic regression**: tính tổng có trọng số giống vậy, rồi đưa qua hàm **sigmoid** để ra một số từ 0 đến 1, hiểu là *xác suất* thuộc lớp dương. Ví dụ: xác suất email là spam = 0.83.
- Muốn ra lớp: so với **ngưỡng** (thường 0.5, có thể chỉnh theo chi phí lỗi).
- Tên "regression" vì mô hình vẫn hồi quy một đại lượng liên tục — log-odds — trước khi chuyển thành quyết định.

**Regularization**: thêm phạt cho trọng số lớn để mô hình bớt phụ thuộc vào nhiễu; mức phạt là hyperparameter chọn bằng validation.`,
        private: {
          key_points: [
            'Logistic regression outputs a probability between 0 and 1 via the sigmoid of a linear score.',
            'A class is chosen by comparing the probability to a threshold (often 0.5, adjustable to error costs).',
            'The name comes from regressing a continuous quantity (the log-odds) linearly.',
          ],
          common_mistakes: ['Saying it predicts a class directly with no probability.', 'Confusing it with linear regression output.'],
          hints: ['Đầu ra trực tiếp của mô hình nằm trong khoảng nào?', 'Từ một con số đến một lớp cần thêm bước gì?', 'Khung: điểm tuyến tính → sigmoid → xác suất → ngưỡng → lớp; giải thích tên gọi.'],
          solution: {
            answer_en:
              'Logistic regression computes a weighted sum of the features, like linear regression, but passes it through a sigmoid function, so the output is a probability between zero and one. To classify, we compare that probability with a threshold, usually 0.5, though it can be tuned to the cost of errors. It is called regression because it still fits a linear model to a continuous quantity, the log-odds of the positive class.',
            explanation_vi: 'Xác suất + ngưỡng → lớp.',
          },
        },
      },
      {
        id: 'd05-se',
        slot: 'se',
        phase: 'se',
        kind: 'text',
        minutes: 10,
        from: 'se',
        title_vi: 'Class và object',
        rubric: 'se',
        counts: true,
        lesson_vi: `**Class là bản thiết kế, instance là đối tượng cụ thể**

\`\`\`python
class Counter:
    def __init__(self, start: int = 0):
        self.value = start          # instance state

    def increment(self) -> None:    # method
        self.value += 1

a = Counter()
b = Counter(10)
a.increment()
print(a.value, b.value)   # 1 10 — mỗi instance có trạng thái riêng
\`\`\`

- \`__init__\` chạy khi tạo instance, gán thuộc tính ban đầu.
- \`self\` là instance đang được gọi method.`,
        private: {
          key_points: ['A class defines structure and behaviour; an instance is a concrete object created from it.', 'Small example showing two instances with separate state.', 'Mentions __init__ or self.'],
          common_mistakes: ['Using a class attribute and claiming it is per-instance state.'],
          hints: ['Nghĩ về bản vẽ nhà và các căn nhà được xây từ bản vẽ.', 'Ví dụ tốt cho thấy hai instance có giá trị khác nhau.', 'Khung: định nghĩa class → định nghĩa instance → ví dụ 2 instance → trạng thái riêng.'],
          solution: {
            answer_en:
              'A class is a blueprint: it defines what data and methods its objects have. An instance is one concrete object created from that class, with its own state. For example, with a BankAccount class, alice = BankAccount(100) and bob = BankAccount(50) are two instances; depositing into alice changes only alice.balance, because each instance stores its own attributes, set in __init__ through self.',
            explanation_vi: 'Bản thiết kế vs đối tượng; trạng thái riêng.',
          },
        },
      },
      {
        id: 'd05-en',
        slot: 'english',
        phase: 'english',
        kind: 'text',
        minutes: 5,
        from: 'english',
        title_vi: 'English và checkpoint',
        rubric: 'english',
        counts: true,
        private: {
          key_points: ['Picks an invalid example (e.g. "([)]" or "((") and explains the exact moment the rule is broken.'],
          common_mistakes: ['Saying "it is wrong" without explaining which bracket fails.'],
          hints: ['Chọn một input sai cụ thể.', 'Chỉ ra ký tự nào làm bài thất bại và vì sao.', '"Take ... When we reach ..., the most recent unclosed bracket is ..., so ..."'],
          solution: {
            answer_en:
              'Take "([)]". When we reach ")", the most recent unclosed bracket is "[", not "(", so the brackets are not closed in the correct nesting order. Even though each type appears once as an opener and once as a closer, the order is wrong, so the function returns False.',
            explanation_vi: 'Chỉ ra đúng thời điểm vi phạm.',
          },
        },
      },
    ],
  },

  {
    day: 6,
    steps: [
      {
        id: 'd06-review',
        slot: 'review',
        phase: 'algorithms',
        kind: 'text',
        minutes: 3,
        title_vi: 'Ôn nhanh nội dung Day 5 và Day 3',
        prompt_en:
          'What information does the stack hold in your bracket validator at any moment? Then explain why the brute-force Two Sum is O(n²).',
        rubric: 'formative',
        review_of: [5, 3],
        private: {
          key_points: ['The opening brackets that have not been closed yet, most recent on top.', 'Brute force checks every pair: about n(n-1)/2 comparisons → O(n²).'],
          common_mistakes: ['Saying the stack holds all characters.'],
          hints: ['Khi nào một phần tử rời khỏi stack?', 'Đếm số cặp (i, j) với i < j trong n phần tử.', 'Hai câu: nội dung stack; số cặp và Big O.'],
          solution: {
            answer_en:
              'The stack holds the opening brackets that are still waiting to be closed, with the most recent one on top. Brute-force Two Sum compares every pair of indices, which is about n times n minus one over two comparisons, so it grows quadratically: O(n squared).',
            explanation_vi: 'Stack giữ dấu mở chưa đóng; brute force là số cặp.',
          },
        },
      },
      {
        id: 'd06-concept',
        slot: 'concept',
        phase: 'algorithms',
        kind: 'text',
        minutes: 7,
        title_vi: 'Điều kiện áp dụng và khoảng tìm kiếm',
        prompt_en:
          'A sorted list has 16 items. (1) In the worst case, about how many times can binary search halve the search range before only one candidate remains? (2) What would go wrong if the list were not sorted? (3) If the input were unsorted, why is "sort first, then binary search" not automatically cheaper than a single linear scan for one lookup?',
        rubric: 'formative',
        lesson_vi: `**Binary search = loại bỏ một nửa mỗi bước, nhờ thứ tự**

Ví dụ tìm số trang 70 trong một cuốn sách 128 trang: mở trang 64 → 70 lớn hơn, bỏ nửa đầu → mở 96 → nhỏ hơn, bỏ nửa sau → ...

- Điều kiện áp dụng: dữ liệu **đã sắp xếp** (hoặc có tính đơn điệu).
- Chọn **một** quy ước và dùng nhất quán. Ví dụ khoảng đóng \`[left, right]\`:
  - khởi tạo \`left = 0\`, \`right = len(a) - 1\`
  - lặp khi \`left <= right\` (khoảng còn ít nhất một phần tử)
  - sau khi so sánh \`a[mid]\`, loại \`mid\` khỏi khoảng: \`left = mid + 1\` hoặc \`right = mid - 1\`
- Mỗi vòng khoảng tìm kiếm phải **nhỏ đi**, nếu không sẽ lặp vô hạn.
- n phần tử cần khoảng log₂(n) lần chia đôi → O(log n).
- Sắp xếp tốn O(n log n); chỉ đáng khi tìm kiếm nhiều lần.`,
        private: {
          key_points: [
            '16 → 8 → 4 → 2 → 1: about 4 halvings (log2 16), plus a final comparison.',
            'If unsorted, discarding half the range is not justified; the target could be in the discarded half, so the search may miss it.',
            'Sorting costs O(n log n), more than one O(n) scan; it pays off only for many lookups.',
          ],
          common_mistakes: ['Saying 8 steps.', 'Ignoring the cost of sorting.'],
          hints: ['Viết dãy kích thước khoảng sau mỗi lần chia đôi.', 'Vì sao ta được phép bỏ hẳn một nửa? Điều đó dựa vào tính chất nào?', 'Trả lời 3 ý: số lần ≈ log₂16; lý do cần sắp xếp; chi phí sort so với một lần quét.'],
          solution: {
            answer_en:
              '(1) About four times: 16, 8, 4, 2, 1, which is log base 2 of 16. (2) Binary search discards half the range because order tells us the target cannot be there; without sorting that is not true, so it could discard the half that contains the target and wrongly return -1. (3) Sorting costs O(n log n), which is more than a single O(n) linear scan, so sorting first only pays off when we search the same data many times.',
            explanation_vi: 'log n; cần thứ tự; chi phí sort.',
          },
        },
      },
      {
        id: 'd06-code',
        slot: 'code',
        phase: 'algorithms',
        kind: 'code',
        minutes: 20,
        from: 'exercise',
        title_vi: 'Bài coding tìm ID',
        rubric: 'algorithms',
        counts: true,
        private: {
          answer_bearing_checks: [],
          key_points: [
            'Maintains a search range with one consistent convention (closed [left, right] or half-open [left, right)).',
            'Computes mid inside the range, compares ids[mid] with target, and shrinks the range by excluding mid each time.',
            'Returns the index (not the value) when found and -1 when the range becomes empty; handles empty input.',
            'Time O(log n), auxiliary space O(1).',
          ],
          common_mistakes: ['Setting left = mid (infinite loop).', 'Using while left < right with a closed range and missing the last element.', 'Returning ids[mid] instead of mid.'],
          hints: [
            'Sau khi so sánh với phần tử ở giữa, nửa nào chắc chắn không chứa target?',
            'Hai biến left và right mô tả khoảng còn có thể chứa đáp án; chọn khoảng đóng [left, right] và giữ nhất quán.',
            'Các bước: left = 0, right = len - 1 → trong khi khoảng còn phần tử: tính mid → bằng target thì trả mid → nhỏ hơn thì dời left qua mid → lớn hơn thì dời right qua mid → hết vòng trả -1.',
          ],
          solution: {
            code: 'def find_id(ids: list[int], target: int) -> int:\n    left, right = 0, len(ids) - 1\n    while left <= right:\n        mid = (left + right) // 2\n        if ids[mid] == target:\n            return mid\n        if ids[mid] < target:\n            left = mid + 1\n        else:\n            right = mid - 1\n    return -1',
            explanation_vi:
              'Khoảng đóng [left, right]: vòng lặp chạy khi còn ít nhất một phần tử; mỗi vòng loại mid nên khoảng luôn nhỏ đi. Input rỗng: right = -1 nên không vào vòng lặp. Mỗi vòng giảm một nửa → O(log n) time, O(1) space.',
          },
          reference_tests:
            'assert find_id([2, 6, 11, 18], 11) == 2\nassert find_id([2, 6, 11, 18], 9) == -1\nassert find_id([], 3) == -1\nassert find_id([5], 5) == 0\nassert find_id([5], 4) == -1\nassert find_id([2, 6, 11, 18], 2) == 0\nassert find_id([2, 6, 11, 18], 18) == 3\nassert find_id([2, 6, 11, 18], 30) == -1\nassert find_id([2, 6, 11, 18], -1) == -1',
        },
      },
      {
        id: 'd06-ai',
        slot: 'ai',
        phase: 'ai',
        kind: 'text',
        minutes: 15,
        from: 'ai',
        title_vi: 'Gradient descent, learning rate và training',
        rubric: 'ai',
        counts: true,
        lesson_vi: `**Training = điều chỉnh tham số để giảm loss**

Hình dung bạn đứng trên sườn đồi trong sương mù và muốn xuống thấp nhất:
- **Loss**: độ cao hiện tại (mô hình sai bao nhiêu).
- **Gradient**: hướng dốc lên nhanh nhất; đi ngược gradient để giảm loss.
- **Learning rate**: độ dài mỗi bước.

\`\`\`text
w_mới = w_cũ - learning_rate × gradient
\`\`\`

- Learning rate quá nhỏ: loss giảm rất chậm, tốn nhiều epoch.
- Quá lớn: bước nhảy vượt qua đáy, loss dao động hoặc tăng vọt (diverge).
- **Optimizer** (SGD, Adam...) là quy tắc cập nhật; Adam điều chỉnh bước cho từng tham số — chỉ cần biết tên ở mức mở rộng.`,
        private: {
          key_points: [
            'Too high: updates overshoot the minimum; loss oscillates, fails to decrease, or diverges (can become NaN).',
            'Too low: loss decreases very slowly; training takes very long or appears stuck before reaching a good value.',
            'Explains in terms of the loss curve and suggests remedies (try a range, schedule/decay, monitor validation).',
          ],
          common_mistakes: ['Defining learning rate as the accuracy of the model.', 'No description of the loss behaviour.'],
          hints: ['Learning rate quyết định độ dài bước đi xuống. Bước quá dài khi gần đáy thì sao?', 'Mô tả bằng đường loss theo thời gian cho từng trường hợp.', 'Khung: vai trò learning rate → quá cao (loss dao động/tăng) → quá thấp (giảm chậm) → cách xử lý.'],
          solution: {
            answer_en:
              'The learning rate sets how large each parameter update is. If it is too high, the updates overshoot the minimum, so the loss jumps around or even grows and training diverges. If it is too low, every step is tiny, so the loss decreases very slowly and training may stop before reaching a good model. In practice I would plot the training loss, try a few values on a log scale, and possibly use a schedule that lowers the rate over time.',
            explanation_vi: 'Giải thích qua diễn biến loss.',
          },
        },
      },
      {
        id: 'd06-se',
        slot: 'se',
        phase: 'se',
        kind: 'text',
        minutes: 10,
        from: 'se',
        title_vi: 'Đọc traceback và xử lý exception',
        rubric: 'se',
        counts: true,
        lesson_vi: `**Đọc traceback từ dưới lên**

\`\`\`text
Traceback (most recent call last):
  File "report.py", line 12, in <module>
    print(average(scores))
  File "report.py", line 4, in average
    return sum(values) / len(values)
ZeroDivisionError: division by zero
\`\`\`

1. Dòng cuối: **loại exception** và thông điệp.
2. Khung cuối cùng: **file, dòng, hàm** nơi lỗi xảy ra.
3. Đi ngược lên để thấy ai đã gọi với dữ liệu gì (ở đây \`scores\` rỗng).

- Chỉ bắt exception bạn biết cách xử lý: \`except ZeroDivisionError:\`.
- Tránh \`except Exception: pass\` — nó giấu lỗi.
- Dùng \`raise ValueError("scores must not be empty")\` để báo vi phạm hợp đồng sớm và rõ.`,
        private: {
          key_points: [
            'Reads the exception type and message on the last line, then the innermost frame (file, line, function).',
            'Walks up the call chain to find where bad data entered; reproduces with the same input.',
            'Handles only expected exceptions specifically; does not silence all exceptions.',
          ],
          common_mistakes: ['Wrapping everything in try/except to hide the error.'],
          hints: ['Dòng nào trong traceback cho biết *loại* lỗi?', 'Khung cuối cho biết lỗi xảy ra ở đâu; các khung phía trên cho biết điều gì?', 'Khung: loại + thông điệp → vị trí → chuỗi gọi và dữ liệu đầu vào → tái hiện → xử lý có chọn lọc.'],
          solution: {
            answer_en:
              'I read the last line first, which gives the exception type and message, for example ZeroDivisionError. Then I look at the innermost frame to find the file, line and function where it happened, and I move up the call chain to see which caller passed the data that caused it. I reproduce the error with that input before fixing it. I only catch exceptions I can handle meaningfully, and I avoid a bare except that hides the real problem.',
            explanation_vi: 'Quy trình lần theo vị trí và nguyên nhân.',
          },
        },
      },
      {
        id: 'd06-en',
        slot: 'english',
        phase: 'english',
        kind: 'text',
        minutes: 5,
        from: 'english',
        title_vi: 'English và checkpoint',
        rubric: 'english',
        counts: true,
        private: {
          key_points: ['States that the data must be sorted (monotonic) and explains why that lets us discard half the range.'],
          common_mistakes: ['Saying "the list must be small".'],
          hints: ['Điều gì cho phép ta bỏ một nửa mà không sợ mất đáp án?', 'Nối giả định đó với việc so sánh ở giữa.', '"Binary search assumes ... so when the middle value is smaller than the target, ..."'],
          solution: {
            answer_en:
              'Binary search assumes the list is sorted. Because of that, when the middle value is smaller than the target, every value to its left is also smaller, so the target cannot be there and we can safely discard that half. Without sorted order, we could throw away the half that contains the target.',
            explanation_vi: 'Giả định sắp xếp cho phép loại nửa khoảng.',
          },
        },
      },
    ],
  },
];
