---
description: (pc quick) Claude lên plan ngắn → duyệt nhanh → Codex và Claude chạy nhánh độc lập → verify tối thiểu. Bỏ review chéo plan, vẫn kiểm tra chéo kết quả.
argument-hint: "[--model <id|default>] [--effort <value|default>] <mô tả task nhẹ cần làm>"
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

1. Claude khảo sát phạm vi hẹp và lập plan một đoạn gồm mục tiêu, vị trí sửa, tiêu chí nghiệm thu và ca thử đầu tiên (`first_check`). Với task lớn, nhiều rủi ro hoặc ảnh hưởng nhiều hệ thống, chuyển sang [/pc](pc.md). Nếu đã có bản ghi, mang theo phạm vi đã duyệt, snapshot và ngân sách retry còn lại.
2. Trình plan bằng `AskUserQuestion` với hai lựa chọn `Giao Codex` / `Sửa plan`. Nếu người dùng muốn chỉnh, cập nhật và trình lại. Nhánh nhanh bỏ lượt Codex phản biện plan.
3. Sau khi duyệt, nếu phạm vi có các item độc lập, tạo manifest theo [task pool bền vững](../references/pc-task-pool.md), gán worktree, branch, claimed paths, dependency và resource class cho từng lane, rồi chạy `node ${CLAUDE_PLUGIN_ROOT}/scripts/pc-task-pool.cjs init --manifest <pool>` tiếp theo `launch`. Hai lệnh này tạo hoặc tái sử dụng worktree và mở các lane Codex, Claude ready cùng lúc. Claude xử lý item độc lập ở worktree riêng hoặc chạy phân tích, chuẩn bị test và kiểm tra read-only. Không cho hai agent ghi cùng file, artifact, project hoặc tiến trình build. Với task chỉ có một item không thể tách an toàn, vẫn tạo manifest một lane để compact có thể phục hồi đúng `attempt_id`. Nhập kết quả tại barrier, kiểm tra chéo theo owner đối diện rồi Claude nghiệm thu theo quy trình thực thi ở trên.

