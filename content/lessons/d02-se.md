## Mục tiêu hôm nay

Ôn **Git** ở mức một junior cần dùng hằng ngày và hay bị hỏi: ba "khu vực" (working directory, staging, commit), branch, **merge vs rebase**, xử lý **merge conflict**, quy trình **pull request** và code review, viết commit message tốt, và cách **hoàn tác** an toàn (`restore`, `revert`, `reset`) — đặc biệt là lệnh nào an toàn trên branch dùng chung.

## 1. Ba khu vực: working directory → staging → commit

```text
 working directory      staging area (index)        repository (.git)
 (file bạn đang sửa)    (ảnh chụp sẽ commit)         (lịch sử commit)
        |   git add file    |      git commit -m "..."     |
        | ----------------> | ---------------------------> |
        | <------------------------- git restore file ---- |
```

- **Working directory**: file trên đĩa, bạn sửa tự do.
- **Staging area**: nơi bạn *chọn* thay đổi nào sẽ vào commit kế tiếp. Nhờ vậy một lần sửa nhiều thứ vẫn có thể tách thành nhiều commit gọn gàng (`git add -p` để chọn từng đoạn).
- **Commit**: ảnh chụp (snapshot) toàn bộ project tại một thời điểm, có tác giả, thời gian, message và con trỏ tới commit cha.

`git status` cho biết file nào đang ở khu vực nào; `git diff` xem thay đổi chưa stage, `git diff --staged` xem thay đổi đã stage.

Git lưu nội dung theo **hash** của nội dung (content-addressed). Ví dụ, mã định danh của một file ("blob") là SHA-1 của header + nội dung — đúng như lệnh `git hash-object`:

```python
import hashlib

def git_blob_id(content: str) -> str:
    data = content.encode()
    return hashlib.sha1(b"blob " + str(len(data)).encode() + b"\0" + data).hexdigest()

print(git_blob_id("hello\n"))                            # ce013625030ba8dba906f756967f9e9ca394464a
print(git_blob_id("hello\n") == git_blob_id("hello!\n"))  # False
print(len(git_blob_id("anything")))                      # 40
```

Hash của **commit** cũng tính từ nội dung của nó, *bao gồm hash của commit cha*. Hệ quả quan trọng: đổi bất kỳ thứ gì trong quá khứ (như khi rebase) sẽ tạo ra **commit mới với hash mới**.

## 2. Branch, merge và rebase

**Branch** chỉ là một con trỏ nhẹ trỏ tới một commit; `HEAD` trỏ tới branch bạn đang đứng. Tạo branch rẻ nên mỗi tính năng/bugfix nên có branch riêng: `git switch -c feature/login`.

Giả sử bạn tách `feature` từ `main` ở commit B, sau đó `main` có thêm C:

```text
Trước:          A---B---C          main
                     \
                      D---E        feature

git merge (đứng ở main, merge feature):
                A---B---C---M      main   (M = merge commit, có 2 cha: C và E)
                     \     /
                      D---E

git rebase main (đứng ở feature):
                A---B---C          main
                         \
                          D'--E'   feature  (D', E' là commit MỚI, hash mới)
```

| | Merge | Rebase |
|---|---|---|
| Lịch sử | giữ nguyên, có merge commit | thẳng, như thể bạn bắt đầu từ C |
| Viết lại commit? | không | có (D, E → D', E') |
| An toàn trên branch chung? | có | **không** nếu người khác đã kéo branch đó |
| Ưu điểm | phản ánh đúng chuyện đã xảy ra | lịch sử gọn, dễ đọc, dễ `git bisect` |

**Quy tắc vàng:** chỉ rebase branch **của riêng bạn** chưa ai dùng. Đừng rebase `main` hay branch đã push mà đồng đội đang làm trên đó. Nếu đã rebase branch riêng đã push, dùng `git push --force-with-lease` (an toàn hơn `--force` vì từ chối ghi đè khi remote có commit bạn chưa thấy).

## 3. Merge conflict và cách giải quyết

Conflict xảy ra khi hai branch sửa **cùng một vùng** của cùng file và Git không tự quyết được. Git đánh dấu trong file:

```text
<<<<<<< HEAD
TIMEOUT_SECONDS = 30
=======
TIMEOUT_SECONDS = 60
>>>>>>> feature/slow-network
```

Các bước:
1. `git status` để xem file nào đang conflict.
2. Mở file, **hiểu ý định của cả hai bên** (đọc commit/PR liên quan, hỏi đồng đội nếu cần), sửa thành nội dung đúng và **xóa hết các dấu** `<<<<<<<`, `=======`, `>>>>>>>`.
3. Chạy test / build để chắc kết quả đúng.
4. `git add file` rồi `git commit` (khi merge) hoặc `git rebase --continue` (khi rebase).
5. Rối quá? `git merge --abort` hoặc `git rebase --abort` để quay về trạng thái trước.

