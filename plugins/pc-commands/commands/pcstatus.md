---
description: (deprecated) Không còn theo dõi trạng thái Codex; dùng kết quả handoff và verify trực tiếp.
---

Lệnh này đã được rút gọn để tiết kiệm token. Không truy vấn status/job của Codex. Đọc
`continuation_capsule` trong `~/.claude/pc-handoffs/` trước. Nếu `workflow_state` là
`ready_to_dispatch` và `delegate_required: true`, chạy lại command chính để dựng REQUEST và giao
Codex, không dùng `/pcstatus` thay cho handoff. Nếu là `codex_running` hoặc `blocked`, không tạo
writer mới. Hãy xem output của lượt handoff gần nhất; nếu không có output, chỉ chạy lại command chính
với prompt tự đủ sau khi xác nhận executor cũ đã dừng và chuyển capsule về `ready_to_dispatch`.

