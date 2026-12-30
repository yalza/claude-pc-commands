# Thực thi và nghiệm thu cho /pc và /pcq

## Chuẩn bị và chọn phép thử

Nếu tiếp tục task đã có, [khôi phục bản ghi](pc-recovery.md) trước khi chọn bước tiếp theo. Với task mới, Claude kiểm một lần workspace/worktree, trạng thái Git nếu có, thay đổi sẵn có, cách gọi runtime đang cài, file/symbol có thể tái dùng và lệnh kiểm liên quan. Giữ snapshot từ [cấu hình Codex](codex-settings.md). Đọc/quét lớn giao Explore hoặc subagent Unity chỉ đọc, dùng `haiku` khi chỉ cần tóm tắt. Với hoạt ảnh, áp dụng [hướng dẫn chuyển động](../skills/qcanim/motion.md). Với VFX/texture, áp dụng [quy trình VFX](vfx/workflow.md).

Chọn **một tiêu chí đã có** mà hiểu sai sẽ tốn công sửa nhất. Ghi `first_check` gồm `criterion_id | điểm vào và đầu vào thật | kết quả mong đợi | cách lấy bằng chứng`. Với việc nhỏ, dùng luôn phép thử nghiệm thu ngắn nhất. Ví dụ lỗi nhận thưởng hai lần cần bấm nút hai lần rồi đếm số phần thưởng qua luồng thật. Với cổng VFX tái sử dụng, kích hoạt → khép → kích hoạt lại cùng instance và kiểm hạt còn sót. Với đầu ra là file, mở file bằng công cụ đích. Chọn phép thử theo brief.

## Bàn giao sau khi duyệt

- Claude là bên duy nhất ghi `~/.claude/pc-handoffs/<task_id>.json`. Dùng ID an toàn cho tên file. Lưu phạm vi đã duyệt, workspace/project tuyệt đối, baseline, snapshot, tiêu chí, owner, `retry_limit: 10`, trạng thái và `retry_used` từng item. Mỗi record phải có `state_version`, `workflow_state`, `next_action`, `delegate_required` và `continuation_capsule`. Capsule là bản tóm tắt tự đủ gồm ít nhất `task_id`, `plan_version`, `workspace`, `item_id`, `claimed_paths`, `acceptance`, `codex_settings`, `last_attempt_id`, `last_result`, `remaining`, `blocked_reason` và `updated_at`. Task pool nhiều lane có thêm manifest riêng `<task_id>.pool.json` theo [quy trình task pool](pc-task-pool.md). Chỉ coordinator ghi task record. Tool pool ghi trạng thái lane và event vào manifest bằng cập nhật nguyên tử, để nhiều executor không cùng sửa một file handoff.
- Ghi capsule trước khi dispatch với `workflow_state: ready_to_dispatch`, `next_action: dispatch_codex` và `delegate_required: true`. Ngay trước khi gọi executor, ghi lại `workflow_state: codex_running` cùng `last_attempt_id`; không gọi mutation nếu checkpoint này không lưu được. Ghi mỗi checkpoint thành một record nguyên vẹn trước khi bước kế tiếp có thể chạy. Chỉ sau khi output cuối của đúng `attempt_id` đã được ghi mới chuyển cờ này sang `false`, cập nhật `last_result` và đặt `next_action` cho bước review, retry hoặc kết thúc. Ghi capsule sau mỗi kết quả/review và trước một bước đọc lớn có thể làm context phình to. Thao tác ghi phải hoàn tất trước khi gọi executor và sau khi nhận output. Dẫn đường dẫn artifact, loại thông tin bí mật khỏi bản ghi. Nếu lưu thất bại, coi task là `blocked`, báo rõ và không giả vờ đã bàn giao.
- Gửi [gói REQUEST/RESULT và chỉ dẫn write](handoff-contract.md) tự đủ ngữ cảnh cùng code map, lệnh kiểm và ca thử. Trong prompt write đầu, yêu cầu executor chạy `first_check` ngay khi phần triển khai tối thiểu chạy qua điểm vào đã chốt, lưu kết quả và artifact/log có thời điểm, sửa nếu lệch rồi hoàn tất phạm vi cùng các kiểm tra bắt buộc ngay trong lượt đó. Nếu chưa chạy được, ghi lý do và tiếp tục phần độc lập trong phạm vi. Ca thử đầu nằm trong lượt đã duyệt.
- Mỗi lượt sửa, executor xác nhận đúng worktree và, nếu thao tác Unity, xác nhận đúng project/quyền bằng phép đọc trong chính phiên đó. Chỉ một writer được ghi trên cùng workspace, project, artifact hoặc tiến trình build tại một thời điểm. Khi task có các nhánh độc lập, coordinator phải tạo manifest rồi chạy `pc-task-pool.cjs init` và `launch` để Claude và Codex được giao đồng thời trên worktree riêng. Trong lúc Codex write đang chạy, Claude được tiếp tục read-only review, phân tích caller/callee, chuẩn bị test/fixture, hoặc write phần được phân quyền trên worktree riêng. Chỉ dựng barrier trước khi kiểm tra phụ thuộc trên workspace đã bị sửa hoặc khi tích hợp các nhánh. Dùng `status` sau khi lane ghi RESULT, không dùng polling, heartbeat hoặc `/pcstatus` để giả lập tiến độ. Gọi Agent ở foreground cho task một lane hoặc retry cùng workspace. Dùng phiên mới cho task mới (`--fresh` nếu hỗ trợ).

