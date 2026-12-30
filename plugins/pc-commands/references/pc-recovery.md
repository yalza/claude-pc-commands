# Phục hồi một lượt PC

Đọc khi tiếp tục task đã có bản ghi, có lỗi thực thi/xác minh, hoặc mất kết quả. Claude điều phối theo từng `item_id`.

## Bootstrap bắt buộc sau khi mất context

Hội thoại không phải là nguồn trạng thái đáng tin cậy. Context compaction, phiên mới hoặc việc
Claude được khởi động lại đều phải được coi như một lần khôi phục từ đầu. Trước khi trả lời tiếp,
khảo sát thêm, hoặc thực hiện bất kỳ thay đổi nào, Claude phải đọc các bản ghi trong
`~/.claude/pc-handoffs/` và chọn bản ghi đang hoạt động của workspace hiện tại. Không dùng nội dung
trong trí nhớ phiên cũ để quyết định task còn phải giao cho Codex hay không.
Nếu task có nhiều lane, đọc thêm manifest `<task_id>.pool.json` và chạy `pc-task-pool.cjs status --manifest`
trước khi giao việc. Manifest là nguồn sự thật về worktree, path lock, dependency, PID và trạng thái
từng lane. Không suy ra lane đã xong từ việc một cửa sổ terminal đã đóng.
Nếu không có bản ghi khớp task mới, tạo record và capsule trước khi lập plan; quy tắc bootstrap vẫn
áp dụng từ checkpoint đầu tiên.

Mỗi bản ghi đang hoạt động phải có một trường **`continuation_capsule`** ngắn, tự đủ ngữ cảnh và được ghi
trước khi dispatch, sau mỗi kết quả, sau mỗi lần review, và trước một bước có thể làm context phình
to. Capsule tối thiểu có `state_version`, `task_id`, `plan_version`, `workspace`, `workflow_state`, `next_action`,
`delegate_required`, `owner`, `item_id`, `claimed_paths`, `acceptance`, `retry_used`,
`codex_settings`, `last_attempt_id`, `last_result`, `remaining`, `blocked_reason` và
`updated_at`. Có thể giữ lịch sử dài riêng, nhưng capsule phải đủ để tạo lại một prompt handoff.

`workflow_state` dùng các giá trị sau để phiên mới không phải suy luận từ văn bản tự do:

- `planning` hoặc `awaiting_user_approval` chỉ được tiếp tục lập kế hoạch hoặc chờ đúng cổng duyệt.
- `ready_to_dispatch` luôn có `delegate_required: true`. Claude phải lập lại REQUEST tự đủ và giao
  `codex:codex-rescue` trong lượt hiện tại khi phạm vi đã được duyệt. Không hỏi lại user và không
  tự làm thay phần Codex đã được giao.
- `codex_running` giữ một writer duy nhất và không được dispatch thêm trong trạng thái này. Chỉ sau
  khi có bằng chứng lượt trước đã kết thúc mới chuyển lại `ready_to_dispatch`. Nếu không xác nhận
  được, chuyển `blocked` cho cùng scope, không tạo mutation chồng.
- `awaiting_cross_check` hoặc `changes_requested` phải giữ owner, ID và bằng chứng hiện hành. Sau
  khi executor đã dừng, giao lại Codex với gói lỗi/tiêu chí cụ thể theo ngân sách còn lại.
- `blocked` chỉ dừng phần bị ảnh hưởng và phải ghi điều kiện khôi phục. Không dispatch khi còn
  `blocked`, kể cả `delegate_required` vẫn là `true`. Chỉ sau khi blocker được giải quyết, đã xác
  nhận writer cũ dừng và chuyển lại `ready_to_dispatch` mới được gọi Codex. Các lane không chồng lấn
  vẫn có thể tiếp tục.
- `accepted` hoặc `stopped` là trạng thái kết thúc. Không tự mở lại task nếu user không yêu cầu.

`delegate_required` chỉ được chuyển từ `true` sang `false` sau khi output cuối của Codex đã được
ghi vào bản ghi cùng `attempt_id`. Không được xóa cờ này vì context đã hết, vì output bị mất, hoặc
vì Claude không còn nhớ bước kế tiếp. Nếu bản ghi thiếu capsule, khôi phục metadata từ diff,
artifact và output đã nhận. Khi đã xác định phạm vi được duyệt nhưng chưa có RESULT, tạo capsule với
`ready_to_dispatch` và `delegate_required: true`; ghi `blocked` khi không thể xác định chắc chắn,
rồi tiếp tục từ bản ghi đã lưu. Không kết luận hoàn tất chỉ vì không còn nhớ một handoff.

Sau khi bootstrap, Claude thực hiện đúng `next_action` và ghi một checkpoint mới trước khi gọi
executor. Mọi prompt handoff phải được dựng lại từ capsule và hợp đồng bàn giao, không dựa vào
lịch sử hội thoại. Nếu có nhiều bản ghi hoạt động, chỉ tiếp tục bản ghi khớp workspace và task mà
user đang yêu cầu, còn các bản ghi khác giữ nguyên trạng thái.

