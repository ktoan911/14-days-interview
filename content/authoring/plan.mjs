// Reading-only plan (learner request, 2026-12-15): no exercises or questions in
// the app. Every day has three lessons read in order — Algorithms (theory + one
// worked LeetCode Easy example), AI, Software Engineering — and both AI and SE
// appear every day. The lesson text lives in content/lessons/<step id>.md.

const lc = (id, title, slug) => ({ id, title, url: `https://leetcode.com/problems/${slug}/`, difficulty: 'Easy' });
const src = (title, url) => ({ title, url });

const PY_DATA = src('Python — Data structures', 'https://docs.python.org/3/tutorial/datastructures.html');
const PY_CLASSES = src('Python — Classes', 'https://docs.python.org/3/tutorial/classes.html');
const PY_SORTING = src('Python — Sorting techniques', 'https://docs.python.org/3/howto/sorting.html');
const PY_DEQUE = src('Python — collections.deque', 'https://docs.python.org/3/library/collections.html#collections.deque');
const PY_BISECT = src('Python — bisect', 'https://docs.python.org/3/library/bisect.html');
const PY_FUNCTOOLS = src('Python — functools.lru_cache', 'https://docs.python.org/3/library/functools.html#functools.lru_cache');
const PY_THREADING = src('Python — threading', 'https://docs.python.org/3/library/threading.html');
const PY_ASYNCIO = src('Python — asyncio', 'https://docs.python.org/3/library/asyncio.html');
const PY_SQLITE = src('Python — sqlite3', 'https://docs.python.org/3/library/sqlite3.html');
const PYTEST = src('pytest — Get started', 'https://docs.pytest.org/en/stable/getting-started.html');
const GIT_REC = src('Git — Recording changes', 'https://git-scm.com/book/en/v2/Git-Basics-Recording-Changes-to-the-Repository');
const GIT_BRANCH = src('Git — Branching and merging', 'https://git-scm.com/book/en/v2/Git-Branching-Basic-Branching-and-Merging');
const GIT_REBASE = src('Git — Rebasing', 'https://git-scm.com/book/en/v2/Git-Branching-Rebasing');
const PATTERNS = src('Refactoring.Guru — Design patterns', 'https://refactoring.guru/design-patterns');
const SOLID = src('Wikipedia — SOLID', 'https://en.wikipedia.org/wiki/SOLID');
const DNS = src('Cloudflare — What is DNS?', 'https://www.cloudflare.com/learning/dns/what-is-dns/');
const HTTP = src('MDN — HTTP methods', 'https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Methods');
const OWASP = src('OWASP Top 10', 'https://owasp.org/www-project-top-ten/');
const OAUTH = src('OAuth 2.0', 'https://oauth.net/2/');
const PG_JOIN = src('PostgreSQL — Joins', 'https://www.postgresql.org/docs/current/tutorial-join.html');
const PG_INDEX = src('PostgreSQL — Indexes', 'https://www.postgresql.org/docs/current/indexes.html');
const PG_TX = src('PostgreSQL — Transactions', 'https://www.postgresql.org/docs/current/tutorial-transactions.html');
const SYS_PRIMER = src('The System Design Primer', 'https://github.com/donnemartin/system-design-primer');
const ML_INTRO = src('Google — Introduction to ML', 'https://developers.google.com/machine-learning/intro-to-ml');
const ML_METRICS = src('Google — Classification metrics', 'https://developers.google.com/machine-learning/crash-course/classification/accuracy-precision-recall');
const ML_OVERFIT = src('Google — Overfitting', 'https://developers.google.com/machine-learning/crash-course/overfitting/overfitting');
const ML_LOGISTIC = src('Google — Logistic regression', 'https://developers.google.com/machine-learning/crash-course/logistic-regression');
const ML_GRADIENT = src('Google — Gradient descent', 'https://developers.google.com/machine-learning/crash-course/linear-regression/gradient-descent');
const ML_TREES = src('Google — Decision forests', 'https://developers.google.com/machine-learning/decision-forests');
const ML_NN = src('Google — Neural network layers', 'https://developers.google.com/machine-learning/crash-course/neural-networks/nodes-hidden-layers');
const ML_BACKPROP = src('Google — Backpropagation', 'https://developers.google.com/machine-learning/crash-course/neural-networks/backpropagation');
const ML_EMBED = src('Google — Embeddings', 'https://developers.google.com/machine-learning/crash-course/embeddings');
const RAG = src('Hugging Face — RAG', 'https://huggingface.co/docs/transformers/model_doc/rag');
const ATTENTION = src('Attention Is All You Need (paper)', 'https://arxiv.org/abs/1706.03762');
const MLOPS = src('Google Cloud — MLOps', 'https://cloud.google.com/architecture/mlops-continuous-delivery-and-automation-pipelines-in-machine-learning');