## Kiểm tra chéo sau khi chạy song song

- Mỗi lane trả về checkpoint ngắn khi có đầu ra có thể kiểm và RESULT theo hợp đồng gồm file đã sửa, lệnh kiểm, kết quả, giả định và phần còn lại. Không đánh dấu task đạt chỉ vì một lane đã xong.
- Khi một lane hoàn tất, lane kia nhận diff và artifact của lane đó để kiểm tra chéo. Đối chiếu tiêu chí, callers/callees, hợp đồng API, test, regression và yêu cầu phi chức năng. Nếu lane kia chưa thể kiểm phần phụ thuộc, ghi `awaiting_cross_check` thay vì pass.
- Điều phối viên tích hợp các worktree theo ownership, xử lý conflict bằng bằng chứng và chạy lại kiểm tra trên bản đã hợp nhất. Chỉ `accepted` sau khi cross-check và kiểm tra cuối hoàn tất.

## Task pool nhiều worktree

- Đọc [quy trình task pool bền vững](pc-task-pool.md). Đây là đường chạy mặc định cho hai lane trở lên,
  gồm cả pool có lane Codex và lane Claude. Không coi `task-grid` bên ngoài là scheduler bắt buộc.
- Với task có nhiều item, tạo pool gồm nhiều lane Codex và Claude sau khi scope được duyệt. Gán `task_id`, `owner`, `worktree`, `branch`, `base_commit`, `claimed_paths`, `depends_on`, `priority`, `resource_class` và `barrier` cho từng lane.
- Scheduler phân bổ lane theo round-robin hoặc lane ít tải nhất. Giới hạn concurrency theo CPU, RAM, Unity license, quota và build slot. Lane bị giới hạn tài nguyên được xếp queue, còn lane độc lập vẫn tiếp tục.
- Mỗi lane chỉ ghi path đã claim trong worktree riêng. Main checkout, Unity MCP, artifact dùng chung và build process vẫn dùng một writer. Không dùng cùng worktree cho hai lane write.
- Sau khi lane hoàn tất, owner còn lại kiểm tra chéo diff, artifact, test và regression. Integrator merge theo dependency order trong integration worktree sạch, resolve conflict rồi chạy final checks. Chỉ `accepted` sau khi mọi barrier và cross-check bắt buộc đạt.

## Quyết định sau khi nhận kết quả

Claude đối chiếu diff và từng tiêu chí trên bản hiện hành. Đối với Unity có sửa script, chờ compile xong rồi kiểm console, wiring và hành vi ở project đích. Đối với UI/VFX, xem sản phẩm render thực. Dùng lại bằng chứng còn đúng workspace, nội dung và môi trường. Mỗi item giữ trạng thái thực thi (`done_verified`, `done_unverified`, `partial`, `failed`, `blocked`) riêng với `review_status`. Khi có lane song song, ghi thêm `cross_check_by` và `conflict_status`. Báo ai thực hiện, đã kiểm gì và phần còn thiếu.

