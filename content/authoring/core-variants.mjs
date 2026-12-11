// Pool of original "core variant" exercises used when the curriculum asks for
// "a variant of the weakest core problem" (Day 7 retry, Day 11 if not ready,
// Day 12 default). Each one practises a Days 1–8 pattern with new data and a
// slightly different contract, so it measures the pattern rather than memory.

export default [
  {
    id: 'cv-first-repeat',
    pattern_day: 2,
    pattern_vi: 'Set và phát hiện trùng lặp (Day 2)',
    title_en: 'First repeated badge scan',
    prompt_en:
      'Badge IDs are scanned at a door in order. Return the first ID whose second scan happens earliest in the list. Return None if no ID is scanned twice. Keep the input unchanged.',
    signature: 'def first_repeat(scans: list[int]) -> int | None:',
    examples: [
      { input: '[5, 2, 7, 2, 5]', output: '2' },
      { input: '[1, 2, 3]', output: 'None' },
    ],
    edge_cases: ['Empty list', 'One scan', 'Repeat at the very end', 'The same ID scanned three times'],
    constraints: 'Do not sort the input. Treat integers as bounded-size values.',
    private: {
      key_points: [
        'One pass with a set of IDs seen so far; the first time the current ID is already in the set, return it.',
        'Explains why [5, 2, 7, 2, 5] returns 2: its second scan (index 3) comes before the second scan of 5 (index 4).',
        'Returns None after the loop; O(n) average time, O(n) space.',
      ],
      common_mistakes: ['Returning the ID whose first scan is earliest (5) instead of the earliest second scan.', 'Counting everything first then scanning, without explaining order.'],
      hints: [
        'Bạn có thể biết một ID là "lần quét thứ hai" ngay tại thời điểm nào?',
        'Một set các ID đã thấy là đủ — không cần đếm.',
        'Duyệt theo thứ tự → nếu ID đã có trong set thì trả ngay → nếu chưa thì thêm → hết vòng trả None.',
      ],
      solution: {
        code: 'def first_repeat(scans: list[int]) -> int | None:\n    seen: set[int] = set()\n    for badge in scans:\n        if badge in seen:\n            return badge\n        seen.add(badge)\n    return None',
        explanation_vi: 'Lần đầu gặp một ID đã có trong set chính là lần quét thứ hai sớm nhất. O(n) time, O(n) space.',
      },
      reference_tests:
        'assert first_repeat([5, 2, 7, 2, 5]) == 2\nassert first_repeat([1, 2, 3]) is None\nassert first_repeat([]) is None\nassert first_repeat([4]) is None\nassert first_repeat([1, 2, 3, 1]) == 1\nassert first_repeat([9, 9, 9]) == 9',
    },
  },
  {
    id: 'cv-pair-difference',
    pattern_day: 3,
    pattern_vi: 'Hash map và Two Sum (Day 3)',
    title_en: 'Two readings with a given gap',
    prompt_en:
      'Given integer readings and a non-negative integer gap, return the indices [i, j] of two different readings such that readings[j] - readings[i] == gap. Exactly one valid pair exists. Keep the input unchanged.',
    signature: 'def pair_with_gap(readings: list[int], gap: int) -> list[int]:',
    examples: [
      { input: 'readings=[10, 4, 7, 15], gap=3', output: '[1, 2]' },
      { input: 'readings=[6, 6], gap=0', output: '[0, 1] or [1, 0]' },
    ],
    edge_cases: ['gap = 0 with equal values', 'The larger value appears before the smaller one', 'Negative readings', 'Only two readings'],
    constraints: 'At least two readings; exactly one valid pair; the two indices must differ. The order of i and j is determined by which value is larger, except when gap = 0.',
    private: {
      key_points: [
        'For each value, the partner is value - gap (if this is the larger one) or value + gap (if this is the smaller one); look both up among earlier values stored in a dict value → index.',
        'Checks before inserting so an index is never paired with itself (important for gap = 0).',
        'Returns [index_of_smaller, index_of_larger]; O(n) average time, O(n) space; mentions the O(n^2) brute force.',
      ],
      common_mistakes: ['Only looking up value + gap and missing pairs where the larger value comes first.', 'Returning values.'],
      hints: [
        'Với mỗi giá trị x, đối tác có thể là số nào? (có hai khả năng)',
        'Giống Two Sum: dict lưu giá trị đã gặp → index; kiểm tra trước khi lưu.',
        'Duyệt (j, x): nếu x - gap đã gặp ở i thì trả [i, j]; nếu x + gap đã gặp ở i thì trả [j, i]; rồi lưu x → j.',
      ],
      solution: {
        code: 'def pair_with_gap(readings: list[int], gap: int) -> list[int]:\n    index_by_value: dict[int, int] = {}\n    for j, value in enumerate(readings):\n        if value - gap in index_by_value:\n            return [index_by_value[value - gap], j]\n        if value + gap in index_by_value:\n            return [j, index_by_value[value + gap]]\n        index_by_value[value] = j\n    raise ValueError("no valid pair")',
        explanation_vi: 'Kiểm tra cả hai chiều vì số lớn có thể đứng trước. Kiểm tra trước khi lưu để gap = 0 không ghép một index với chính nó.',
      },
      reference_tests:
        'assert pair_with_gap([10, 4, 7, 15], 3) == [1, 2]\nassert sorted(pair_with_gap([6, 6], 0)) == [0, 1]\nassert pair_with_gap([9, 2, 5], 7) == [1, 0]\nassert pair_with_gap([-4, 1, 20], 5) == [0, 1]',
    },
  },
  {
    id: 'cv-reverse-in-place',
    pattern_day: 4,
    pattern_vi: 'Two pointers (Day 4)',
    title_en: 'Reverse a playlist in place',
    prompt_en:
      'Reverse a list of song titles in place using constant extra memory. Do not create a reversed copy and do not call reverse() or reversed(). Return None.',
    signature: 'def reverse_playlist(songs: list[str]) -> None:',
    examples: [
      { input: "['intro', 'rain', 'night']", output: "songs becomes ['night', 'rain', 'intro']" },
      { input: '[]', output: 'songs stays []' },
    ],
    edge_cases: ['Empty list', 'One song', 'Even length', 'Odd length'],
    constraints: 'Modify the given list; O(1) auxiliary space.',
    private: {
      key_points: ['Two indices from both ends; swap and move inward while left < right.', 'Handles empty and one-element lists without special cases; O(n) time, O(1) space.'],
      common_mistakes: ['Looping over the whole list and swapping twice (restoring the original order).', 'Creating songs[::-1] (a copy).'],
      hints: ['Phần tử đầu và phần tử cuối sẽ đổi chỗ cho nhau. Sau đó là cặp nào?', 'Hai index left/right tiến vào giữa.', 'left = 0, right = len - 1 → khi left < right: hoán đổi, left += 1, right -= 1.'],
      solution: {
        code: 'def reverse_playlist(songs: list[str]) -> None:\n    left, right = 0, len(songs) - 1\n    while left < right:\n        songs[left], songs[right] = songs[right], songs[left]\n        left += 1\n        right -= 1',
        explanation_vi: 'Mỗi cặp hoán đổi đúng một lần; dừng khi hai con trỏ gặp nhau. O(n) time, O(1) space.',
      },
      reference_tests:
        "s = ['intro', 'rain', 'night']\nassert reverse_playlist(s) is None\nassert s == ['night', 'rain', 'intro']\ns = []\nreverse_playlist(s)\nassert s == []\ns = ['a']\nreverse_playlist(s)\nassert s == ['a']\ns = ['a', 'b', 'c', 'd']\nreverse_playlist(s)\nassert s == ['d', 'c', 'b', 'a']",
    },
  },
  {
    id: 'cv-backspace',
    pattern_day: 5,
    pattern_vi: 'Stack (Day 5)',
    title_en: 'Apply backspaces to typed text',
    prompt_en:
      'A string records keystrokes: lowercase letters are typed characters and "#" is a backspace that deletes the most recent remaining character (it does nothing if there is none). Return the final text.',
    signature: 'def apply_backspaces(keys: str) -> str:',
    examples: [
      { input: "'ab#c'", output: "'ac'" },
      { input: "'#a##b'", output: "'b'" },
    ],
    edge_cases: ['Empty string', 'Backspace at the start', 'More backspaces than letters', 'No backspaces'],
    constraints: 'Only lowercase letters and "#" occur.',
    private: {
      key_points: ['A stack (list) of kept characters: letters are pushed, "#" pops only if the stack is not empty.', 'Joins the stack at the end; O(n) time and space.'],
      common_mistakes: ['Popping from an empty list.', 'Using str.replace or repeated string slicing (O(n^2)).'],
      hints: ['Backspace xóa ký tự *gần nhất* còn lại — cấu trúc nào lấy ra phần tử mới nhất?', 'Một list dùng như stack; nhớ kiểm tra rỗng trước khi pop.', 'Duyệt ký tự: chữ → append; "#" → pop nếu không rỗng; cuối cùng "".join(...).'],
      solution: {
        code: 'def apply_backspaces(keys: str) -> str:\n    kept: list[str] = []\n    for key in keys:\n        if key == "#":\n            if kept:\n                kept.pop()\n        else:\n            kept.append(key)\n    return "".join(kept)',
        explanation_vi: 'Stack giữ các ký tự còn lại; backspace bỏ ký tự gần nhất. O(n).',
      },
      reference_tests:
        "assert apply_backspaces('ab#c') == 'ac'\nassert apply_backspaces('#a##b') == 'b'\nassert apply_backspaces('') == ''\nassert apply_backspaces('abc') == 'abc'\nassert apply_backspaces('a###') == ''",
    },
  },
  {
    id: 'cv-insert-position',
    pattern_day: 6,
    pattern_vi: 'Binary search (Day 6)',
    title_en: 'Where would a new reading go?',
    prompt_en:
      'Given a sorted list of distinct integer timestamps and a new timestamp, return the index where the new timestamp is or would be inserted to keep the list sorted. Use binary search; do not use bisect or a linear scan.',
    signature: 'def insert_position(times: list[int], new_time: int) -> int:',
    examples: [
      { input: 'times=[3, 8, 12], new_time=9', output: '2' },
      { input: 'times=[3, 8, 12], new_time=8', output: '1' },
    ],
    edge_cases: ['Empty list', 'Smaller than every value', 'Larger than every value', 'Equal to an existing value'],
    constraints: 'Sorted ascending, no duplicates.',
    private: {
      key_points: ['Binary search that ends with left at the first index whose value is >= new_time.', 'Returns len(times) when larger than all, 0 when smaller than all; O(log n).'],
      common_mistakes: ['Returning -1 when not found.', 'Off-by-one at the right end.'],
      hints: ['Khi kết thúc tìm kiếm mà không thấy, left và right đứng ở đâu so với vị trí cần chèn?', 'Dùng khoảng đóng như Day 6; quan sát left sau vòng lặp.', 'Giữ nguyên vòng lặp find_id, nhưng khi không tìm thấy thì trả left thay vì -1.'],
      solution: {
        code: 'def insert_position(times: list[int], new_time: int) -> int:\n    left, right = 0, len(times) - 1\n    while left <= right:\n        mid = (left + right) // 2\n        if times[mid] == new_time:\n            return mid\n        if times[mid] < new_time:\n            left = mid + 1\n        else:\n            right = mid - 1\n    return left',
        explanation_vi: 'Invariant: mọi phần tử trước left đều nhỏ hơn new_time, mọi phần tử sau right đều lớn hơn. Khi dừng, left là vị trí chèn. O(log n).',
      },
      reference_tests:
        'assert insert_position([3, 8, 12], 9) == 2\nassert insert_position([3, 8, 12], 8) == 1\nassert insert_position([], 5) == 0\nassert insert_position([3, 8, 12], 1) == 0\nassert insert_position([3, 8, 12], 20) == 3',
    },
  },
  {
    id: 'cv-window-count',
    pattern_day: 8,
    pattern_vi: 'Sliding window cố định (Day 8)',
    title_en: 'Count busy stretches',
    prompt_en:
      'Given hourly request counts, a window size k and a threshold, return how many contiguous windows of exactly k hours have a total of at least threshold requests.',
    signature: 'def count_busy_windows(counts: list[int], k: int, threshold: int) -> int:',
    examples: [
      { input: 'counts=[2, 5, 1, 6], k=2, threshold=7', output: '2' },
      { input: 'counts=[1, 1, 1], k=3, threshold=4', output: '0' },
    ],
    edge_cases: ['k = 1', 'k equals the list length', 'No window qualifies', 'Threshold reached exactly'],
    constraints: '1 <= k <= len(counts). Counts are non-negative integers.',
    private: {
      key_points: ['Computes the first window sum, then slides: add the entering value, subtract the leaving one.', 'Checks every window including the first; O(n) time, O(1) space.'],
      common_mistakes: ['Skipping the first window.', 'Recomputing each window sum (O(n·k)) without mentioning it.'],
      hints: ['Khi cửa sổ dịch một bước, tổng thay đổi thế nào?', 'Giữ một biến tổng của cửa sổ hiện tại.', 'Tính tổng k phần tử đầu → kiểm tra → với i từ k đến cuối: cộng counts[i], trừ counts[i-k], kiểm tra.'],
      solution: {
        code: 'def count_busy_windows(counts: list[int], k: int, threshold: int) -> int:\n    window_total = sum(counts[:k])\n    busy = 1 if window_total >= threshold else 0\n    for i in range(k, len(counts)):\n        window_total += counts[i] - counts[i - k]\n        if window_total >= threshold:\n            busy += 1\n    return busy',
        explanation_vi: 'Tổng cửa sổ được cập nhật O(1) mỗi bước; tổng O(n).',
      },
      reference_tests:
        'assert count_busy_windows([2, 5, 1, 6], 2, 7) == 2\nassert count_busy_windows([1, 1, 1], 3, 4) == 0\nassert count_busy_windows([4], 1, 4) == 1\nassert count_busy_windows([3, 3, 3], 1, 3) == 3',
    },
  },
];
