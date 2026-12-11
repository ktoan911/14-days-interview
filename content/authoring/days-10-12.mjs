// Original teaching content for Days 10–12.

// Day 11 was changed at the learner's request (no graph/BFS/DFS; easy–medium
// LeetCode only): sorting + grouping with a dict replaces flood fill.
export const dayOverrides = {
  11: {
    title: 'Sắp xếp và gom nhóm bằng dict (Group Anagrams)',
    goal_vi: 'Dùng sorted với key= và mẫu gom nhóm key → list để giải bài anagram mức easy–medium; giữ input nguyên và giải thích độ phức tạp.',
    algorithm_topics: ['sorted() và .sort()', 'key= và lambda', 'Anagram: sắp xếp hoặc đếm ký tự', 'Gom nhóm bằng dict', 'Key phải hashable'],
    leetcode: { id: 49, title: 'Group Anagrams', url: 'https://leetcode.com/problems/group-anagrams/', use_vi: 'Bài đối chiếu (mức medium). Valid Anagram (242, easy) là bài khởi động nếu còn thời gian.' },
    conditional: null,
    english_prompt_en: 'Explain why sorting the letters gives the same key for two anagrams, and what that costs.',
    exit_ticket_vi: 'Ghi một ví dụ hai từ là anagram và key chung của chúng; nêu chi phí sắp xếp một từ dài k.',
    exercise: {
      id: 'd11-code',
      title_en: 'Group words with the same letters',
      prompt_en: 'Given a list of lowercase words, group together the words that are anagrams of each other (the same letters with the same counts, in any order). Return a list of groups. Inside each group keep the original order of the words, and order the groups by the first appearance of their first word. Keep the input unchanged.',
      signature: 'def group_anagrams(words: list[str]) -> list[list[str]]:',
      examples: [
        { input: "['tea', 'eat', 'tan', 'ate', 'nat', 'bat']", output: "[['tea', 'eat', 'ate'], ['tan', 'nat'], ['bat']]" },
        { input: '[]', output: '[]' },
      ],
      edge_cases: ['Empty list', 'One word', 'The same word repeated', 'Empty string words', 'No two words are anagrams'],
      constraints: 'Words contain only lowercase a–z and may be empty or repeated. Let n be the number of words and k the maximum word length.',
      checks_vi: ['Key giống nhau cho các anagram và hashable', 'Giữ thứ tự theo đề', 'Không thay đổi input', 'Phân tích time theo n và k'],
    },
    source_keys: ['python_data', 'rag', 'http'],
    reference_sources: [
      { title: 'Python — Sorting HOW TO', url: 'https://docs.python.org/3/howto/sorting.html' },
      { title: 'Python — Data structures', url: 'https://docs.python.org/3/tutorial/datastructures.html' },
      { title: 'MDN — HTTP methods', url: 'https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Methods' },
      { title: 'Hugging Face — RAG', url: 'https://huggingface.co/docs/transformers/model_doc/rag' },
    ],
  },
};

