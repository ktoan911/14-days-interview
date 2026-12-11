// Original teaching content for Days 1–3.
// Fields under `private` never leave the server (see scripts/build-content.mjs).

export default [
  {
    day: 1,
    steps: [
      {
        id: 'd01-q01',
        slot: 'review',
        phase: 'algorithms',
        kind: 'text',
        minutes: 3,
        title_vi: 'Câu Big O đang dở',
        prompt_en:
          'What are the time complexity and auxiliary space complexity of this function, and why?',
        code: 'def calculate(nums):\n    total = 0\n\n    for num in nums:\n        total += num\n\n    return total',
        context_en:
          'Auxiliary space means the extra memory the function uses, excluding the input itself. Use the usual interview model: integer addition takes constant time.',
        rubric: 'formative',
        lesson_vi: `**Big O trả lời câu hỏi: khi input lớn lên, chi phí tăng theo cách nào?**

- Gọi **n** là kích thước input (ở đây là số phần tử của list).
- **Time complexity**: đếm số bước cơ bản theo n. Một vòng lặp chạy qua mỗi phần tử một lần, mỗi lần làm việc hằng số, thì tổng là tỉ lệ với n.
- **Auxiliary space**: chỉ tính bộ nhớ *thêm* mà hàm tạo ra, không tính input đã có sẵn.

Ví dụ khác bài: hàm dưới đây tạo một list mới chứa bình phương từng phần tử.

\`\`\`python
def squares(values):
    result = []
    for v in values:
        result.append(v * v)
    return result
\`\`\`

List \`result\` lớn dần theo số phần tử, nên bộ nhớ phụ phụ thuộc vào n. Khi trả lời, hãy nói rõ giả định, ví dụ: "Let n be the length of the list. I assume each multiplication takes constant time."`,
        private: {
          key_points: [
            'Time O(n): the loop body runs once per element; each iteration does constant work under the stated model.',
            'Auxiliary space O(1): only the variables total and num are created; their number does not grow with n.',
            'States what n is (the number of elements in nums).',
          ],
          common_mistakes: [
            'Counting the input list as auxiliary space and answering O(n) space.',
            'Answering O(1) time because "it is just a sum".',
            'Giving a result without explaining why.',
          ],
          hints: [
            'Nếu danh sách có n phần tử, vòng lặp chạy bao nhiêu lần? Mỗi lần chạy làm bao nhiêu việc?',
            'Với bộ nhớ: liệt kê các biến mà hàm tự tạo ra (không tính nums). Số lượng hoặc kích thước của chúng có tăng khi n tăng không?',
            'Khung trả lời: "Let n be ... The loop runs ... times and each iteration ..., so time is ... The function only stores ..., so auxiliary space is ..."',
          ],
          solution: {
            answer_en:
              'Let n be the number of elements in nums. The loop runs n times and each iteration does one constant-time addition, so the time complexity is O(n). The function only creates two variables, total and num, and their size does not depend on n, so the auxiliary space is O(1).',
            explanation_vi:
              'Thời gian O(n) vì mỗi phần tử được duyệt đúng một lần với chi phí hằng số. Bộ nhớ phụ O(1) vì chỉ có total và num; input nums không tính vào auxiliary space.',
          },
        },
      },
      {
        id: 'd01-concept',
        slot: 'concept',
        phase: 'algorithms',
        kind: 'text',
        minutes: 7,
        title_vi: 'Big O và chi phí của thao tác',
        prompt_en:
          'Let `nums` be a list of n numbers and `d` a dict with n keys. Give the time complexity of each operation with a one-line reason: (1) `nums[2]`, (2) `7 in nums`, (3) `7 in d`, (4) two nested loops over `nums` that compare every pair. Then simplify O(3n + n² + 5).',
        rubric: 'formative',
        lesson_vi: `**Big O trả lời: khi input lớn lên, số bước tăng theo kiểu nào?**

| Thao tác | Big O | Vì sao |
|---|---|---|
| \`nums[i]\` | O(1) | đi thẳng tới vị trí |
| \`x in nums\` | O(n) | dò từng phần tử |
| \`x in d\` / \`d[k]\` | O(1) trung bình | hash tới đúng ngăn |
| hai vòng lồng nhau | O(n²) | n × n cặp |

- Bỏ hằng số, giữ phần lớn nhất: O(2n + n²) → O(n²).
- Auxiliary space chỉ tính bộ nhớ *thêm*, không tính input.`,
        private: {
          key_points: [
            'nums[2] is O(1): a list reads a position directly.',
            '7 in nums is O(n): it compares values one by one and may scan the whole list.',
            '7 in d is O(1) on average: a dict hashes the key to find its slot (worst case O(n) with many collisions).',
            'Two nested loops over n elements are O(n²).',
            'O(3n + n² + 5) simplifies to O(n²): drop constants and keep the fastest-growing term.',
          ],
          common_mistakes: ['Saying 7 in d is O(n) like a list.', 'Confusing reading by index with searching by value.', 'Keeping constants, e.g. answering O(3n + n²).'],
          hints: [
            'Với mỗi thao tác, hỏi: nó đi thẳng tới chỗ cần tìm, hay phải dò lần lượt?',
            'List đọc theo vị trí khác với tìm theo giá trị; dict dùng hash. Hai vòng lồng nhau thì số lần so sánh là bao nhiêu?',
            'Trả lời lần lượt: O(?) + lý do cho từng thao tác; cuối cùng bỏ hằng số và giữ số hạng tăng nhanh nhất.',
          ],
          solution: {
            answer_en:
              '(1) nums[2] is O(1) because a list reads a position directly. (2) 7 in nums is O(n) because it checks values one by one and may scan the whole list. (3) 7 in d is O(1) on average because a dict hashes the key to go straight to its slot. (4) Two nested loops compare about n × n pairs, so O(n²). O(3n + n² + 5) simplifies to O(n²): constants are dropped and n² grows fastest.',
            explanation_vi: 'Phân biệt đọc theo vị trí, dò theo giá trị và tra hash; rút gọn bằng cách bỏ hằng số, giữ số hạng lớn nhất.',
          },
        },
      },
      {
        id: 'd01-code',
        slot: 'code',
        phase: 'algorithms',
        kind: 'code',
        minutes: 20,
        from: 'exercise',
        title_vi: 'Bài coding đếm tần suất',
        rubric: 'algorithms',
        counts: true,
        lesson_vi: `**Cách tự kiểm tra một function nhỏ**

1. Nói rõ input và output: nhận gì, trả gì, có được sửa input không.
2. Viết ví dụ nhỏ bằng tay trước khi code.
3. Dry run: đi từng dòng với một input ngắn, ghi giá trị các biến sau mỗi vòng.
4. Thử edge cases: input rỗng, một phần tử, tất cả giống nhau, số âm.

Ví dụ dry run cho một hàm khác (tính tổng các số dương):

\`\`\`python
def positive_sum(values):
    total = 0
    for v in values:
        if v > 0:
            total += v
    return total
# values = [3, -1, 2]: v=3 -> total=3; v=-1 -> bỏ qua; v=2 -> total=5
\`\`\``,
        private: {
          answer_bearing_checks: [],
          key_points: [
            'Creates a new empty dict before the loop and returns it.',
            'For each number, increments its count if present, otherwise starts it at 1 (or uses get with default 0).',
            'Does not mutate the input list; returns {} for an empty list.',
            'Time O(n) average, auxiliary space O(k) where k is the number of distinct values (at most n).',
          ],
          common_mistakes: [
            'Using collections.Counter in the first attempt (not allowed).',
            'Resetting the count to 1 every time instead of adding 1.',
            'Using the index as the key instead of the value.',
            'Forgetting to return the dict.',
          ],
          hints: [
            'Khi đi qua từng số, bạn cần "nhớ" điều gì về những số đã gặp trước đó?',
            'Dùng một dict: key là số nguyên, value là số lần đã thấy số đó tới thời điểm hiện tại.',
            'Các bước: tạo dict rỗng → duyệt từng num → nếu num đã là key thì cộng 1, ngược lại gán 1 → sau vòng lặp return dict.',
          ],
          solution: {
            code: 'def count_frequencies(nums: list[int]) -> dict[int, int]:\n    counts: dict[int, int] = {}\n    for num in nums:\n        counts[num] = counts.get(num, 0) + 1\n    return counts',
            explanation_vi:
              'Mỗi phần tử được xử lý một lần; counts.get(num, 0) trả 0 cho số chưa gặp nên không cần if riêng. Time O(n) trung bình, bộ nhớ phụ O(k) với k là số giá trị khác nhau. Input không bị sửa vì ta chỉ đọc nums.',
          },
          reference_tests:
            'assert count_frequencies([4, 2, 4, 4, 2, -1]) == {4: 3, 2: 2, -1: 1}\nassert count_frequencies([]) == {}\nassert count_frequencies([7]) == {7: 1}\nassert count_frequencies([5, 5, 5]) == {5: 3}\nassert count_frequencies([-2, -2, 0]) == {-2: 2, 0: 1}\nsrc = [1, 2, 1]\ncount_frequencies(src)\nassert src == [1, 2, 1]',
        },
      },
      {
        id: 'd01-ai',
        slot: 'ai',
        phase: 'ai',
        kind: 'text',
        minutes: 25,
        from: 'ai',
        title_vi: 'AI nền tảng: loại bài toán',
        rubric: 'ai',
        counts: true,
        lesson_vi: `**AI ⊃ Machine Learning ⊃ Deep Learning**

- **AI**: hệ thống làm việc cần "trí tuệ" (luật viết tay cũng có thể là AI).
- **ML**: mô hình học quy luật từ dữ liệu thay vì lập trình từng luật.
- **DL**: ML dùng mạng neural nhiều tầng.

**Có nhãn hay không?**
- *Supervised*: dữ liệu huấn luyện có đáp án mục tiêu. Ví dụ: lịch sử thời tiết + **sản lượng điện mặt trời thực tế (MWh)** → dự đoán sản lượng ngày mai.
- *Unsupervised*: không có nhãn. Ví dụ: **phân nhóm khách hàng** theo hành vi mua để tìm các nhóm tương tự.

**Regression hay classification?** Hãy hỏi: *đầu ra có ý nghĩa là một đại lượng liên tục hay là một lựa chọn trong tập nhóm?*
- Sản lượng 12.7 MWh → regression.
- "Ngày mai sản lượng có vượt 10 MWh không?" → classification (có/không), dù dữ liệu gốc là số.
- Mã bưu chính hay nhãn 0/1/2 là số nhưng là *nhóm*, không phải đại lượng.`,
        private: {
          key_points: [
            'Decides by the meaning of the target output: a continuous quantity → regression; a category from a fixed set → classification.',
            'Notes that numeric-looking labels (class IDs, zip codes) can still be categories, and a numeric target can be turned into a category by a business threshold.',
            'Gives at least one concrete example of each.',
          ],
          common_mistakes: ['Deciding only by whether the data type is a number or text.', 'Confusing unsupervised clustering with classification.'],
          hints: [
            'Đừng nhìn kiểu dữ liệu trước. Hãy hỏi: người dùng sẽ làm gì với giá trị dự đoán?',
            'Đại lượng có thể lớn hơn/nhỏ hơn và chênh lệch có ý nghĩa → một loại; chọn một nhãn trong tập cố định → loại kia.',
            'Khung: định nghĩa hai loại → tiêu chí quyết định là ý nghĩa của output → một ví dụ mỗi loại → một trường hợp dễ nhầm (số nhưng là nhóm).',
          ],
          solution: {
            answer_en:
              'I look at what the target means, not just its data type. If the model must output a quantity where distances matter, such as tomorrow\'s solar output in megawatt-hours, it is regression. If it must choose one label from a fixed set, such as "will output exceed 10 MWh: yes or no", it is classification. A label can look numeric, like class IDs 0, 1, 2, and still be a category. The same business problem can be framed either way, so I would ask how the prediction will be used.',
            explanation_vi: 'Tiêu chí là ý nghĩa đầu ra và cách dùng kết quả.',
          },
        },
      },
      {
        id: 'd01-en',
        slot: 'english',
        phase: 'english',
        kind: 'text',
        minutes: 5,
        from: 'english',
        title_vi: 'English và checkpoint',
        rubric: 'english',
        counts: true,
        lesson_vi: `**Mẫu câu giải thích function**

- "My function takes ... and returns ..."
- "Each key is ..., and each value is ..."
- "It does not modify the input."
- "Let n be the number of items. The time complexity is O(...) because ..."

Viết 2–3 câu ngắn, rõ chủ ngữ. Ngữ pháp không cần hoàn hảo; quan trọng là người nghe theo được.`,
        private: {
          key_points: [
            'States the input (a list of integers) and the output (a dict from each integer to its count).',
            'Explains the meaning of keys and values; mentions the input is unchanged or the empty-list result.',
          ],
          common_mistakes: ['Describing the code line by line instead of the contract.', 'Mixing up keys and values.'],
          hints: [
            'Người nghe cần biết: đưa gì vào, nhận gì ra.',
            'Dùng mẫu: "takes ... returns ... each key ... each value ...".',
            'Câu 1: input. Câu 2: output và ý nghĩa key/value. Câu 3: một edge case hoặc việc không sửa input.',
          ],
          solution: {
            answer_en:
              'My function takes a list of integers and returns a dictionary. Each key is a number from the list, and each value is how many times that number appears. It does not modify the input, and for an empty list it returns an empty dictionary.',
            explanation_vi: 'Mô tả hợp đồng (contract) thay vì đọc từng dòng code.',
          },
        },
      },
    ],
  },

  {
    day: 2,
    steps: [
      {
        id: 'd02-review',
        slot: 'review',
        phase: 'algorithms',
        kind: 'text',
        minutes: 3,
        title_vi: 'Ôn nhanh nội dung Day 1',
        prompt_en:
          'Without opening your Day 1 code: in count_frequencies, what does each key and each value represent? What is the auxiliary space of that function in terms of the number of distinct values?',
        rubric: 'formative',
        review_of: [1],
        private: {
          key_points: [
            'Key = an integer value from the input; value = how many times it appears.',
            'Auxiliary space O(k) where k is the number of distinct values, at most O(n).',
          ],
          common_mistakes: ['Saying O(1) space.', 'Saying keys are indices.'],
          hints: [
            'Nhớ lại ví dụ [4, 2, 4] cho ra dict nào.',
            'Dict lớn lên mỗi khi gặp một giá trị *mới*, không phải mỗi phần tử.',
            'Trả lời: key là ..., value là ..., space O(...) với k là ...',
          ],
          solution: {
            answer_en:
              'Each key is a distinct integer from the input and each value is how many times it appears. The dictionary grows only when a new value appears, so the auxiliary space is O(k), where k is the number of distinct values; in the worst case k equals n.',
            explanation_vi: 'Phân biệt k (số giá trị khác nhau) với n (số phần tử).',
          },
        },
      },
      {
        id: 'd02-concept',
        slot: 'concept',
        phase: 'algorithms',
        kind: 'text',
        minutes: 7,
        title_vi: 'Set, membership và điều kiện dừng',
        prompt_en:
          'You have `visited = ["Hue", "Hanoi", "Hue"]`. (1) What does `set(visited)` contain? (2) Why is `"Hue" in cities_set` usually faster than `"Hue" in cities_list` for a large collection? (3) When would you need a dict instead of a set?',
        rubric: 'formative',
        lesson_vi: `**Set: chỉ trả lời câu hỏi "đã có chưa?"**

\`\`\`python
seen_cities = set()
for city in ["Hue", "Hanoi", "Da Lat"]:
    seen_cities.add(city)
print("Hanoi" in seen_cities)   # True
print(len(seen_cities))         # 3
\`\`\`

- \`add\` thêm phần tử; thêm phần tử đã có thì không thay đổi gì.
- \`x in s\` dùng hash nên trung bình là hằng số; với list phải dò từng phần tử.
- **Set hay dict?** Nếu chỉ cần biết *đã gặp hay chưa* → set. Nếu cần nhớ *thêm thông tin* (bao nhiêu lần, ở vị trí nào) → dict.
- **Dừng sớm**: khi đã đủ thông tin để kết luận, có thể \`return\` ngay trong vòng lặp; kết luận ngược lại thường nằm *sau* vòng lặp.
- Tên biến nên nói mục đích: \`seen_cities\` dễ đọc hơn \`s\`.`,
        private: {
          key_points: [
            'set(visited) == {"Hue", "Hanoi"}: duplicates removed, no guaranteed order.',
            'Set membership uses hashing: average constant time; list membership scans elements one by one (linear).',
            'Use a dict when you need to store extra information per item, such as a count or index.',
          ],
          common_mistakes: ['Claiming the set preserves the list order.', 'Saying set lookup is always O(1) without "average".'],
          hints: [
            'Set loại bỏ phần tử trùng. Còn lại những gì?',
            'List phải dò lần lượt; set dùng hash để đi thẳng tới "ngăn" chứa phần tử.',
            'Trả lời 3 ý: nội dung set; lý do tốc độ (hash vs dò tuần tự); trường hợp cần lưu thêm dữ liệu → dict.',
          ],
          solution: {
            answer_en:
              '(1) It contains "Hue" and "Hanoi"; the duplicate disappears and the order is not guaranteed. (2) A set is hash-based, so a membership check goes almost directly to where the item would be, which is constant time on average, while a list must compare items one by one, which is linear. (3) I need a dict when I must remember extra information per item, such as how many times it appeared or its index.',
            explanation_vi: 'Set cho câu hỏi có/không; dict khi cần lưu thêm thông tin.',
          },
        },
      },
      {
        id: 'd02-code',
        slot: 'code',
        phase: 'algorithms',
        kind: 'code',
        minutes: 20,
        from: 'exercise',
        title_vi: 'Bài coding phát hiện ID trùng',
        rubric: 'algorithms',
        counts: true,
        private: {
          answer_bearing_checks: [0, 2],
          key_points: [
            'Keeps a set of IDs seen so far; returns True as soon as the current ID is already in the set.',
            'Returns False after the loop when no repeat was found (including empty and one-element input).',
            'Does not sort or modify the input.',
            'Time O(n) average; auxiliary space O(n) in the worst case (all distinct). Worst input: no duplicates or the duplicate at the very end.',
          ],
          common_mistakes: [
            'Returning False inside the loop on the first non-duplicate.',
            'Comparing len(set(ids)) without explaining that it always processes the whole list (acceptable but no early exit).',
            'Using a nested loop O(n^2) without noting the cost.',
          ],
          hints: [
            'Khi đọc tới một ID, bạn cần biết điều gì về các ID đứng trước nó?',
            'Bạn không cần số lần xuất hiện, chỉ cần biết "đã thấy chưa" → một set các ID đã gặp.',
            'Các bước: set rỗng → với mỗi id: nếu id đã trong set thì return True; nếu chưa thì thêm vào set → sau vòng lặp return False.',
          ],
          solution: {
            code: 'def has_duplicate(ids: list[int]) -> bool:\n    seen_ids: set[int] = set()\n    for request_id in ids:\n        if request_id in seen_ids:\n            return True\n        seen_ids.add(request_id)\n    return False',
            explanation_vi:
              'Ngay khi gặp một ID đã có trong seen_ids là đủ kết luận True. False chỉ chắc chắn sau khi đã duyệt hết. Time O(n) trung bình; bộ nhớ phụ O(n) khi mọi ID khác nhau — đó cũng là input xấu nhất vì phải duyệt hết.',
          },
          reference_tests:
            'assert has_duplicate([6, 9, 6, 2]) is True\nassert has_duplicate([1, 4, 7]) is False\nassert has_duplicate([]) is False\nassert has_duplicate([3]) is False\nassert has_duplicate([1, 2, 3, 1]) is True\nassert has_duplicate([8, 8, 8]) is True\nsrc = [2, 1, 2]\nhas_duplicate(src)\nassert src == [2, 1, 2]',
        },
      },
      {
        id: 'd02-ai',
        slot: 'ai',
        phase: 'ai',
        kind: 'text',
        minutes: 25,
        from: 'ai',
        title_vi: 'Chia dữ liệu và leakage',
        rubric: 'ai',
        counts: true,
        lesson_vi: `**Ba phần dữ liệu, ba vai trò**

- **Train**: mô hình học tham số.
- **Validation**: bạn so sánh mô hình, chọn hyperparameter, chọn feature.
- **Test**: chỉ dùng **một lần cuối** để ước lượng hiệu năng trên dữ liệu mới.

**Overfitting**: train tốt, validation kém — mô hình học cả nhiễu. **Underfitting**: cả hai đều kém — mô hình quá đơn giản hoặc thiếu feature.

**Data leakage**: thông tin không có sẵn lúc dự đoán thật lại lọt vào lúc huấn luyện/đánh giá. Ví dụ:
- Dự báo lượng mưa ngày mai nhưng feature có "tổng lượng mưa của tuần" bao gồm cả ngày mai.
- Chuẩn hóa (scale) bằng mean của *toàn bộ* dữ liệu trước khi chia.
- Thử 20 cấu hình và chọn cấu hình có điểm test cao nhất → test đã trở thành validation.`,
        private: {
          key_points: [
            'The test set estimates performance on unseen data; it must not influence any training or selection decision.',
            'If the test set is used to pick models or hyperparameters, information from it leaks into the decisions and the final score becomes optimistically biased.',
            'Validation (or cross-validation) is for model selection; test is used once at the end.',
          ],
          common_mistakes: ['Saying the test set is just "more training data".', 'Not explaining why the score becomes too optimistic.'],
          hints: [
            'Mục đích của điểm test là trả lời câu hỏi gì về mô hình?',
            'Nếu bạn chọn mô hình *vì* nó làm tốt trên test, điểm test đó còn "chưa thấy" không?',
            'Khung: vai trò của test → điều gì xảy ra khi dùng test để chọn → hậu quả (điểm lạc quan) → nên dùng gì thay thế (validation).',
          ],
          solution: {
            answer_en:
              'The test set should give an unbiased estimate of how the final model performs on new data. If I use it to compare models or tune hyperparameters, I am indirectly fitting my decisions to that data, so its information leaks into training choices and the final score becomes too optimistic. I use a validation set or cross-validation for selection and evaluate on the test set only once at the end.',
            explanation_vi: 'Test dùng để chọn mô hình → thông tin rò rỉ → điểm cuối bị thổi phồng.',
          },
        },
      },
      {
        id: 'd02-en',
        slot: 'english',
        phase: 'english',
        kind: 'text',
        minutes: 5,
        from: 'english',
        title_vi: 'English và checkpoint',
        rubric: 'english',
        counts: true,
        private: {
          key_points: ['Names the data structure (set) and links it to the requirement (only need to know whether an ID was seen).', 'Mentions the cost or the early return.'],
          common_mistakes: ['Only naming the structure without a reason.'],
          hints: ['Yêu cầu bài toán cần thông tin gì?', 'Nối yêu cầu đó với đặc điểm của cấu trúc bạn chọn.', '"I chose ... because the task only needs ... A set gives ..."'],
          solution: {
            answer_en:
              'I chose a set because the task only needs to know whether an ID has been seen before, not how many times. A set stores each ID once and checks membership in constant time on average, so I can return True as soon as I find a repeat.',
            explanation_vi: 'Nối lý do chọn cấu trúc với đúng thông tin bài toán cần.',
          },
        },
      },
    ],
  },

  {
    day: 3,
    steps: [
      {
        id: 'd03-review',
        slot: 'review',
        phase: 'algorithms',
        kind: 'text',
        minutes: 3,
        title_vi: 'Ôn nhanh nội dung Day 2',
        prompt_en:
          'In one or two sentences each: when is a set enough, and when do you need a dict? Use has_duplicate and count_frequencies as your examples. Then name the worst-case input for has_duplicate.',
        rubric: 'formative',
        review_of: [2],
        private: {
          key_points: [
            'Set when you only need to know whether something was seen (has_duplicate).',
            'Dict when you need extra information per item, such as a count (count_frequencies).',
            'Worst case for has_duplicate: all IDs distinct (or the only repeat at the end), so every element is processed.',
          ],
          common_mistakes: ['Saying the worst case is the empty list.'],
          hints: ['Mỗi bài cần nhớ thông tin gì cho mỗi phần tử?', 'Input nào buộc vòng lặp chạy hết mà không dừng sớm?', '"A set is enough when ... A dict is needed when ... The worst case is ..."'],
          solution: {
            answer_en:
              'A set is enough when I only need to know whether a value has appeared, as in has_duplicate. I need a dict when I must store something per value, such as the count in count_frequencies. The worst case for has_duplicate is a list where all IDs are distinct, because the loop must check every element.',
            explanation_vi: 'Set: có/không; dict: kèm thông tin. Worst case: không có trùng lặp.',
          },
        },
      },
      {
        id: 'd03-concept',
        slot: 'concept',
        phase: 'algorithms',
        kind: 'text',
        minutes: 7,
        title_vi: 'Dictionary, index và điều kiện một cặp hợp lệ',
        prompt_en:
          'Consider:\n\n```python\npositions = {}\nfor i, name in enumerate(["an", "binh", "an"]):\n    positions[name] = i\n```\n\n(1) What is `positions` after the loop, and why? (2) A "valid pair" of indices (i, j) for a target sum needs which conditions? State them in plain English.',
        rubric: 'formative',
        lesson_vi: `**enumerate cho cả vị trí và giá trị**

\`\`\`python
for i, temp in enumerate([30, 28, 31]):
    print(i, temp)     # 0 30 / 1 28 / 2 31
\`\`\`

- Dict có thể ánh xạ **giá trị → vị trí**: \`where = {30: 0, 28: 1}\`. Tra "giá trị 28 ở đâu?" là hằng số trung bình.
- Gán vào key đã có sẽ **ghi đè** value cũ.
- **Brute force**: thử mọi cặp (i, j) với i < j — đúng nhưng O(n²).
- **Time–space trade-off**: dùng thêm bộ nhớ để nhớ những gì đã gặp có thể giảm thời gian.
- Trước khi code, viết điều kiện hợp lệ bằng lời và nói rõ trả về **index** hay **value**.`,
        private: {
          key_points: [
            'positions == {"an": 2, "binh": 1}: the second assignment to "an" overwrites index 0 with 2.',
            'Valid pair: two different indices i != j, and nums[i] + nums[j] == target; return the indices, not the values.',
          ],
          common_mistakes: ['Thinking a dict keeps both indices for "an".', 'Forgetting that i and j must differ.'],
          hints: ['Gán positions["an"] lần thứ hai thì value cũ đi đâu?', 'Một cặp hợp lệ cần điều kiện về tổng và điều kiện về vị trí.', 'Trả lời: dict cuối cùng + lý do ghi đè; điều kiện i ≠ j và tổng bằng target; trả về index.'],
          solution: {
            answer_en:
              '(1) It is {"an": 2, "binh": 1}. The second "an" overwrites the earlier value 0 because a key can map to only one value. (2) The two indices must be different, and the values at those indices must add up to the target. The function returns the indices, not the values.',
            explanation_vi: 'Ghi đè key; cặp hợp lệ: i ≠ j và tổng bằng target.',
          },
        },
      },
      {
        id: 'd03-code',
        slot: 'code',
        phase: 'algorithms',
        kind: 'code',
        minutes: 20,
        from: 'exercise',
        title_vi: 'Bài coding Two Sum',
        rubric: 'algorithms',
        counts: true,
        private: {
          answer_bearing_checks: [],
          key_points: [
            'A correct simple approach: check every pair i < j (O(n^2) time, O(1) space) is acceptable as a first step.',
            'Improved approach: one pass with a dict mapping value → index; for each element compute the complement target - value and check the dict BEFORE inserting the current element.',
            'Handles equal values at different indices (e.g. [5, 5], target 10) and never uses the same index twice.',
            'Returns indices, does not modify input; improved version O(n) average time, O(n) space.',
          ],
          common_mistakes: [
            'Inserting the current element before checking, so x + x == target matches the same index.',
            'Returning values instead of indices.',
            'Sorting the list and losing original indices.',
          ],
          hints: [
            'Với mỗi số x, số còn thiếu để đạt target là gì? Bạn đã gặp số đó trước đây chưa?',
            'Một dict ánh xạ giá trị đã gặp → index của nó giúp trả lời "đã gặp số còn thiếu chưa, ở đâu?" rất nhanh.',
            'Các bước: dict rỗng → duyệt (i, x) → tính phần còn thiếu → nếu có trong dict thì trả về [index đã lưu, i] → nếu không thì lưu x → i. Chú ý thứ tự kiểm tra rồi mới lưu.',
          ],
          solution: {
            code: 'def two_sum(nums: list[int], target: int) -> list[int]:\n    index_by_value: dict[int, int] = {}\n    for i, value in enumerate(nums):\n        needed = target - value\n        if needed in index_by_value:\n            return [index_by_value[needed], i]\n        index_by_value[value] = i\n    raise ValueError("no valid pair")  # unreachable under the stated constraints',
            explanation_vi:
              'Kiểm tra phần còn thiếu trước khi lưu phần tử hiện tại để không ghép một vị trí với chính nó. Với [5, 5], vòng đầu lưu 5→0, vòng hai tìm thấy 5 ở index 0 và trả [0, 1]. Time O(n) trung bình, space O(n). Cách thử mọi cặp là O(n²) time, O(1) space — vẫn đúng và nên nêu khi so sánh.',
          },
          reference_tests:
            'assert sorted(two_sum([4, 9, 2, 6], 11)) == [1, 2]\nassert sorted(two_sum([5, 5], 10)) == [0, 1]\nassert sorted(two_sum([-3, 7, 1], 4)) == [0, 1]\nassert sorted(two_sum([1, 2, 8], 10)) == [1, 2]\nassert sorted(two_sum([3, 2, 4], 6)) == [1, 2]\nsrc = [3, 2, 4]\ntwo_sum(src, 6)\nassert src == [3, 2, 4]',
        },
      },
      {
        id: 'd03-ai',
        slot: 'ai',
        phase: 'ai',
        kind: 'text',
        minutes: 25,
        from: 'ai',
        title_vi: 'Confusion matrix, precision, recall và F1',
        rubric: 'ai',
        counts: true,
        lesson_vi: `**Một ví dụ nhỏ: phát hiện máy bơm sắp hỏng**

Trong 100 máy, 10 máy thật sự sắp hỏng. Mô hình cảnh báo 12 máy; trong đó 8 máy đúng là sắp hỏng.

| | Thật: hỏng | Thật: bình thường |
|---|---|---|
| Dự đoán: hỏng | TP = 8 | FP = 4 |
| Dự đoán: bình thường | FN = 2 | TN = 86 |

- **Precision** = TP / (TP + FP) = 8/12 ≈ 0.67 → "trong các cảnh báo, bao nhiêu là thật?"
- **Recall** = TP / (TP + FN) = 8/10 = 0.8 → "trong các máy hỏng thật, bắt được bao nhiêu?"
- **F1** = trung bình điều hòa của precision và recall, hữu ích khi cần cân bằng.
- Accuracy = 94/100 nghe cao nhưng có thể gây hiểu lầm khi lớp dương hiếm.

Câu hỏi then chốt: **lỗi nào tốn kém hơn** — báo động nhầm (FP) hay bỏ sót (FN)?`,
        private: {
          key_points: [
            'Compares the cost of false negatives (missed real faults → damage, safety risk) with false positives (unnecessary inspections, alert fatigue).',
            'If missed faults are expensive or dangerous, prioritise recall; if each false alarm is costly or erodes trust, watch precision.',
            'States assumptions and suggests tuning the decision threshold and reporting both metrics (or F-beta).',
          ],
          common_mistakes: ['Defining precision and recall backwards.', 'Choosing a metric without discussing costs.', 'Relying on accuracy for a rare positive class.'],
          hints: [
            'Hệ thống bỏ sót một lỗi thật thì chuyện gì xảy ra? Báo động nhầm thì sao?',
            'FN liên quan tới recall; FP liên quan tới precision.',
            'Khung: hai loại lỗi và chi phí → metric tương ứng → giả định của bạn → ngưỡng quyết định và báo cáo cả hai.',
          ],
          solution: {
            answer_en:
              'I would compare the cost of the two error types. A false negative means a real fault is missed, which could cause equipment damage or a safety incident; a false positive means an unnecessary inspection. If missed faults are much more expensive, as I would assume for safety-critical equipment, I would prioritise recall and accept more false alarms. If inspections are costly or too many alerts make operators ignore them, precision matters more. In practice I would agree on the costs with the operators, tune the decision threshold, and report both metrics.',
            explanation_vi: 'Chọn metric theo chi phí của FN và FP; nêu giả định; điều chỉnh ngưỡng.',
          },
        },
      },
      {
        id: 'd03-en',
        slot: 'english',
        phase: 'english',
        kind: 'text',
        minutes: 5,
        from: 'english',
        title_vi: 'English và checkpoint',
        rubric: 'english',
        counts: true,
        private: {
          key_points: ['Describes the simple pair-checking approach and its O(n^2) cost.', 'Describes the dictionary improvement and the time–space trade-off.'],
          common_mistakes: ['Jumping straight to the optimised code without the simple approach.'],
          hints: ['Bắt đầu bằng cách đơn giản nhất mà chắc chắn đúng.', 'Sau đó: phần nào lặp lại tốn thời gian, và bạn dùng gì để tránh?', '"A simple approach is ... It takes ... An improvement is ... at the cost of ..."'],
          solution: {
            answer_en:
              'A simple approach is to check every pair of indices and return the first pair whose values add up to the target. It is correct but takes O(n squared) time. An improvement is to remember each value and its index in a dictionary, so for each new number I can check in constant time whether its complement has appeared. This takes O(n) time but uses O(n) extra memory.',
            explanation_vi: 'Đơn giản trước, tối ưu sau, nêu trade-off.',
          },
        },
      },
    ],
  },
];