| Điều Claude xác minh được | Hành động |
| --- | --- |
| Đủ bằng chứng sau lần sửa cuối, mọi tiêu chí bắt buộc đạt, hết `must_fix` | Ghi `accepted` và kết thúc. |
| Chỉ thiếu log, ảnh, video, test chưa chạy hoặc bằng chứng đã cũ | Giữ `pending`. Sau khi lane tạo artifact dừng, lấy artifact đúng bản hoặc chạy lại đúng phép kiểm. Gắn bằng chứng với item và attempt tạo ra bản đang kiểm. Nếu cần nhờ Codex đọc artifact, giao **READ-ONLY**, có attempt ID riêng tham chiếu lượt gốc. Việc kiểm này dùng **0 write retry**. Quyền xác minh cho phép tạo log/bản quay thử trong phạm vi, không cấp quyền sửa sản phẩm. |
| Quan sát được kết quả sai, thiếu phần triển khai đã cam kết hoặc có regression do thay đổi | Ghi `changes_requested`. Gom `must_fix` theo nguyên nhân cùng expected, actual, bước tái hiện và bằng chứng. Với nhánh Codex, xử lý trong ngân sách của [quy trình sửa lỗi](pc-recovery.md). Sau sửa, kiểm phần bị ảnh hưởng và các tiêu chí còn bỏ ngỏ. |
| Thiếu quyền, công cụ, đầu vào bắt buộc hoặc chưa biết lượt cũ đã dừng | Ghi `blocked` cho phần bị ảnh hưởng và điều kiện tiếp tục. Đọc [quy trình phục hồi](pc-recovery.md) khi gặp timeout, lỗi gọi hoặc cần tiếp tục. |

Một lượt review có thể gặp nhiều loại trên. Thu bằng chứng khả dụng và gửi một gói lỗi đã xác nhận. Bằng chứng bổ sung cho thấy sai hành vi thì chuyển sang sửa lỗi. Bằng chứng bắt buộc vẫn thiếu thì chưa nghiệm thu. Áp dụng [hợp đồng bàn giao](handoff-contract.md) cho ID, phạm vi, phản biện và feedback. Nếu thiếu file hợp đồng, báo lỗi đóng gói, vẫn đối chiếu đúng task/plan/attempt và mọi tiêu chí trước khi nghiệm thu.

## Đo kết quả của một tác vụ

Trong bản ghi task, Claude cập nhật `pc_metrics` ở các bước vốn đã diễn ra. Dùng timestamp ISO 8601 có múi giờ từ sự kiện, log hoặc artifact. Giá trị chưa quan sát được để `null`.

| Trường | Ghi lúc nào |
| --- | --- |
| `approved_at` | Lúc người dùng duyệt phạm vi. |
| `first_evidence_at` | Lúc có kết quả đầu tiên kiểm được trên sản phẩm đã sửa. Lấy thời điểm của phép thử hoặc artifact, kể cả khi ca thử lệch và executor đã sửa tiếp. Nếu bằng chứng đầu xuất hiện lúc Claude kiểm lại hoặc trong lượt retry, dùng mốc đó. Bản tái hiện trước khi sửa chỉ là baseline. Nếu các đồng hồ không đối chiếu được, để trống. |
| `first_review_status` | Kết luận đầu tiên của Claude sau khi review bản sản phẩm đã bàn giao, ở cấp toàn task, một trong `accepted`, `changes_requested`, `blocked`. Thu thêm bằng chứng trên cùng bản có thể hoàn tất trong lần review đó. Khi chưa review hoặc còn pending để trống. Giữ nguyên kết luận đầu qua các lượt sau. |
| `accepted_at` | Lúc Claude nghiệm thu toàn bộ đầu ra trên bản hiện hành. |

Giữ các mốc qua retry, resume và chuyển /pcq sang /pc. Nếu người dùng duyệt phạm vi hoặc tiêu chí mới làm thay đổi đầu ra, lưu số đo cũ theo phiên bản plan rồi bắt đầu số đo cho phạm vi mới, giữ nguyên ngân sách retry. Bản ghi cũ thiếu mốc để trống. Ghi riêng thời gian chờ duyệt, phase, số handoff/retry khi quan sát được. Thời gian từ dispatch đến kết quả gồm cả thời gian chờ runtime. Không lấy thời điểm phản hồi làm thời điểm tạo artifact hay gọi status để lấy số liệu.
