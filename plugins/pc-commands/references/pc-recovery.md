# Phục hồi một lượt PC

Đọc khi tiếp tục task đã có bản ghi, có lỗi thực thi/xác minh, hoặc mất kết quả. Claude điều phối theo từng `item_id`.

## Khôi phục đúng trạng thái

1. Đọc bản ghi của task và đối chiếu worktree, project, plan, diff gồm cả thay đổi chưa commit, owner và trạng thái lượt gần nhất. Giữ snapshot model/effort, bằng chứng còn hiệu lực và lịch sử thử. Nếu là bản ghi cũ có giới hạn 5, nâng `retry_limit` lên 10, giữ nguyên `retry_used`. Đổi lệnh, phiên hoặc tên hạng mục vẫn dùng cùng ngân sách. Lưu thay đổi yêu cầu theo [hợp đồng](handoff-contract.md).
2. Nếu timeout hoặc output rỗng, xác nhận lượt trước đã kết thúc qua kết quả gọi hoặc bằng chứng vòng đời của đúng tiến trình. Khi cần dừng, chỉ dừng đúng executor đã xác định và kiểm chứng đã dừng. Nếu chưa xác nhận được, giữ `blocked`, tuyệt đối không khởi chạy writer khác hoặc fallback. Khi đã dừng, kiểm tra diff/asset thực trước khi quyết định việc còn thiếu.
3. Chỉ dùng `--resume` khi wrapper hỗ trợ và phiên cuối đã kết thúc thuộc đúng task **và** workspace, không có lượt khác chạy xen vào. Wrapper ánh xạ sang `--resume-last`. Khi không chứng minh được phiên đúng, dùng lượt mới tự đủ ngữ cảnh (`--fresh` nếu hỗ trợ). Ghi định danh phiên khi runtime cung cấp và cần để đối chiếu. Gửi phạm vi, tiêu chí, snapshot, phần đã đạt, lỗi mới nhất, cách đã thử và ngân sách còn lại kể cả khi resume.

## Chẩn đoán và sửa

- Phân loại `error_kind` (`implementation`, `verification`, `transient`, `environment`, `permission`, `quota`, `unknown`), lưu `error_signature`, `consecutive_same_error`, bằng chứng và `next_action`. Nếu cú gọi mất kết quả nhưng bản sửa đã có, dùng nhánh kiểm chứng trong [quy trình thực thi](pc-execution.md). Thiếu định dạng/ID thì khôi phục liên kết đúng nguồn trước khi xét phải sửa sản phẩm.
- Nếu bị chặn bởi quyền, quota, model/effort hoặc tài nguyên ngoài, ghi điều kiện để tiếp tục. Lỗi cấu hình xử lý theo [cấu hình Codex](codex-settings.md). Lỗi tạm thời tôn trọng Retry-After nếu có. Sau hai lần liên tiếp cùng lỗi chưa tiến triển, lần thử kế tiếp phải đổi chẩn đoán hoặc cách làm có căn cứ.
- Với phần thực thi còn thiếu hoặc sai, sau khi xác nhận writer cũ đã dừng, Claude giao một lượt foreground `codex:codex-rescue` với `--write` và snapshot đã duyệt. Kèm gói handoff và chỉ dẫn write trong hợp đồng, lỗi có bằng chứng cùng các cách đã thử. Nêu `Retry n/10`. Lượt đầu có `retry_used = 0`, tối đa 10 **write retry** sau đó cho mỗi item. Ghi nhận mỗi write retry thực sự đã gọi, kể cả lỗi gọi hoặc không nhận output, theo từng item được giao sửa. Kiểm chứng chỉ đọc, lượt review plan và chờ điều kiện bên ngoài không tiêu hao retry. Lỗi cấu hình bị từ chối không đổi model hoặc tiêu hao retry.
- Giữ đúng một writer, giữ nguyên phần đã đạt. Dừng retry từng item ngay khi đạt. Chỉ sau đủ 10 retry vẫn thất bại, Claude mới được làm bù phần còn lỗi trong phạm vi, quyền và project đã xác minh. Ghi ai làm, cách đã thử và kiểm lại bằng chứng sau fallback. Nhánh người dùng chủ động chọn Claude tự làm trong /pc thực hiện theo lựa chọn đã duyệt.