export default [
  {
    day: 10,
    steps: [
      {
        id: 'd10-review',
        slot: 'review',
        phase: 'algorithms',
        kind: 'text',
        minutes: 3,
        title_vi: 'Ôn nhanh nội dung Day 9, 7 và 3',
        prompt_en:
          'In your linked-list reversal, which reference must you save before changing a node\'s next, and why? Then say which value your Two Sum dictionary maps to which.',
        rubric: 'formative',
        review_of: [9, 7, 3],
        private: {
          key_points: ['Save current.next before overwriting it; otherwise the rest of the list becomes unreachable.', 'Two Sum dict maps a value seen so far → its index.'],
          common_mistakes: ['Mapping index → value in Two Sum.'],
          hints: ['Sau khi đổi current.next, bạn tới node kế tiếp bằng cách nào?', 'Bạn tra cứu theo giá trị hay theo index?', 'Hai câu.'],
          solution: {
            answer_en:
              'I must save current.next in a temporary variable before pointing current.next back to the previous node, because otherwise I lose the only way to reach the rest of the list. In Two Sum, my dictionary maps each value I have seen to its index, so I can look up the complement by value.',
            explanation_vi: 'Lưu tham chiếu trước khi đổi; dict value → index.',
          },
        },
      },
      {
        id: 'd10-concept',
        slot: 'concept',
        phase: 'algorithms',
        kind: 'text',
        minutes: 7,
        title_vi: 'Base case và call stack',
        prompt_en:
          'Consider:\n\n```python\ndef count_down(n):\n    if n == 0:\n        return\n    print(n)\n    count_down(n - 1)\n```\n\n(1) What does `count_down(3)` print? (2) What happens if the `if n == 0: return` lines are removed? (3) How many calls are on the call stack at the deepest point of `count_down(3)`?',
        rubric: 'formative',
        lesson_vi: `**Recursion = giải bài toán bằng chính nó trên dữ liệu nhỏ hơn**

\`\`\`python
def total(values: list[int]) -> int:
    if not values:              # base case: không cần gọi tiếp
        return 0
    return values[0] + total(values[1:])   # bài toán con nhỏ hơn
\`\`\`

- **Base case** phải luôn đạt được; mỗi lần gọi phải tiến gần base case.
- Mỗi lần gọi chưa kết thúc chiếm một ô trên **call stack** → bộ nhớ phụ tỉ lệ với **độ sâu** lời gọi.
- Python giới hạn độ sâu (~1000) → quá sâu sẽ \`RecursionError\`.

**Binary tree**: mỗi node có tối đa hai con \`left\`, \`right\`. Cây rỗng là \`None\`. Vẽ cây ba node để theo dõi đường gọi; chưa cần học preorder/inorder/postorder hay BST trong buổi này.`,
        private: {
          key_points: ['Prints 3, 2, 1 on separate lines.', 'Without the base case it never stops: prints 0, -1, ... until RecursionError.', 'At the deepest point there are 4 active calls: n = 3, 2, 1, 0.'],
          common_mistakes: ['Including 0 in the printed output.', 'Saying 3 calls.'],
          hints: ['Theo dõi từng lời gọi: n = 3, rồi 2...', 'Điều gì dừng chuỗi gọi lại?', 'Đếm các lời gọi chưa return khi n = 0 đang chạy.'],
          solution: {
            answer_en:
              '(1) It prints 3, 2 and 1, each on its own line. (2) Without the base case it never stops: it would print 0, -1, -2 and so on until Python raises a RecursionError. (3) Four calls are active at the deepest point: count_down(3), count_down(2), count_down(1) and count_down(0).',
            explanation_vi: 'Base case và độ sâu call stack.',
          },
        },
      },
      {
        id: 'd10-code',
        slot: 'code',
        phase: 'algorithms',
        kind: 'code',
        minutes: 20,
        from: 'exercise',
        title_vi: 'Bài coding độ sâu cây',
        rubric: 'algorithms',
        counts: true,
        starter_prefix:
          'class TreeNode:\n    def __init__(self, left: "TreeNode | None" = None, right: "TreeNode | None" = None):\n        self.left = left\n        self.right = right\n\n',
        private: {
          answer_bearing_checks: [],
          key_points: [
            'Base case: an empty tree (None) has depth 0.',
            'Recursive case: 1 + max(depth of left subtree, depth of right subtree).',
            'Counts nodes, not edges; works for skewed trees.',
            'Time O(n) (each node visited once); auxiliary space O(h) for the call stack, h = height (O(n) for a skewed tree, O(log n) for a balanced one).',
          ],
          common_mistakes: ['Returning 1 for None (off by one).', 'Only following the left child.', 'Saying the space is O(1).'],
          hints: [
            'Nếu bạn đã biết độ sâu của cây con trái và cây con phải, độ sâu của cả cây là bao nhiêu?',
            'Cây rỗng là trường hợp nhỏ nhất. Độ sâu của nó là bao nhiêu theo định nghĩa đề?',
            'Nếu root là None thì trả 0 → ngược lại trả 1 + max(gọi lại với left, gọi lại với right).',
          ],
          solution: {
            code: 'def max_depth(root: TreeNode | None) -> int:\n    if root is None:\n        return 0\n    return 1 + max(max_depth(root.left), max_depth(root.right))',
            explanation_vi: 'Bài toán con: độ sâu hai cây con. Base case None → 0 nên một node lá có độ sâu 1 (đếm node). Time O(n), call stack O(h).',
          },
          reference_tests:
            'class TreeNode:\n    def __init__(self, left=None, right=None):\n        self.left = left\n        self.right = right\nassert max_depth(None) == 0\nassert max_depth(TreeNode()) == 1\nassert max_depth(TreeNode(TreeNode(), TreeNode())) == 2\nassert max_depth(TreeNode(TreeNode(TreeNode(TreeNode())))) == 4\nassert max_depth(TreeNode(TreeNode(), TreeNode(None, TreeNode()))) == 3',
        },
      },
      {
        id: 'd10-ai',
        slot: 'ai',
        phase: 'ai',
        kind: 'text',
        minutes: 15,
        from: 'ai',
        title_vi: 'Token, embedding, pretraining và fine-tuning',
        rubric: 'ai',
        counts: true,
        lesson_vi: `**Từ văn bản đến con số**

- **Token**: mảnh văn bản mà mô hình xử lý — có thể là một từ, một phần từ hoặc dấu câu. "unbelievable" có thể thành "un", "believ", "able". Token ≠ từ.
- **Embedding**: vector số biểu diễn một token (hoặc câu); nghĩa gần nhau → vector gần nhau.
- **Attention** (ý tưởng, bổ sung từ mục ưu tiên của lộ trình): khi xử lý một token, mô hình tính mức "chú ý" tới các token khác trong ngữ cảnh để quyết định thông tin nào quan trọng.

**Hai cách đưa kiến thức mới vào hệ thống**
- **Pretraining**: học từ lượng văn bản rất lớn → tham số chứa kiến thức chung.
- **Fine-tuning**: huấn luyện thêm trên dữ liệu riêng → **thay đổi tham số**; tốn công chuẩn bị dữ liệu, cần huấn luyện lại khi dữ liệu đổi.
- **Thêm ngữ cảnh trong prompt** (ví dụ RAG): **không đổi tham số**; thông tin chỉ có tác dụng trong lần gọi đó, cập nhật dễ, nhưng bị giới hạn độ dài ngữ cảnh.`,
        private: {
          key_points: [
            'Fine-tuning updates model parameters with additional training data; the change persists for all future calls.',
            'Prompt context does not change parameters; information applies only to that request, at inference time.',
            'Trade-offs: fine-tuning suits consistent style/format/task behaviour and needs data and retraining; context suits frequently changing or citable facts and is limited by context length.',
          ],
          common_mistakes: ['Saying fine-tuning is just a longer prompt.', 'Saying prompt context permanently teaches the model.'],
          hints: ['Câu hỏi then chốt: tham số của mô hình có thay đổi không?', 'Thông tin được đưa vào lúc nào — lúc huấn luyện hay lúc gọi mô hình?', 'Khung: cơ chế của mỗi cách → thời điểm đưa thông tin → tính bền vững → khi nào chọn cách nào.'],
          solution: {
            answer_en:
              'Fine-tuning trains the model further on new examples, so its parameters change and the new behaviour applies to every later request. Giving additional context in a prompt leaves the parameters unchanged; the model only uses that information during that single call. So fine-tuning is useful for teaching a consistent task, style or format, but needs training data and retraining when things change. Context, for example retrieved documents, is better for facts that change often or must be cited, but it is limited by the context window.',
            explanation_vi: 'Thay đổi tham số vs ngữ cảnh lúc gọi.',
          },
        },
      },
      {
        id: 'd10-se',
        slot: 'se',
        phase: 'se',
        kind: 'text',
        minutes: 10,
        from: 'se',
        title_vi: 'Iterator và generator',
        rubric: 'se',
        counts: true,
        sources_extra: ['python_control'],
        lesson_vi: `**Iterable, iterator, generator**

- *Iterable*: thứ có thể đưa vào \`for\` (list, str, file...).
- *Iterator*: đối tượng trả phần tử tiếp theo bằng \`next()\`, nhớ vị trí hiện tại.
- *Generator*: hàm có \`yield\`, tạo iterator **lười** — chỉ tính phần tử khi được hỏi.

\`\`\`python
def read_valid_rows(path: str):
    with open(path) as f:
        for line in f:
            if line.strip():
                yield line.rstrip("\\n")

for row in read_valid_rows("events.csv"):
    process(row)     # chỉ một dòng nằm trong bộ nhớ tại một thời điểm
\`\`\`

Giới hạn: generator chỉ duyệt được **một lần**; nếu bạn \`list(...)\` toàn bộ thì mất lợi ích bộ nhớ.`,
        private: {
          key_points: ['Produces records lazily, one at a time, so memory stays roughly constant instead of loading everything.', 'Can start processing before all data is read; composes into pipelines.', 'Limitations: single pass, no random access; collecting into a list removes the memory benefit.'],
          common_mistakes: ['Claiming generators make code faster in all cases or save all memory.'],
          hints: ['Nếu có 50 triệu bản ghi, tạo cả list một lúc thì sao?', 'yield trả một phần tử rồi tạm dừng hàm.', 'Khung: lợi ích bộ nhớ → xử lý dần → một giới hạn.'],
          solution: {
            answer_en:
              'A generator yields records one at a time, only when the loop asks for the next one, so I do not need to load millions of records into memory at once. Processing can also start immediately, and generators can be chained into a pipeline, for example read, filter, then transform. The limitation is that it can be consumed only once and does not support indexing; if I convert it to a list, I lose the memory benefit.',
            explanation_vi: 'Lazy iteration; không hứa tiết kiệm mọi bộ nhớ.',
          },
        },
      },
      {
        id: 'd10-en',
        slot: 'english',
        phase: 'english',
        kind: 'text',
        minutes: 5,
        from: 'english',
        title_vi: 'English và checkpoint',
        rubric: 'english',
        counts: true,
        private: {
          key_points: ['States the base case (None → 0) and argues each call is on a strictly smaller subtree, so calls reach None eventually in a finite tree.'],
          common_mistakes: ['Not explaining why calls stop.'],
          hints: ['Base case là gì?', 'Mỗi lời gọi lại xử lý cây lớn hơn hay nhỏ hơn?', '"My base case is ... Each recursive call ... so eventually ..."'],
          solution: {
            answer_en:
              'My base case is an empty tree: when the node is None, the function returns 0 without calling itself. Every recursive call receives a child, which is a strictly smaller subtree, and the tree is finite, so each path eventually reaches None and the calls stop.',
            explanation_vi: 'Base case + tiến về base case.',
          },
        },
      },
    ],
  },

  {
    day: 11,
    steps: [
      {
        id: 'd11-review',
        slot: 'review',
        phase: 'algorithms',
        kind: 'text',
        minutes: 3,
        title_vi: 'Ôn nhanh nội dung Day 10, 8 và 4',
        prompt_en:
          'What is the auxiliary space of your max_depth function for a completely skewed tree with n nodes, and why? Then explain why your sliding-window solution reads each element only a constant number of times.',
        rubric: 'formative',
        review_of: [10, 8, 4],
        private: {
          key_points: ['O(n) for a skewed tree: the call stack holds one frame per level.', 'Each element is added once when entering and subtracted once when leaving the window.'],
          common_mistakes: ['O(1) space for recursion.'],
          hints: ['Call stack sâu bao nhiêu với cây lệch hoàn toàn?', 'Mỗi phần tử vào và ra cửa sổ mấy lần?', 'Hai câu.'],
          solution: {
            answer_en:
              'For a skewed tree the recursion goes n levels deep, and each unfinished call keeps a frame on the call stack, so the auxiliary space is O(n). In the sliding window, each element is added once when it enters and subtracted once when it leaves, so it is touched a constant number of times.',
            explanation_vi: 'Call stack theo chiều cao; mỗi phần tử vào/ra một lần.',
          },
        },
      },
      {
        id: 'd11-concept',
        slot: 'concept',
        phase: 'algorithms',
        kind: 'text',
        minutes: 7,
        title_vi: 'Sắp xếp và gom nhóm bằng dict',
        prompt_en:
          'Answer briefly: (1) What does `sorted(["pear", "fig", "apple"], key=len)` return, and does it change the original list? (2) Give two different ways to check whether two words contain exactly the same letters, with the time complexity of each for words of length k. (3) Why can a tuple be a dictionary key but a list cannot?',
        rubric: 'formative',
        private: {
          key_points: [
            '["fig", "pear", "apple"]; sorted returns a new list and leaves the original unchanged.',
            'Compare sorted(a) == sorted(b): O(k log k); or count characters with a dict and compare counts: O(k).',
            'Dict keys must be hashable; tuples are immutable and hashable, lists are mutable and unhashable.',
          ],
          common_mistakes: ['Saying sorted modifies the list.', 'Confusing .sort() (returns None) with sorted().'],
          hints: ['key=len sắp theo độ dài từ. sorted tạo list mới hay sửa list cũ?', 'Một cách dùng sắp xếp ký tự, một cách dùng đếm ký tự (Day 1).', 'Key của dict cần tính chất gì? List có thay đổi được không?'],
          solution: {
            answer_en:
              '(1) It returns ["fig", "pear", "apple"], ordered by length, as a new list; the original list is unchanged. (2) I can compare the sorted letters, sorted(a) == sorted(b), which is O(k log k), or count each letter with a dictionary and compare the counts, which is O(k). (3) Dictionary keys must be hashable. A tuple is immutable, so its hash never changes, while a list can change after insertion, so Python does not allow it as a key.',
            explanation_vi: 'sorted() tạo list mới; hai cách kiểm tra anagram; key phải hashable.',
          },
        },
      },
      {
        id: 'd11-code',
        slot: 'code',
        phase: 'algorithms',
        kind: 'code',
        minutes: 20,
        from: 'exercise',
        title_vi: 'Bài coding gom nhóm anagram',
        rubric: 'algorithms',
        counts: true,
        variant_rule_vi:
          'Đề của ngày là Group Anagrams (mức medium). Nếu các bài core trước còn yếu, bạn có thể chọn một biến thể core thay thế. Chỉ làm một bài.',
        variants: ['default', 'cv-first-repeat', 'cv-pair-difference', 'cv-reverse-in-place', 'cv-backspace', 'cv-insert-position', 'cv-window-count'],
        private: {
          answer_bearing_checks: [0],
          key_points: [
            'Builds a key that is identical for anagrams: "".join(sorted(word)) or a tuple of 26 letter counts.',
            'Uses a dict key -> list of words, appending each word in input order; returns list(groups.values()) (dict insertion order gives groups by first appearance).',
            'Handles empty input (returns []), empty strings, repeated identical words; does not modify the input.',
            'Time O(n · k log k) with sorting (or O(n · k) with counts), space O(n · k), where n is the number of words and k the maximum length.',
          ],
          common_mistakes: [
            'Using sorted(word) (a list) directly as a dict key → TypeError: unhashable.',
            'Comparing every pair of words (O(n² · k log k)) without mentioning the cost.',
            'Sorting the input or returning groups in an arbitrary order without explanation.',
          ],
          hints: [
            'Hai từ là anagram của nhau thì chúng có chung "dấu hiệu" gì mà một từ không phải anagram sẽ không có?',
            'Dùng một dict: key là dấu hiệu chung đó (phải hashable: chuỗi hoặc tuple), value là list các từ cùng nhóm.',
            'groups = {} → với mỗi word: key = "".join(sorted(word)) → groups.setdefault(key, []).append(word) → return list(groups.values()).',
          ],
          solution: {
            code: 'def group_anagrams(words: list[str]) -> list[list[str]]:\n    groups: dict[str, list[str]] = {}\n    for word in words:\n        key = "".join(sorted(word))\n        groups.setdefault(key, []).append(word)\n    return list(groups.values())',
            explanation_vi:
              'Hai từ là anagram khi và chỉ khi các chữ cái sắp xếp lại giống nhau, nên "".join(sorted(word)) là key chung (chuỗi nên hashable). Dict giữ thứ tự chèn nên các nhóm theo thứ tự xuất hiện đầu tiên, từ trong nhóm theo thứ tự input. Time O(n·k log k), space O(n·k). Dùng tuple đếm 26 chữ cái thì O(n·k).',
          },
          reference_tests:
            "assert group_anagrams(['tea', 'eat', 'tan', 'ate', 'nat', 'bat']) == [['tea', 'eat', 'ate'], ['tan', 'nat'], ['bat']]\nassert group_anagrams([]) == []\nassert group_anagrams(['a']) == [['a']]\nassert group_anagrams(['', '']) == [['', '']]\nassert group_anagrams(['ab', 'ba', 'ab']) == [['ab', 'ba', 'ab']]\nassert group_anagrams(['abc', 'def']) == [['abc'], ['def']]\nsrc = ['ba', 'ab']\ngroup_anagrams(src)\nassert src == ['ba', 'ab']",
        },
      },
      {
        id: 'd11-ai',
        slot: 'ai',
        phase: 'ai',
        kind: 'text',
        minutes: 15,
        from: 'ai',
        title_vi: 'RAG pipeline, retrieval và generation',
        rubric: 'ai',
        counts: true,
        lesson_vi: `**RAG (Retrieval-Augmented Generation) theo từng bước**

1. Chuẩn bị: chia tài liệu thành đoạn (chunk), tạo embedding, lưu vào chỉ mục.
2. **Retrieval**: câu hỏi → tìm các đoạn liên quan nhất.
3. Đưa các đoạn đó vào prompt làm **ngữ cảnh**.
4. **Generation**: mô hình viết câu trả lời dựa trên ngữ cảnh (**grounding**), lý tưởng là kèm trích dẫn.

**Khi trả lời sai, lỗi nằm ở đâu?**
- Đoạn đúng **không** nằm trong ngữ cảnh → lỗi retrieval (chunking, embedding, truy vấn, top-k).
- Đoạn đúng **có** trong ngữ cảnh nhưng câu trả lời vẫn sai/bịa → lỗi generation (prompt, mô hình diễn giải sai, ngữ cảnh mâu thuẫn).

**Đánh giá**: bộ câu hỏi có đáp án và nguồn đã biết; đo retrieval (đoạn đúng có được lấy?) và generation (câu trả lời có đúng và bám nguồn?); thêm câu hỏi **không có** đáp án trong tài liệu để kiểm tra mô hình biết nói "không tìm thấy".`,
        private: {
          key_points: [
            'Inspect the retrieved chunks for the failing question: if the correct passage is missing, it is a retrieval problem.',
            'If the correct passage was retrieved but the answer contradicts or ignores it, it is a generation/grounding problem.',
            'Builds a labelled evaluation set to measure retrieval (recall@k) and answer faithfulness separately; includes unanswerable questions.',
          ],
          common_mistakes: ['Blaming the model without checking the retrieved context.', 'Suggesting fine-tuning first.'],
          hints: ['Bằng chứng nằm ở đâu? Bạn có thể xem chính xác những đoạn nào đã được đưa vào prompt không?', 'Có hai trường hợp: đoạn đúng vắng mặt, hoặc có mặt nhưng bị dùng sai.', 'Khung: log ngữ cảnh → kiểm tra đoạn đúng có mặt không → phân loại lỗi → đo riêng retrieval và generation trên bộ câu hỏi có nguồn.'],
          solution: {
            answer_en:
              'I would log the exact chunks that were retrieved and put into the prompt for that question. If the passage containing the correct answer is not among them, it is a retrieval problem, and I would look at chunking, the embedding model, the query or the number of chunks retrieved. If the right passage was there but the answer ignored or contradicted it, it is a generation or grounding problem, and I would look at the prompt, ask for citations, or check for conflicting context. To measure this systematically, I would build a set of questions with known source passages and evaluate retrieval and answer faithfulness separately, including questions the documents cannot answer.',
            explanation_vi: 'Phân biệt bằng ngữ cảnh đã truy xuất.',
          },
        },
      },
      {
        id: 'd11-se',
        slot: 'se',
        phase: 'se',
        kind: 'text',
        minutes: 10,
        from: 'se',
        title_vi: 'REST và HTTP',
        rubric: 'se',
        counts: true,
        lesson_vi: `**Request và response**

\`\`\`text
POST /orders            body: {"product_id": 7, "quantity": 2}
→ 201 Created           body: {"id": 351, ...}

GET /orders/999
→ 404 Not Found         body: {"error": {"code": "order_not_found", "message": "..."}}
\`\`\`

- **Method**: GET đọc, POST tạo, PUT/PATCH cập nhật, DELETE xóa.
- **Status code**: 2xx thành công, 4xx lỗi phía client, 5xx lỗi phía server.
- 400 Bad Request (hoặc 422) cho body sai định dạng/không hợp lệ; 404 khi tài nguyên không tồn tại.
- **Validate input** ở biên hệ thống và trả lỗi theo **một định dạng nhất quán** để client xử lý được.`,
        private: {
          key_points: ['Missing resource: 404 Not Found.', 'Invalid body: 400 Bad Request (or 422 Unprocessable Content) with details of which fields are wrong.', 'Consistent machine-readable error format (code, message, field details); no internal stack traces.'],
          common_mistakes: ['Using 500 for invalid input.', 'Returning 200 with an error message.'],
          hints: ['Lỗi thuộc phía client hay server? Nhóm status nào?', 'Một trường hợp là "không có tài nguyên", một trường hợp là "dữ liệu gửi lên sai".', 'Khung: status cho mỗi trường hợp → nội dung body lỗi → định dạng nhất quán.'],
          solution: {
            answer_en:
              'For a missing resource, for example GET /orders/999 when that order does not exist, the API should return 404 Not Found. For an invalid request body, such as a missing field or a negative quantity, it should return 400 Bad Request, or 422, with details about which fields failed validation. Both should use the same error format, for example an error code and a human-readable message, so clients can handle them consistently, and neither should expose internal stack traces.',
            explanation_vi: '404 vs 400/422; hợp đồng lỗi nhất quán.',
          },
        },
      },
      {
        id: 'd11-en',
        slot: 'english',
        phase: 'english',
        kind: 'text',
        minutes: 5,
        from: 'english',
        title_vi: 'English và checkpoint',
        rubric: 'english',
        counts: true,
        private: {
          key_points: ['Explains that anagrams have the same letters with the same counts, so sorting the letters produces the same string; mentions the O(k log k) cost per word (or the counting alternative).'],
          common_mistakes: ['Saying the words are "similar" without explaining why the key is identical.'],
          hints: ['Anagram có cùng những chữ cái và cùng số lần.', 'Sắp xếp các chữ cái thì thứ tự ban đầu còn quan trọng không?', '"Two anagrams contain ... so after sorting ... Sorting a word of length k costs ..."'],
          solution: {
            answer_en:
              'Two anagrams contain exactly the same letters with the same counts; only the order differs. Sorting the letters removes the order, so both words become the same string, for example "eat" and "tea" both become "aet". Sorting a word of length k costs O(k log k), so for n words the total is O(n · k log k).',
            explanation_vi: 'Giải thích vì sao key giống nhau và chi phí.',
          },
        },
      },
    ],
  },

  {
    day: 12,
    steps: [
      {
        id: 'd12-review',
        slot: 'review',
        phase: 'algorithms',
        kind: 'text',
        minutes: 3,
        title_vi: 'Ôn nhanh nội dung Day 11, 9 và 5',
        prompt_en:
          'In your group_anagrams solution (or the core variant you chose), what is the dictionary key and why must it be a string or tuple rather than a list? Then name the edge case that most often breaks a stack-based bracket check.',
        rubric: 'formative',
        review_of: [11, 9, 5],
        private: {
          key_points: ['Key = the sorted letters joined into a string (or a tuple of counts); dict keys must be hashable and a list is mutable/unhashable.', 'A closing bracket when the stack is empty (or leftover openers at the end).'],
          common_mistakes: [],
          hints: ['Key nào giống nhau cho "eat" và "tea"?', 'Pop từ stack rỗng thì sao?', 'Hai câu.'],
          solution: {
            answer_en:
              'My key is the word\'s letters sorted and joined into a string, so all anagrams share it; it must be a string or tuple because dictionary keys have to be hashable and a list is mutable. For bracket checking, the edge case that most often breaks it is a closing bracket when the stack is empty, such as ")(".',
            explanation_vi: 'Key hashable; stack rỗng.',
          },
        },
      },
      {
        id: 'd12-concept',
        slot: 'concept',
        phase: 'algorithms',
        kind: 'text',
        minutes: 7,
        title_vi: 'Chọn pattern yếu nhất và nhắc lại một ý',
        prompt_en:
          'Name the pattern for which you needed the most hints so far (check your history). Without code, explain its key idea in two or three sentences, including the state it keeps and its time complexity.',
        rubric: 'formative',
        lesson_vi: `**Trước mock, sửa đúng chỗ yếu nhất.**

Bảng nhắc nhanh các pattern đã học:

| Pattern | Trạng thái cần giữ | Time thường gặp |
|---|---|---|
| Frequency map | dict giá trị → số lần | O(n) |
| Set membership | set đã gặp | O(n) |
| Hash map lookup | dict giá trị → index | O(n) |
| Two pointers | left, right | O(n) |
| Stack | phần tử đang chờ xử lý | O(n) |
| Binary search | khoảng [left, right] | O(log n) |
| Fixed window | tổng/trạng thái cửa sổ | O(n) |

Không tự thêm heap/greedy hay chủ đề mới chỉ vì đã đến Day 12.`,
        private: {
          key_points: ['Names a pattern backed by evidence from the history.', 'Explains the key idea, the state kept and the complexity correctly.'],
          common_mistakes: ['Choosing a pattern never attempted.'],
          hints: ['Mở Lịch sử: bài nào ghi nhiều gợi ý nhất?', 'Pattern đó giữ trạng thái gì trong lúc duyệt?', '"The pattern I struggled with is ... It keeps ... so that ... It runs in ..."'],
          solution: {
            answer_en:
              'Example: The pattern I struggled with is the hash map lookup in Two Sum. While scanning the list, it keeps a dictionary from each value seen so far to its index, so for every new number it can check in constant time whether the needed partner already appeared. Overall it runs in O(n) time and uses O(n) extra space.',
            explanation_vi: 'Ý chính + trạng thái + độ phức tạp.',
          },
        },
      },
      {
        id: 'd12-code',
        slot: 'code',
        phase: 'algorithms',
        kind: 'code',
        minutes: 20,
        from: 'exercise',
        title_vi: 'Bài coding biến thể độc lập',
        rubric: 'algorithms',
        counts: true,
        variant_rule_vi:
          'Mặc định: làm lại một biến thể bài core yếu nhất theo nhật ký. Đề "Keep the first occurrence" chỉ dùng khi cần một bài mới cùng nền tảng list/set. DP (Count short routes) là phần mở rộng tùy chọn, chỉ khi không còn lỗi core nghiêm trọng. Chỉ làm một bài.',
        variants: ['cv-first-repeat', 'cv-pair-difference', 'cv-reverse-in-place', 'cv-backspace', 'cv-insert-position', 'cv-window-count', 'default', 'd12-code-dp'],
        private: {
          answer_bearing_checks: [],
          key_points: [
            'Keeps a set of IDs already added and a result list; appends an ID only the first time it is seen.',
            'Preserves first-appearance order; does not sort or modify the input.',
            'O(n) average time thanks to O(1) set membership (a list membership check would make it O(n^2)); O(n) space.',
          ],
          common_mistakes: ['Using list(set(ids)) (loses order).', 'Checking membership in the result list (O(n^2)) without noting the cost.'],
          hints: [
            'Khi gặp một ID, bạn cần biết điều gì để quyết định có thêm nó vào kết quả không?',
            'Một list kết quả để giữ thứ tự và một set để kiểm tra "đã thêm chưa" nhanh.',
            'Duyệt ids → nếu id chưa trong set: thêm vào set và append vào kết quả → trả kết quả.',
          ],
          solution: {
            code: 'def unique_in_order(ids: list[int]) -> list[int]:\n    seen: set[int] = set()\n    result: list[int] = []\n    for event_id in ids:\n        if event_id not in seen:\n            seen.add(event_id)\n            result.append(event_id)\n    return result',
            explanation_vi: 'List giữ thứ tự, set cho membership O(1) trung bình. Nếu kiểm tra "in result" thì mỗi lần là O(n) → tổng O(n²).',
          },
          reference_tests:
            'assert unique_in_order([7, 3, 7, 2, 3, 9]) == [7, 3, 2, 9]\nassert unique_in_order([]) == []\nassert unique_in_order([4, 4, 4]) == [4]\nassert unique_in_order([1, 2, 3]) == [1, 2, 3]\nassert unique_in_order([-1, -2, -1]) == [-1, -2]\nsrc = [2, 2, 1]\nunique_in_order(src)\nassert src == [2, 2, 1]',
        },
      },
      {
        id: 'd12-ai',
        slot: 'ai',
        phase: 'ai',
        kind: 'text',
        minutes: 15,
        from: 'ai',
        title_vi: 'Đánh giá AI/RAG và phân tích lỗi',
        rubric: 'ai',
        counts: true,
        lesson_vi: `**Một quy trình xuyên suốt: dữ liệu → mô hình → metric → vận hành**

1. **Baseline** trước: ví dụ trợ lý chỉ trả về đoạn tài liệu khớp từ khóa nhất.
2. **Bộ đánh giá**: câu hỏi thật của người dùng + đáp án + đoạn nguồn; thêm câu hỏi mà tài liệu **không** trả lời được.
3. **Phân tích lỗi** theo bằng chứng, từng tầng:
   - Câu hỏi/dữ liệu vào có khác với lúc xây hệ thống không?
   - Tài liệu truy xuất có đúng không?
   - Câu trả lời có bám nguồn (faithful) không, có trích dẫn đúng không?
4. **Monitoring** khi chạy thật: tỉ lệ "không tìm thấy", phản hồi người dùng, mẫu câu trả lời để kiểm tra định kỳ.

RAG **giảm** nhưng không bảo đảm hết hallucination.`,
        private: {
          key_points: [
            'Build an evaluation set of real questions with reference answers and source passages, including questions whose answer is not in the documents.',
            'Measure retrieval (correct passage retrieved?) and answer quality (correct, faithful to sources, correct citation) separately; measure abstention on unanswerable questions (should say not found).',
            'Use human review or a rubric for a sample; track error types; monitor after deployment.',
          ],
          common_mistakes: ['Measuring only fluency or user satisfaction.', 'Ignoring unanswerable questions.'],
          hints: ['Bạn cần những câu hỏi mà bạn *biết trước* đáp án và nguồn.', 'Làm sao kiểm tra "biết khi nào không có đáp án"?', 'Khung: bộ câu hỏi có nguồn + câu hỏi không có đáp án → đo retrieval, độ đúng, độ bám nguồn, tỉ lệ từ chối đúng → phân loại lỗi → theo dõi khi chạy thật.'],
          solution: {
            answer_en:
              'I would build an evaluation set of realistic questions with reference answers and the passages that support them, plus questions that the documents cannot answer. For each answer I would check three things separately: whether retrieval found the right passages, whether the answer is correct and supported by the cited sources, and, for unanswerable questions, whether the assistant clearly says it could not find the answer instead of inventing one. I would review a sample manually with a rubric, group the failures by type, and keep monitoring after release, because RAG reduces hallucinations but does not eliminate them.',
            explanation_vi: 'Có nguồn + không có đáp án + tách loại lỗi.',
          },
        },
      },
      {
        id: 'd12-se',
        slot: 'se',
        phase: 'se',
        kind: 'text',
        minutes: 10,
        from: 'se',
        title_vi: 'SQL cơ bản và JOIN',
        rubric: 'se',
        counts: true,
        lesson_vi: `**SELECT, WHERE, JOIN**

\`\`\`sql
-- customers(id, name), orders(id, customer_id, total)
SELECT c.name, o.total
FROM customers AS c
JOIN orders AS o ON o.customer_id = c.id
WHERE o.total > 100;
\`\`\`

- \`JOIN ... ON\` ghép mỗi dòng bên trái với **mọi** dòng bên phải thỏa điều kiện.
- Quan hệ **một–nhiều**: một khách có 3 đơn → khách xuất hiện 3 lần. Đó là đúng nếu bạn muốn từng đơn, nhưng sai nếu bạn đang đếm khách.
- Điều kiện ON thiếu hoặc sai cột → nhân bản dòng ngoài ý muốn.
- **Index** trên cột dùng để ghép/lọc (ví dụ \`orders.customer_id\`) giúp truy vấn nhanh hơn; mục đích là tránh quét toàn bảng.`,
        private: {
          key_points: ['A JOIN combines rows from two tables where the join condition matches.', 'Checks the relationship cardinality (one-to-many, many-to-many) and the ON condition/keys; duplicates arise when one row matches several rows.', 'Verifies with counts before/after, uses aggregation or DISTINCT deliberately, or joins on a unique key.'],
          common_mistakes: ['Only reciting syntax.', 'Using DISTINCT blindly to hide a wrong join.'],
          hints: ['Một khách có nhiều đơn thì kết quả JOIN có bao nhiêu dòng cho khách đó?', 'Bạn kiểm tra quan hệ giữa hai bảng và điều kiện ghép như thế nào?', 'Khung: JOIN làm gì → khi nào sinh trùng (một–nhiều, ON sai) → cách kiểm tra (đếm dòng, khóa duy nhất) → cách xử lý có chủ đích.'],
          solution: {
            answer_en:
              'A JOIN combines rows from two tables whenever the join condition matches, for example each order with its customer. Unexpected duplicates appear when a row on one side matches several rows on the other, such as a customer with many orders or a many-to-many relationship, or when the ON condition is incomplete. I would check the relationship between the tables, make sure I join on the right key columns, compare row counts before and after the join, and aggregate deliberately if I need one row per customer, rather than hiding the problem with DISTINCT.',
            explanation_vi: 'Quan hệ dữ liệu và điều kiện ghép.',
          },
        },
      },
      {
        id: 'd12-en',
        slot: 'english',
        phase: 'english',
        kind: 'text',
        minutes: 5,
        from: 'english',
        title_vi: 'English và chuẩn bị mock',
        rubric: 'english',
        counts: true,
        prompt_suffix_en: ' Then list your two priorities for the mock interviews: one about coding and one about AI.',
        private: {
          key_points: ['Explains one concrete trade-off (e.g., extra memory for faster lookup; more retrieved chunks vs noise and cost).', 'Lists two mock priorities, one coding and one AI.'],
          common_mistakes: ['Naming a trade-off without both sides.'],
          hints: ['Một trade-off luôn có "được" và "mất".', 'Ví dụ: dùng set tốn bộ nhớ nhưng nhanh hơn.', '"I chose ... which gives ... but costs ... My mock priorities are ... and ..."'],
          solution: {
            answer_en:
              'In unique_in_order I use an extra set, which costs O(n) memory, but it makes each membership check constant time on average, so the whole function is O(n) instead of O(n squared). My mock priorities are, for coding, testing edge cases before saying I am done, and for AI, explaining how I would prevent data leakage.',
            explanation_vi: 'Trade-off hai phía + hai ưu tiên.',
          },
        },
      },
    ],
  },
];
