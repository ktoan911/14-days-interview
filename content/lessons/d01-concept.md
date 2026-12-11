## Mục tiêu hôm nay

Hiểu **Big O** để nói được code chạy nhanh hay chậm, và biết chi phí của các thao tác hay dùng trên list và dict. Đây là nền cho mọi bài LeetCode về sau.

## 1. Big O là gì?

Big O trả lời: **khi input lớn lên n lần, số bước tăng theo kiểu nào?** Ta không đếm giây, mà đếm "số bước cơ bản" theo **n** (kích thước input, ví dụ số phần tử của list).

| Big O | Tên gọi | Ví dụ | n = 1.000 thì khoảng |
|---|---|---|---|
| O(1) | hằng số | `nums[0]`, `d["apple"]` | 1 bước |
| O(log n) | logarit | binary search (Day 6) | 10 bước |
| O(n) | tuyến tính | một vòng `for` qua list | 1.000 bước |
| O(n log n) | | sắp xếp `sorted()` | 10.000 bước |
| O(n²) | bình phương | hai vòng `for` lồng nhau | 1.000.000 bước |

## 2. Chi phí của các thao tác hay dùng

| Thao tác | Big O | Vì sao |
|---|---|---|
| `nums[i]` — đọc theo vị trí | O(1) | list đi thẳng tới ô thứ i |
| `x in nums` — tìm theo giá trị | O(n) | phải so sánh từng phần tử, có thể tới cuối list |
| `nums.append(x)` | O(1) trung bình | thêm vào cuối |
| `x in d`, `d[k]`, `d[k] = v` | O(1) trung bình | dict tính hash của key rồi đi thẳng tới "ngăn" chứa nó |
| `x in s` với set `s` | O(1) trung bình | cũng dựa trên hash (Day 2) |
| `sorted(nums)` | O(n log n) | thuật toán sắp xếp |

Ghi nhớ: **đọc theo vị trí** (`nums[3]`) khác hẳn **tìm theo giá trị** (`3 in nums`). Dict và set nhanh vì dùng hash, nên khi cần hỏi "đã có chưa?" nhiều lần, chuyển sang dict/set thường biến O(n²) thành O(n).

## 3. Ví dụ đếm từng bước

```python
def has_negative(values):
    for v in values:      # chạy tối đa n lần
        if v < 0:         # mỗi lần: 1 phép so sánh
            return True
    return False

print(has_negative([3, 1, -2]))   # True
```

Trường hợp xấu nhất (không có số âm) vòng lặp chạy đủ n lần, mỗi lần làm việc hằng số → **O(n)**.

```python
def count_equal_pairs(values):
    count = 0
    for i in range(len(values)):            # n lần
        for j in range(i + 1, len(values)): # mỗi i chạy tới n lần
            if values[i] == values[j]:
                count += 1
    return count

print(count_equal_pairs([1, 2, 1, 1]))   # 3
```

Hai vòng lồng nhau → khoảng n × n / 2 lần so sánh → bỏ hằng số → **O(n²)**.

### Cùng một bài, hai chi phí

Kiểm tra từng phần tử của `items` có nằm trong `allowed` không:

```python
def all_allowed_slow(items, allowed_list):
    for x in items:                 # n lần
        if x not in allowed_list:   # mỗi lần dò list: tới m bước
            return False
    return True                     # O(n × m)

def all_allowed_fast(items, allowed_list):
    allowed = set(allowed_list)     # O(m) một lần
    for x in items:                 # n lần
        if x not in allowed:        # O(1) trung bình
            return False
    return True                     # O(n + m)

print(all_allowed_fast(["a", "b"], ["a", "b", "c"]))   # True
```

Đổi cấu trúc dữ liệu, không đổi logic, mà chi phí giảm từ nhân thành cộng.

## 4. Quy tắc rút gọn

- Bỏ hằng số: O(2n) → O(n); O(n/2) → O(n).
- Giữ phần lớn nhất: O(n² + n) → O(n²).
- Các bước nối tiếp thì **cộng**; lồng nhau thì **nhân**.
- Hai input khác nhau thì giữ hai biến: O(n + m), không gộp thành O(n).

## 5. Bộ nhớ (space) và auxiliary space

- **Auxiliary space** = bộ nhớ **thêm** mà hàm tạo ra, **không tính input**.
- Vài biến đơn lẻ (`count`, `i`, `v`) → **O(1)**.
- Tạo list/dict/set mới lớn dần theo input → **O(n)**.

```python
def doubled(values):
    result = []            # list mới, dài bằng input
    for v in values:
        result.append(v * 2)
    return result          # time O(n), auxiliary space O(n)

print(doubled([1, 2, 3]))   # [2, 4, 6]
```

`all_allowed_fast` ở trên đổi thời gian lấy bộ nhớ: nhanh hơn nhưng tốn thêm O(m) cho set.

## 6. Cách nói trong phỏng vấn

> "Let n be the length of the list. The loop runs n times and does constant work each time, so the time complexity is O(n). I only use a few variables, so the auxiliary space is O(1)."

Luôn nói **n là gì** và **vì sao**. Giả định chuẩn trong phỏng vấn: phép cộng/so sánh số nguyên tốn thời gian hằng số.

## Lỗi hay gặp

- Nói `x in d` là O(n) như list — dict tra theo key trung bình O(1).
- Nhầm đọc theo index với tìm theo giá trị (`nums[3]` khác `3 in nums`).
- Giữ hằng số trong kết quả (O(3n + n²)) thay vì rút gọn (O(n²)).
- Tính cả input vào auxiliary space.
- Nói "O(1) vì code ngắn" — độ dài code không quyết định Big O, số lần lặp mới quyết định.

## Tóm tắt

1. List đọc theo index O(1), tìm theo giá trị O(n).
2. Dict/set tra theo key trung bình O(1) nhờ hash.
3. Một vòng lặp qua n phần tử: O(n); hai vòng lồng: O(n²); nối tiếp thì cộng, lồng nhau thì nhân.
4. Bỏ hằng số, giữ số hạng tăng nhanh nhất.
5. Auxiliary space chỉ tính phần bộ nhớ thêm.

Bấm **"Đã đọc xong"** để làm câu kiểm tra ngắn, sau đó là câu Big O.
