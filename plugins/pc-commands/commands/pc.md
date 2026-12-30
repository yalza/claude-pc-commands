---
description: Lên plan → Codex review → Codex và Claude chạy các nhánh độc lập song song → tích hợp + Claude verify
argument-hint: "[--model <id|default>] [--effort <value|default>] <mô tả task cần làm>"
---

$ARGUMENTS

## Bootstrap bắt buộc khi bắt đầu hoặc sau khi context bị compact

Hãy coi phiên hiện tại là stateless. Trước khi khảo sát, trả lời tiếp hoặc gọi Agent, đọc bản ghi
khớp workspace trong `~/.claude/pc-handoffs/` và `continuation_capsule` của task. Nếu chưa có bản ghi
khớp, đây là task mới và phải tạo record cùng capsule trước khi lập plan. Capsule phải có
`state_version`, `workflow_state`, `next_action`, `delegate_required`, `item_id`, `claimed_paths`,
`last_attempt_id`, `remaining` và `updated_at`. Ghi checkpoint trước và sau mỗi handoff/review.
Sau khi đọc capsule, đọc các tài liệu bắt buộc được nêu dưới đây trước khi dựng REQUEST hoặc gọi
Agent.
Nếu là `codex_running`, trước hết xác minh executor của đúng `last_attempt_id` đã dừng. Khi chưa có
bằng chứng, không dispatch trùng và ghi `blocked` cho cùng scope. Khi đã dừng, cập nhật capsule rồi
mới đánh giá bước kế tiếp. Chỉ khi `workflow_state: ready_to_dispatch` và `delegate_required: true`,
đồng thời scope đã được user duyệt, mới dựng lại REQUEST tự đủ và giao `codex:codex-rescue`. Không
hỏi duyệt lại, coi đây là task mới, hoặc tự làm thay phần Codex đã nhận. Nếu chưa qua cổng duyệt,
giữ trạng thái `awaiting_user_approval` và chỉ trình đúng cổng đó.

Đọc một lần [cấu hình Codex](../references/codex-settings.md), [hợp đồng bàn giao](../references/handoff-contract.md), [quy trình thực thi](../references/pc-execution.md) và [quy trình phục hồi](../references/pc-recovery.md), tính từ `${CLAUDE_PLUGIN_ROOT}/commands/`. Parse option đầu lệnh trước. Nếu phần task còn trống, hỏi người dùng muốn làm gì. Khi tiếp tục task cũ, khôi phục đúng bước đang dở.

1. Claude khảo sát đủ để lập plan. Chốt phạm vi, tiêu chí nghiệm thu, điểm bắt đầu trong repo và ca cần thử đầu tiên (`first_check`).
2. Gọi Agent `codex:codex-rescue` **ở foreground**, truyền snapshot model/effort và toàn văn plan để **READ-ONLY review**. Yêu cầu chỉ ra rủi ro, giả định sai và ca thử có thể phát hiện chúng. Lượt này chỉ đọc, bỏ cờ `--write`. Chờ kết quả trực tiếp. Claude đối chiếu góp ý với repo rồi chỉnh plan, nêu ngắn lý do tiếp thu hoặc bác bỏ.
3. Trình plan cuối bằng `AskUserQuestion` với ba lựa chọn `Duyệt & giao Codex`, `Sửa plan`, `Claude tự làm (không Codex)`. Chỉ bắt đầu sửa sản phẩm sau khi người dùng duyệt. Nếu chọn sửa plan, chỉnh theo phản hồi rồi trình lại. Với phạm vi đã được duyệt, chỉ xin duyệt phần thay đổi cần quyết định mới.
4. Khi chọn Codex, phân rã phần đã duyệt thành task pool gồm các item độc lập trước khi dispatch. Tạo manifest theo [task pool bền vững](../references/pc-task-pool.md) tại `~/.claude/pc-handoffs/<task_id>.pool.json`, gán owner, worktree, branch, claimed paths, dependency và resource class cho từng lane, rồi chạy `node ${CLAUDE_PLUGIN_ROOT}/scripts/pc-task-pool.cjs init --manifest <pool>`. Chỉ sau khi `init` pass mới chạy `launch` một lần để mở tất cả lane ready cùng lúc. Mỗi lane chỉ ghi path đã claim và log riêng. Không để hai agent ghi cùng file, artifact, project hoặc tiến trình build. Khi người dùng chọn `Claude tự làm (không Codex)`, Claude vẫn dùng manifest và worktree cho các item write nhưng không đưa lane Codex vào pool. Sau compact, đọc task record và pool manifest trước, chạy `status`, rồi tiếp tục lane có `delegate_required: true` mà không hỏi duyệt lại. Nhập các nhánh tại barrier, kiểm tra chéo theo owner đối diện rồi áp dụng quy trình thực thi và nghiệm thu ở trên.

