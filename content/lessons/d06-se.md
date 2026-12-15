## Mục tiêu hôm nay

Hiểu **process vs thread**, **concurrency vs parallelism**, hai lỗi kinh điển khi nhiều luồng chạy cùng lúc — **race condition** và **deadlock** — cùng cách phòng tránh, **GIL** của Python ở mức cao, và quy tắc chọn **threads / processes / asyncio** theo bài toán I/O-bound hay CPU-bound.

## 1. Process vs thread

- **Process** (tiến trình): một chương trình đang chạy, có **vùng nhớ riêng** do hệ điều hành cấp. Mở hai tab Chrome có thể là hai process.
- **Thread** (luồng): một "dòng thực thi" bên trong process. Các thread của cùng process **dùng chung bộ nhớ** (biến, heap) nhưng mỗi thread có stack riêng.

| | Process | Thread |
|---|---|---|
| Bộ nhớ | riêng biệt | dùng chung với thread khác cùng process |
| Chi phí tạo / chuyển đổi | cao hơn | thấp hơn |
| Giao tiếp | qua IPC: pipe, socket, queue, file | đọc/ghi biến chung (nhanh nhưng nguy hiểm) |
| Một bên crash | process khác không ảnh hưởng | có thể kéo sập cả process |
| Rủi ro chính | tốn RAM, giao tiếp chậm | race condition, deadlock |

## 2. Concurrency vs parallelism

```text
Concurrency (1 core, xen kẽ):   A A B B A C C B A ...   -> nhiều việc "đang dở" cùng lúc
Parallelism (nhiều core):       core 1: A A A A A
                                core 2: B B B B B       -> nhiều việc chạy THẬT cùng lúc
```

- **Concurrency** là cách **tổ chức** chương trình để xử lý nhiều việc trong cùng khoảng thời gian, kể cả khi chỉ có một core (luân phiên khi một việc đang chờ).
- **Parallelism** là **thực thi** đồng thời trên nhiều core.
- Ví dụ: một đầu bếp vừa đợi nước sôi vừa thái rau = concurrency; hai đầu bếp cùng nấu = parallelism.

## 3. Race condition

Xảy ra khi nhiều thread cùng đọc-ghi **dữ liệu chung** và kết quả phụ thuộc vào thứ tự xen kẽ ngẫu nhiên. `count += 1` trông như một bước nhưng thực ra là ba: **đọc** → **cộng** → **ghi**. Mô phỏng (chạy tuần tự, nên kết quả cố định) hai thread xen kẽ xấu:

```python
count = 0
a_read = count          # thread A đọc 0
b_read = count          # thread B cũng đọc 0 (A chưa kịp ghi)
count = a_read + 1      # A ghi 1
count = b_read + 1      # B ghi 1 -> ghi đè, mất một lần cộng
print(count)            # 1
```

Hai lần cộng nhưng kết quả là 1 — đó là **lost update**. Với thread thật, lỗi này xuất hiện lúc có lúc không, rất khó tái hiện. Cách sửa: biến đoạn đọc-cộng-ghi thành **critical section** chỉ một thread được vào tại một thời điểm, bằng **Lock** (mutex):

```python
import threading

counter = 0
counter_lock = threading.Lock()

def add_many(times: int) -> None:
    global counter
    for _ in range(times):
        with counter_lock:            # acquire ... release, kể cả khi có exception
            counter += 1

threads = [threading.Thread(target=add_many, args=(100_000,)) for _ in range(4)]
for t in threads:
    t.start()
for t in threads:
    t.join()                          # chờ tất cả xong rồi mới đọc kết quả
print(counter)                        # 400000
```

Có lock, kết quả **luôn** là 400000. Các cách khác để tránh race: không chia sẻ dữ liệu (mỗi thread tự tính phần mình rồi gộp), dùng cấu trúc thread-safe như `queue.Queue`, hoặc dữ liệu bất biến. Lưu ý: giữ lock **càng ngắn càng tốt** để không biến chương trình thành tuần tự.

## 4. Deadlock

Hai (hay nhiều) thread **chờ nhau mãi mãi**: thread 1 giữ khóa A và chờ khóa B; thread 2 giữ khóa B và chờ khóa A.

```text
Thread 1: giữ A ──chờ──> B
              ^           |
              |           v
Thread 2: chờ A <──giữ── B         -> vòng chờ, không ai nhả
```

Deadlock chỉ xảy ra khi **cả 4 điều kiện** (Coffman) cùng đúng:
1. **Mutual exclusion**: tài nguyên chỉ một thread dùng tại một thời điểm.
2. **Hold and wait**: đang giữ một tài nguyên vẫn chờ thêm tài nguyên khác.
3. **No preemption**: không thể cưỡng chế lấy lại tài nguyên đang bị giữ.
4. **Circular wait**: có vòng chờ khép kín.

