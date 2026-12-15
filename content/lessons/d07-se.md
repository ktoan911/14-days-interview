## Mục tiêu hôm nay

Viết code mà **người khác đọc là hiểu, sửa không sợ, test được ngay**. Ta đi qua một ví dụ "trước/sau" với 5 thay đổi cụ thể, cách tách hàm theo trách nhiệm, quy tắc đặt tên và type hints, rồi vài thói quen Git nhỏ mà interviewer hay hỏi. Phỏng vấn junior thường không hỏi "clean code là gì" một cách trừu tượng — họ đưa một đoạn code xấu và hỏi "bạn sẽ sửa gì?".

## 1. Trước và sau: 5 thay đổi cụ thể

### Trước

```python
def f(d, x):
    for k in d:
        if d[k] > x:
            print(k)
```

Đọc xong vẫn phải đoán: `d` là gì? `x` là gì? Hàm trả về gì? (Không gì cả — nó chỉ in.)

### Sau

```python
def products_above(prices: dict[str, float], limit: float) -> list[str]:
    """Return the names of products whose price is above `limit`."""
    return [name for name, price in prices.items() if price > limit]

print(products_above({"tea": 3.0, "cake": 5.5, "pie": 4.5}, 4))   # ['cake', 'pie']
print(products_above({}, 4))   # []
```

| Thay đổi | Vì sao |
|---|---|
| Tên nói lên mục đích (`products_above`, `prices`, `limit`) | đọc là hiểu, không cần đoán `d`, `x` |
| **Type hints** | thể hiện hợp đồng của hàm; IDE/mypy bắt lỗi sớm |
| Docstring một dòng | nói hàm *làm gì*, không lặp lại *làm thế nào* |
| **Trả về** thay vì `print` | dùng lại được, viết test bằng `assert` được |
| Không sửa input, không dùng biến toàn cục | không có side effect bất ngờ |

Nhờ trả về giá trị, test chỉ còn một dòng:

```python
assert products_above({"tea": 3.0, "cake": 5.5}, 4) == ["cake"]
```

## 2. Hàm nhỏ, một trách nhiệm

Một hàm vừa đọc file, vừa tính toán, vừa in báo cáo thì **khó test** (phải tạo file thật, phải bắt stdout) và **khó sửa** (đổi định dạng in có thể làm hỏng phép tính). Tách thành ba phần:

```text
load_rows(path)        → đọc dữ liệu (I/O)
compute_totals(rows)   → tính toán (hàm thuần)
format_report(totals)  → trình bày (chuỗi)
```

Phần giữa là **hàm thuần (pure function)**: cùng input luôn cho cùng output, không đụng vào thế giới bên ngoài. Đây là phần dễ test nhất, nên hãy dồn logic vào đó.

```python
def compute_totals(rows: list[tuple[str, float]]) -> dict[str, float]:
    """Sum amounts per customer."""
    totals: dict[str, float] = {}
    for customer, amount in rows:
        totals[customer] = totals.get(customer, 0) + amount
    return totals

def format_report(totals: dict[str, float]) -> str:
    return "; ".join(f"{name}={total:g}" for name, total in sorted(totals.items()))

rows = [("an", 120), ("binh", 200), ("an", 80)]
print(compute_totals(rows))   # {'an': 200, 'binh': 200}
print(format_report(compute_totals(rows)))   # 'an=200; binh=200'
```

Dấu hiệu một hàm đang làm quá nhiều: tên có chữ "and" (`load_and_compute`), dài hơn một màn hình, hoặc bạn phải viết comment "phần 1", "phần 2" bên trong.

## 3. Đặt tên và type hints — quy tắc nhanh

- Biến/hàm: `snake_case`; class: `PascalCase`; hằng số: `UPPER_CASE` (theo PEP 8).
- Boolean bắt đầu bằng `is_`, `has_`, `can_`: `is_valid`, `has_duplicate`.
- Hàm là **động từ** (`compute_totals`), dữ liệu là **danh từ** (`totals`).
- Tránh viết tắt khó hiểu (`tmp2`, `dct`); tên ngắn (`i`, `x`) chỉ khi phạm vi rất nhỏ.
- Thay "magic number" bằng hằng có tên: `MAX_RETRIES = 3` thay vì số `3` rải rác.