Giảm conflict: branch sống ngắn, thường xuyên cập nhật từ `main`, PR nhỏ, không trộn reformat cả file vào cùng PR với thay đổi logic.

## 4. Pull request và code review

Quy trình phổ biến (GitHub flow):
1. Tạo branch từ `main` mới nhất, commit nhỏ và có ý nghĩa.
2. Push và mở **pull request (PR)**: mô tả *vì sao* thay đổi, *làm gì*, *test thế nào*, link ticket.
3. CI chạy test/lint tự động; reviewer đọc và góp ý.
4. Sửa theo góp ý (thêm commit), trả lời từng comment.
5. Khi được approve và CI xanh → merge (merge commit, squash hoặc rebase tùy quy ước team), xóa branch.

Khi **là reviewer**: kiểm tra tính đúng, edge case, test, khả năng đọc, bảo mật; góp ý về code chứ không về người; phân biệt "bắt buộc sửa" với "gợi ý" (nit). Khi **được review**: PR nhỏ (vài trăm dòng) được review nhanh và kỹ hơn PR khổng lồ.

## 5. Commit message tốt

```text
Fix crash when cart is empty at checkout

Checkout called max() on an empty list of item prices, raising
ValueError for users who removed all items. Return early with a
clear error message instead, and add a test for the empty cart.
```

- Dòng đầu ≤ ~50 ký tự, thể mệnh lệnh ("Fix", "Add", "Remove"), nói **cái gì** thay đổi.
- Thân bài (sau một dòng trống) giải thích **vì sao**, không kể lại diff.
- Mỗi commit một thay đổi logic. Tránh "fix", "update", "wip" trên lịch sử chung.

## 6. Hoàn tác: restore, revert, reset

| Tình huống | Lệnh | Viết lại lịch sử? | An toàn trên branch chung? |
|---|---|---|---|
| Bỏ thay đổi chưa stage của một file | `git restore file` | không (nhưng mất thay đổi đó!) | có |
| Bỏ stage, giữ thay đổi | `git restore --staged file` | không | có |
| Hủy một commit **đã push** | `git revert <hash>` | không — tạo commit mới đảo ngược | **có** |
| Bỏ vài commit **chưa push**, giữ code | `git reset --soft HEAD~1` | có | không |
| Xóa sạch về một commit | `git reset --hard <hash>` | có, mất thay đổi | không |

Ghi nhớ: **đã push lên branch chung → dùng `revert`**. `reset` chỉ dùng cho commit cục bộ. Lỡ `reset --hard`? `git reflog` thường vẫn giữ hash cũ để bạn quay lại.

## Câu phỏng vấn thường gặp

### 1. "What is the difference between git merge and git rebase?"
> Merge combines two branches by creating a merge commit with two parents, preserving the exact history. Rebase replays my commits on top of another branch, producing new commits with new hashes and a linear history. I use rebase to tidy my own local feature branch, and merge for shared branches, because rebasing commits others already have rewrites their history.

### 2. "How do you resolve a merge conflict?"
> I run `git status` to find the conflicted files, then open each one and look at both sides between the conflict markers. I make sure I understand the intent of both changes, edit the code to the correct combined result and remove the markers. Then I run the tests, `git add` the files and finish with `git commit` or `git rebase --continue`.

### 3. "You pushed a bad commit to main. How do you undo it?"
> I would use `git revert <hash>`, which creates a new commit that reverses the changes without rewriting history, so teammates who already pulled are not affected. I would avoid `git reset` plus force push on a shared branch because it removes commits other people may depend on.

### 4. "What makes a good pull request?"
> A good pull request is small and focused on one change, with a description of why it is needed, what it changes and how it was tested. It has passing CI, clear commit messages and tests for the new behaviour. Small PRs get faster and more careful reviews.

## Tóm tắt

1. Working directory → `git add` → staging → `git commit` → lịch sử; commit được định danh bằng hash nội dung.
2. Merge giữ lịch sử, tạo merge commit; rebase tạo commit mới cho lịch sử thẳng — chỉ rebase branch riêng.
3. Conflict: hiểu ý định hai bên, sửa, xóa dấu, chạy test, `add` rồi tiếp tục.
4. PR nhỏ, mô tả rõ vì sao và test thế nào; commit message: dòng tóm tắt mệnh lệnh + thân giải thích vì sao.
5. Đã push lên branch chung → `git revert`; `reset` chỉ cho commit chưa chia sẻ; cứu hộ bằng `git reflog`.