Phá một điều kiện là hết deadlock. Cách thực tế:
- **Thứ tự khóa cố định**: mọi thread luôn lấy A trước rồi mới B (phá circular wait). Ví dụ chuyển tiền: luôn khóa tài khoản có id nhỏ hơn trước.
- **Timeout**: `lock.acquire(timeout=...)` thất bại thì nhả hết và thử lại (phá hold and wait).
- Dùng ít lock hơn, hoặc dùng công cụ cấp cao (queue, transaction của database).

```python
lock_a = threading.Lock()
lock_a.acquire()                       # ai đó đang giữ lock_a
print(lock_a.acquire(timeout=0.1))     # False
lock_a.release()
```

Thay vì treo mãi, `acquire` với timeout trả về `False` để chương trình xử lý tiếp (log, nhả các lock khác, thử lại).

## 5. GIL của Python, I/O-bound vs CPU-bound

**GIL (Global Interpreter Lock)** trong CPython: tại một thời điểm chỉ **một thread** được chạy Python bytecode. Hệ quả:
- Thread **không** tăng tốc code **CPU-bound** thuần Python (tính toán nặng) — nhiều thread vẫn chạy lần lượt.
- Thread **vẫn hữu ích** cho **I/O-bound** (gọi API, đọc file, query DB): khi chờ I/O, thread nhả GIL cho thread khác chạy.
- GIL **không** bảo vệ bạn khỏi race condition: `counter += 1` vẫn có thể bị xen giữa các bước, nên vẫn cần lock.
- Thư viện như NumPy nhả GIL khi tính trong C. Python 3.13+ có bản build thử nghiệm *free-threaded* không có GIL, nhưng bản mặc định vẫn có.

| Loại việc | Đặc điểm | Nên dùng |
|---|---|---|
| I/O-bound, vài chục tác vụ | phần lớn thời gian chờ mạng/đĩa | `threading` / `ThreadPoolExecutor` |
| I/O-bound, hàng nghìn kết nối | chờ nhiều, cần nhẹ | `asyncio` (một thread, event loop) |
| CPU-bound | tính toán liên tục | `multiprocessing` / `ProcessPoolExecutor` (mỗi process một GIL, chạy song song trên nhiều core) |

**asyncio**: một thread chạy **event loop**; mỗi `await` là điểm task tự nguyện nhường quyền cho task khác (cooperative multitasking). Ví dụ dưới, `await asyncio.sleep(0)` mô phỏng "đang chờ I/O":

```python
import asyncio

finished = []

async def task(name: str, waits: int) -> str:
    for _ in range(waits):
        await asyncio.sleep(0)         # nhường event loop cho task khác
    finished.append(name)
    return name

async def main() -> list[str]:
    return await asyncio.gather(task("slow", 3), task("fast", 1))

print(asyncio.run(main()))   # ['slow', 'fast']
print(finished)              # ['fast', 'slow']
```

`gather` trả kết quả theo **thứ tự truyền vào**, nhưng task `fast` **xong trước** vì hai task xen kẽ trên cùng một thread. Lỗi hay gặp: gọi hàm blocking (`time.sleep`, `requests.get`) trong `async def` — nó chặn cả event loop, mọi task khác đứng chờ.

## Câu phỏng vấn thường gặp

### 1. "What is the difference between a process and a thread?"
> A process is a running program with its own memory space, isolated from other processes by the operating system. A thread is a unit of execution inside a process; threads of the same process share memory, which makes communication cheap but introduces race conditions. Processes are heavier to create but a crash in one does not bring down the others.

### 2. "What is a race condition and how do you prevent it?"
> A race condition happens when multiple threads access shared data concurrently and the result depends on the timing of their interleaving, for example two threads incrementing a counter and losing an update. I prevent it by protecting the critical section with a lock, by using thread-safe structures like a queue, or by avoiding shared mutable state altogether. I also keep the locked section as small as possible.

### 3. "What causes a deadlock and how can you avoid it?"
> A deadlock requires four conditions at the same time: mutual exclusion, hold and wait, no preemption and circular wait. The most practical prevention is to always acquire locks in the same global order, which breaks circular wait. Timeouts on lock acquisition and using fewer, coarser locks also help.

### 4. "Python has the GIL. When would you use threads, processes or asyncio?"
> The GIL allows only one thread to execute Python bytecode at a time, so threads do not speed up CPU-bound Python code. For I/O-bound work like HTTP calls I use threads or asyncio, since threads release the GIL while waiting and asyncio handles thousands of connections in one thread. For CPU-bound work I use multiprocessing, because each process has its own interpreter and GIL and can run on a separate core.

## Tóm tắt

1. Process có bộ nhớ riêng; thread chia sẻ bộ nhớ trong process — nhẹ hơn nhưng dễ race.
2. Concurrency là xen kẽ nhiều việc; parallelism là chạy thật cùng lúc trên nhiều core.
3. Race condition: đọc-cộng-ghi bị xen kẽ → dùng Lock, queue hoặc tránh dữ liệu chung.
4. Deadlock cần đủ 4 điều kiện Coffman; khóa theo thứ tự cố định và dùng timeout để tránh.
5. GIL: threads/asyncio cho I/O-bound, processes cho CPU-bound; đừng gọi hàm blocking trong `async def`.