Type hints **không** làm Python kiểm tra kiểu lúc chạy — chúng là tài liệu mà công cụ (mypy, IDE) đọc được:

```python
def safe_ratio(a: float, b: float) -> float | None:
    """Return a / b, or None when b is zero."""
    if b == 0:
        return None
    return a / b

print(safe_ratio(6, 4))   # 1.5
print(safe_ratio(1, 0))   # None
```

`float | None` nói rõ cho người gọi: "nhớ xử lý trường hợp None". Đó là giá trị lớn nhất của type hints.

## 4. Lỗi hay gặp

- **Comment giải thích code khó hiểu** thay vì sửa cho dễ hiểu. Comment tốt giải thích *vì sao*, không phải *cái gì*.
- **Sửa input của người gọi** (ví dụ `items.sort()` trên list được truyền vào) → bug ở nơi khác rất khó tìm. Dùng `sorted(items)` để tạo bản mới.
- **Default argument là list/dict** (`def add(x, acc=[])`) → list đó được dùng chung giữa các lần gọi. Dùng `acc=None` rồi tạo mới bên trong.
- **Bắt mọi exception** (`except Exception: pass`) → nuốt lỗi, bug biến mất không dấu vết.

## 5. Thói quen Git nhỏ nhưng quan trọng

```bash
git switch -c fix/products-return-list   # tạo branch riêng cho thay đổi
git status                               # file nào đã thay đổi
git diff                                 # chính xác dòng nào đổi — đọc trước khi commit
git add products.py
git commit -m "Return product names instead of printing them"
git log --oneline -5                     # 5 commit gần nhất
git push -u origin fix/products-return-list   # rồi mở pull request
```

- Mỗi commit là **một thay đổi nhỏ, có ý nghĩa**; thông điệp ở thể mệnh lệnh, nói *thay đổi gì* (và *vì sao* nếu không hiển nhiên).
- Không commit file bí mật (`.env`, key), file sinh ra (`__pycache__/`, `.venv/`) — đưa vào `.gitignore`.
- Làm tính năng trên **branch**, mở **pull request** để review; giữ PR nhỏ để người review đọc kỹ được.
- Gặp conflict: đọc cả hai phía, giữ đúng ý định của cả hai, chạy lại test rồi mới commit.

## Câu phỏng vấn thường gặp

**"What makes code clean, in your opinion?"**

> Clean code is code that another developer can read, change and test without fear. Concretely, that means names that reveal intent, small functions with a single responsibility, and functions that return values instead of printing or mutating global state. I also add type hints and a short docstring so the contract of each function is clear. Finally, I keep the logic in pure functions so it is easy to unit test.

**"Here is a 200-line function. How would you refactor it?"**

> First I would make sure there are tests around its current behaviour, so I can refactor safely. Then I would identify the separate responsibilities — usually input/output, business logic and formatting — and extract each into a well-named function. I would do it in small steps, running the tests after each step, and commit each step separately so the history is easy to review.

**"What are type hints good for in Python if they are not enforced at runtime?"**

> They document the contract of a function, for example that it may return `None`, so callers know what to handle. Tools like mypy and the IDE use them to catch bugs before the code runs, and they make refactoring safer. They do not change runtime behaviour, so for untrusted input I still validate explicitly.

**"What does a good commit look like?"**

> A good commit contains one logical change, small enough to review and to revert on its own. Its message is a short imperative summary like "Return product names instead of printing them", with more context in the body if the reason is not obvious. I check `git diff` before committing so I do not include debug code or unrelated changes.

## Tóm tắt

1. Tên rõ + type hints + docstring ngắn: người đọc hiểu hợp đồng của hàm ngay.
2. Trả về giá trị thay vì `print`; không sửa input, không biến toàn cục.
3. Hàm nhỏ, một trách nhiệm; dồn logic vào hàm thuần để dễ test.
4. Tránh default argument mutable, `except: pass`, magic number.
5. Git: branch riêng, đọc `git diff`, commit nhỏ có thông điệp rõ, PR nhỏ để review.