export const MINUTES = { algorithms: 25, ai: 20, se: 15 };

export default [
  {
    day: 1,
    title: 'Big O, dictionary và đếm tần suất',
    goal_vi: 'Hiểu Big O để so sánh hai cách giải; dùng dict để đếm. Nắm nền tảng ML: AI/ML/DL, supervised/unsupervised, regression/classification. Nắm 4 trụ cột OOP.',
    leetcode: lc(242, 'Valid Anagram', 'valid-anagram'),
    algo: { title_vi: 'Big O và đếm bằng dict', sources: [PY_DATA] },
    ai: { title_vi: 'AI, ML, DL và các loại bài toán', topics: ['AI, ML, DL', 'Supervised và unsupervised', 'Regression và classification'], sources: [ML_INTRO] },
    se: { title_vi: 'OOP: class, object và 4 trụ cột', topics: ['Class và object', 'Encapsulation', 'Abstraction', 'Inheritance', 'Polymorphism'], sources: [PY_CLASSES] },
  },
  {
    day: 2,
    title: 'Set và phát hiện phần tử trùng lặp',
    goal_vi: 'Dùng set để trả lời "đã gặp chưa?" trong O(1). Hiểu chia train/validation/test và data leakage. Làm việc với Git.',
    leetcode: lc(217, 'Contains Duplicate', 'contains-duplicate'),
    algo: { title_vi: 'Set, membership và dừng sớm', sources: [PY_DATA] },
    ai: { title_vi: 'Chia dữ liệu, overfitting và leakage', topics: ['Train, validation, test', 'Overfitting và underfitting', 'Data leakage'], sources: [ML_OVERFIT] },
    se: { title_vi: 'Git: commit, branch, merge, rebase', topics: ['Staging và commit', 'Branch', 'Merge và rebase', 'Pull request'], sources: [GIT_REC, GIT_BRANCH, GIT_REBASE] },
  },
  {
    day: 3,
    title: 'Hash map và Two Sum',
    goal_vi: 'Dùng dict tra "phần bù" để giảm O(n²) xuống O(n). Hiểu confusion matrix, precision, recall, F1. Hiểu SOLID.',
    leetcode: lc(1, 'Two Sum', 'two-sum'),
    algo: { title_vi: 'Hash map và ý tưởng phần bù', sources: [PY_DATA] },
    ai: { title_vi: 'Confusion matrix, precision, recall, F1', topics: ['Confusion matrix', 'False positive và false negative', 'Precision, recall, F1'], sources: [ML_METRICS] },
    se: { title_vi: 'Nguyên lý SOLID', topics: ['Single responsibility', 'Open/closed', 'Liskov substitution', 'Interface segregation', 'Dependency inversion'], sources: [SOLID] },
  },
  {
    day: 4,
    title: 'Two pointers và xử lý chuỗi',
    goal_vi: 'Dùng hai con trỏ từ hai đầu để kiểm tra chuỗi trong O(1) bộ nhớ phụ. Hiểu baseline, overfitting, regularization. Biết các design pattern phổ biến.',
    leetcode: lc(125, 'Valid Palindrome', 'valid-palindrome'),
    algo: { title_vi: 'Two pointers từ hai đầu', sources: [PY_DATA] },
    ai: { title_vi: 'Baseline, overfitting và regularization', topics: ['Baseline', 'Overfitting', 'Regularization'], sources: [ML_OVERFIT] },
    se: { title_vi: 'Design pattern phổ biến', topics: ['Singleton', 'Factory', 'Strategy', 'Observer', 'Adapter', 'Decorator'], sources: [PATTERNS] },
  },
  {
    day: 5,
    title: 'Stack, queue và kiểm tra dấu ngoặc',
    goal_vi: 'Hiểu LIFO/FIFO và khi nào dùng stack. Hiểu linear và logistic regression. Biết điều gì xảy ra khi gõ một URL.',
    leetcode: lc(20, 'Valid Parentheses', 'valid-parentheses'),
    algo: { title_vi: 'Stack, queue và deque', sources: [PY_DATA, PY_DEQUE] },
    ai: { title_vi: 'Linear và logistic regression', topics: ['Linear regression', 'Logistic regression', 'Loss function'], sources: [ML_LOGISTIC] },
    se: { title_vi: 'Networking: DNS, TCP/UDP, HTTPS', topics: ['DNS', 'TCP và UDP', 'TLS/HTTPS', 'Từ URL đến trang web'], sources: [DNS] },
  },
  {
    day: 6,
    title: 'Binary search và kiểm soát biên',
    goal_vi: 'Viết binary search đúng biên, giải thích O(log n). Hiểu gradient descent và learning rate. Phân biệt process, thread, concurrency.',
    leetcode: lc(704, 'Binary Search', 'binary-search'),
    algo: { title_vi: 'Binary search và điều kiện dừng', sources: [PY_BISECT] },
    ai: { title_vi: 'Gradient descent và learning rate', topics: ['Gradient', 'Gradient descent', 'Learning rate', 'Optimizer'], sources: [ML_GRADIENT] },
    se: { title_vi: 'Process, thread và concurrency', topics: ['Process và thread', 'Race condition và lock', 'Deadlock', 'GIL', 'asyncio'], sources: [PY_THREADING, PY_ASYNCIO] },
  },
  {
    day: 7,
    title: 'Duyệt một lần với trạng thái tốt nhất',
    goal_vi: 'Giữ "min/max tới hiện tại" để tìm cặp tốt nhất trong một lần duyệt. Hiểu decision tree, random forest, boosting. Viết code sạch.',
    leetcode: lc(121, 'Best Time to Buy and Sell Stock', 'best-time-to-buy-and-sell-stock'),
    algo: { title_vi: 'Một lần duyệt và giá trị tốt nhất tới hiện tại', sources: [PY_DATA] },
    ai: { title_vi: 'Decision tree, random forest, boosting', topics: ['Decision tree', 'Random forest', 'Gradient boosting'], sources: [ML_TREES] },
    se: { title_vi: 'Clean code và type hints', topics: ['Naming', 'Small functions', 'Type hints', 'Side effects'], sources: [GIT_REC] },
  },
  {
    day: 8,
    title: 'Sliding window cố định',
    goal_vi: 'Cập nhật tổng của cửa sổ thay vì tính lại. Hiểu neuron, forward pass, activation. Viết unit test tốt.',
    leetcode: lc(643, 'Maximum Average Subarray I', 'maximum-average-subarray-i'),
    algo: { title_vi: 'Sliding window kích thước cố định', sources: [PY_DATA] },
    ai: { title_vi: 'Neural network, forward pass, activation', topics: ['Neuron', 'Weights và bias', 'Forward pass', 'Activation'], sources: [ML_NN] },
    se: { title_vi: 'Unit test và edge cases', topics: ['Unit test', 'Arrange, act, assert', 'Boundary cases'], sources: [PYTEST] },
  },
  {
    day: 9,
    title: 'Linked list và đổi tham chiếu',
    goal_vi: 'Vẽ và đổi con trỏ next mà không làm mất danh sách. Hiểu backpropagation, batch, epoch. Chọn inheritance hay composition.',
    leetcode: lc(206, 'Reverse Linked List', 'reverse-linked-list'),
    algo: { title_vi: 'Linked list: node, next và tham chiếu', sources: [PY_CLASSES] },
    ai: { title_vi: 'Backpropagation, batch và epoch', topics: ['Backpropagation', 'Batch', 'Epoch'], sources: [ML_BACKPROP] },
    se: { title_vi: 'Inheritance và composition', topics: ['Inheritance', 'Composition', 'Trách nhiệm của object'], sources: [PY_CLASSES] },
  },
  {
    day: 10,
    title: 'Recursion và binary tree',
    goal_vi: 'Viết đệ quy với base case rõ ràng trên cây nhị phân. Hiểu token, embedding, pretraining, fine-tuning. Thiết kế REST API.',
    leetcode: lc(104, 'Maximum Depth of Binary Tree', 'maximum-depth-of-binary-tree'),
    algo: { title_vi: 'Recursion, call stack và độ sâu cây', sources: [PY_DATA] },
    ai: { title_vi: 'Token, embedding, pretraining, fine-tuning', topics: ['Token', 'Embedding', 'Pretraining', 'Fine-tuning'], sources: [ML_EMBED] },
    se: { title_vi: 'REST và HTTP', topics: ['HTTP method', 'Status codes', 'Idempotency', 'Input validation'], sources: [HTTP] },
  },
  {
    day: 11,
    title: 'Sắp xếp và trộn hai dãy đã sắp xếp',
    goal_vi: 'Hiểu chi phí sắp xếp và cách trộn hai dãy bằng con trỏ. Hiểu RAG pipeline. Phân biệt authentication và authorization.',
    leetcode: lc(88, 'Merge Sorted Array', 'merge-sorted-array'),
    algo: { title_vi: 'Sorting và merge hai dãy đã sắp xếp', sources: [PY_SORTING] },
    ai: { title_vi: 'RAG: retrieval và generation', topics: ['RAG pipeline', 'Chunking', 'Retrieval', 'Grounding'], sources: [RAG] },
    se: { title_vi: 'Authentication, authorization và bảo mật web', topics: ['Password hashing', 'Session và cookie', 'JWT', 'OAuth 2.0', 'SQL injection, XSS, CSRF'], sources: [OWASP, OAUTH] },
  },
  {
    day: 12,
    title: 'Dynamic programming nhập môn',
    goal_vi: 'Nhận ra bài toán con lặp lại, viết công thức truy hồi và tối ưu bộ nhớ. Đánh giá hệ thống AI/RAG. Viết SQL với JOIN.',
    leetcode: lc(70, 'Climbing Stairs', 'climbing-stairs'),
    algo: { title_vi: 'Dynamic programming: từ đệ quy đến bảng', sources: [PY_FUNCTOOLS] },
    ai: { title_vi: 'Đánh giá AI/RAG và phân tích lỗi', topics: ['Baseline', 'Phân tích lỗi', 'Đánh giá RAG', 'Monitoring'], sources: [RAG] },
    se: { title_vi: 'SQL cơ bản và JOIN', topics: ['SELECT và WHERE', 'JOIN', 'GROUP BY', 'Index'], sources: [PG_JOIN] },
  },
  {
    day: 13,
    title: 'Queue từ hai stack và amortized O(1)',
    goal_vi: 'Ghép cấu trúc dữ liệu từ cấu trúc khác và phân tích amortized. Hiểu attention, transformer và cách dùng LLM. Hiểu index, transaction, ACID.',
    leetcode: lc(232, 'Implement Queue using Stacks', 'implement-queue-using-stacks'),
    algo: { title_vi: 'Queue bằng hai stack và phân tích amortized', sources: [PY_DEQUE] },
    ai: { title_vi: 'Transformer, attention và LLM', topics: ['Self-attention', 'Next-token prediction', 'Temperature', 'Prompting', 'Hallucination'], sources: [ATTENTION] },
    se: { title_vi: 'Database: index, transaction, ACID', topics: ['Index', 'Transaction và ACID', 'Isolation level', 'N+1 query', 'SQL và NoSQL'], sources: [PG_INDEX, PG_TX, PY_SQLITE] },
  },
  {
    day: 14,
    title: 'Hai con trỏ cùng chiều và tổng ôn pattern',
    goal_vi: 'Sửa mảng tại chỗ bằng con trỏ đọc/ghi và nhận diện pattern của cả 14 ngày. Hiểu đưa model ML vào production. Nắm system design cơ bản.',
    leetcode: lc(283, 'Move Zeroes', 'move-zeroes'),
    algo: { title_vi: 'Con trỏ đọc/ghi và bảng nhận diện pattern', sources: [PY_DATA] },
    ai: { title_vi: 'ML trong production: serving, monitoring, drift', topics: ['Model serving', 'Versioning', 'Monitoring', 'Data drift'], sources: [MLOPS] },
    se: { title_vi: 'System design cơ bản', topics: ['Scaling', 'Load balancer', 'Cache', 'Message queue', 'URL shortener'], sources: [SYS_PRIMER] },
  },
];
