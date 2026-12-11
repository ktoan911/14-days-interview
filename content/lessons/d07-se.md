## Code dễ đọc, dễ test — 5 thay đổi cụ thể

### Trước

```python
def f(d, x):
    for k in d:
        if d[k] > x:
            print(k)
```

### Sau

```python
def products_above(prices: dict[str, float], limit: float) -> list[str]:
    """Return the names of products whose price is above `limit`."""
    return [name for name, price in prices.items() if price > limit]
```

| Thay đổi | Vì sao |
|---|---|
| Tên nói lên mục đích (`products_above`, `prices`, `limit`) | đọc là hiểu, không cần đoán `d`, `x` |
| **Type hints** | thể hiện hợp đồng; IDE/mypy bắt lỗi sớm |
| Docstring một dòng | nói *làm gì*, không lặp lại *làm thế nào* |
| **Trả về** thay vì `print` | dùng lại được, viết test bằng `assert` được |
| Không sửa input, không biến toàn cục | không có side effect bất ngờ |

Test giờ chỉ là một dòng:

```python
assert products_above({"tea": 3.0, "cake": 5.5}, 4) == ["cake"]
```

## Hàm nhỏ, một trách nhiệm

Hàm vừa đọc file, vừa tính toán, vừa in kết quả → khó test. Tách thành `load_rows()`, `compute_totals(rows)`, `format_report(totals)`. Phần tính toán (giữa) là **hàm thuần** — cùng input luôn cùng output — dễ test nhất.

## Đặt tên — quy tắc nhanh

- Biến/hàm: `snake_case`; class: `PascalCase`; hằng số: `UPPER_CASE`.
- Boolean bắt đầu bằng `is_`, `has_`, `can_`: `is_valid`, `has_duplicate`.
- Tránh viết tắt khó hiểu (`tmp2`, `dct`); tên vòng lặp ngắn (`i`, `x`) chỉ khi phạm vi rất nhỏ.

## Git ở mức thực hành

```bash
git status                  # xem file nào thay đổi
git diff                    # xem chính xác dòng nào đổi — đọc trước khi commit
git add products.py
git commit -m "Return product names instead of printing them"
git log --oneline -5        # 5 commit gần nhất
```

- Mỗi commit là **một thay đổi nhỏ, có ý nghĩa**; thông điệp nói *thay đổi gì và vì sao*.
- Làm tính năng trên **branch** riêng, mở **pull request** để người khác review.


## Tóm tắt

1. Tên rõ + type hints + docstring ngắn.
2. Trả về giá trị, không print, không side effect.
3. Hàm nhỏ một trách nhiệm; phần tính toán là hàm thuần.
4. Git: `status`, `diff`, commit nhỏ có thông điệp rõ, branch + PR.