Với pool nhiều lane, `launch` chỉ mở lane có dependency đã đạt và `delegate_required: true`. Các lane
độc lập được mở trong cùng một lệnh. Không chạy lại lane có `running`, `done`, `blocked` hoặc `failed`.
Lane `running` chỉ được chuyển về `ready_to_dispatch` sau khi đã xác minh executor cũ dừng và ghi event
khôi phục vào manifest.

Chuyển trạng thái theo thứ tự bền vững. Ghi `ready_to_dispatch` trước khi tạo handoff, ghi
`codex_running` cùng `attempt_id` ngay trước khi gọi executor, rồi chỉ ghi `awaiting_cross_check`
hoặc `changes_requested` sau khi RESULT đã được gắn đúng ID. Nếu không ghi được capsule ở bất kỳ
mốc nào, không dispatch mutation mới và giữ `delegate_required: true` cùng lý do `blocked` để phiên
sau phục hồi được.

## Khôi phục đúng trạng thái

1. Đọc bản ghi của task và đối chiếu worktree, project, plan, diff gồm cả thay đổi chưa commit, owner và trạng thái lượt gần nhất. Giữ snapshot model/effort, bằng chứng còn hiệu lực và lịch sử thử. Nếu là bản ghi cũ có giới hạn 5, nâng `retry_limit` lên 10, giữ nguyên `retry_used`. Đổi lệnh, phiên hoặc tên hạng mục vẫn dùng cùng ngân sách. Lưu thay đổi yêu cầu theo [hợp đồng](handoff-contract.md).
2. Nếu timeout hoặc output rỗng, xác nhận lượt trước đã kết thúc qua kết quả gọi hoặc bằng chứng vòng đời của đúng tiến trình. Khi cần dừng, chỉ dừng đúng executor đã xác định và kiểm chứng đã dừng. Nếu chưa xác nhận được, giữ `blocked` cho cùng file, vùng, workspace, artifact hoặc build process, nhưng các lane không chồng lấn vẫn có thể tiếp tục. Khi đã dừng, kiểm tra diff/asset thực trước khi quyết định việc còn thiếu.
3. Chỉ dùng `--resume` khi wrapper hỗ trợ và phiên cuối đã kết thúc thuộc đúng task **và** workspace, không có lane nào khác chạm cùng phạm vi. Wrapper ánh xạ sang `--resume-last`. Khi không chứng minh được phiên đúng, dùng lượt mới tự đủ ngữ cảnh (`--fresh` nếu hỗ trợ). Ghi định danh phiên khi runtime cung cấp và cần để đối chiếu. Gửi phạm vi, tiêu chí, snapshot, phần đã đạt, lỗi mới nhất, cách đã thử và ngân sách còn lại kể cả khi resume.

## Chẩn đoán và sửa

- Phân loại `error_kind` (`implementation`, `verification`, `transient`, `environment`, `permission`, `quota`, `unknown`), lưu `error_signature`, `consecutive_same_error`, bằng chứng và `next_action`. Nếu cú gọi mất kết quả nhưng bản sửa đã có, dùng nhánh kiểm chứng trong [quy trình thực thi](pc-execution.md). Thiếu định dạng/ID thì khôi phục liên kết đúng nguồn trước khi xét phải sửa sản phẩm.
- Nếu bị chặn bởi quyền, quota, model/effort hoặc tài nguyên ngoài, ghi điều kiện để tiếp tục. Lỗi cấu hình xử lý theo [cấu hình Codex](codex-settings.md). Lỗi tạm thời tôn trọng Retry-After nếu có. Sau hai lần liên tiếp cùng lỗi chưa tiến triển, lần thử kế tiếp phải đổi chẩn đoán hoặc cách làm có căn cứ.
- Với phần thực thi còn thiếu hoặc sai, sau khi xác nhận writer cũ đã dừng trên đúng workspace, Claude giao một lượt foreground `codex:codex-rescue` với `--write` và snapshot đã duyệt. Kèm gói handoff và chỉ dẫn write trong hợp đồng, lỗi có bằng chứng cùng các cách đã thử. Nêu `Retry n/10`. Lượt đầu có `retry_used = 0`, tối đa 10 **write retry** sau đó cho mỗi item. Ghi nhận mỗi write retry thực sự đã gọi, kể cả lỗi gọi hoặc không nhận output, theo từng item được giao sửa. Kiểm chứng chỉ đọc, lượt review plan và chờ điều kiện bên ngoài không tiêu hao retry. Lỗi cấu hình bị từ chối không đổi model hoặc tiêu hao retry. Các item độc lập ở worktree khác không cần chờ writer của item này.
- Giữ đúng một writer trên từng workspace/project/artifact, giữ nguyên phần đã đạt. Dừng retry từng item ngay khi đạt. Chỉ sau đủ 10 retry vẫn thất bại, Claude mới được làm bù phần còn lỗi trong phạm vi, quyền và project đã xác minh. Ghi ai làm, cách đã thử và kiểm lại bằng chứng sau fallback. Nhánh người dùng chủ động chọn Claude tự làm trong /pc thực hiện theo lựa chọn đã duyệt.
