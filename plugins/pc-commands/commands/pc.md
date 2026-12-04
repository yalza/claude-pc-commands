---
description: Lên plan → Codex review → Codex thực thi (kể cả Unity qua MCP) → Claude verify + làm bù khi Codex fail
argument-hint: "[--model <id|default>] [--effort <value|default>] <mô tả task cần làm>"
---

$ARGUMENTS

Đọc một lần [cấu hình Codex](../references/codex-settings.md), [hợp đồng bàn giao](../references/handoff-contract.md) và [quy trình thực thi](../references/pc-execution.md), tính từ `${CLAUDE_PLUGIN_ROOT}/commands/`. Parse option đầu lệnh trước. Nếu phần task còn trống, hỏi người dùng muốn làm gì. Khi tiếp tục task cũ, khôi phục đúng bước đang dở.

1. Claude khảo sát đủ để lập plan. Chốt phạm vi, tiêu chí nghiệm thu, điểm bắt đầu trong repo và ca cần thử đầu tiên (`first_check`).
2. Gọi Agent `codex:codex-rescue` **ở foreground**, truyền snapshot model/effort và toàn văn plan để **READ-ONLY review**. Yêu cầu chỉ ra rủi ro, giả định sai và ca thử có thể phát hiện chúng. Lượt này chỉ đọc, bỏ cờ `--write`. Chờ kết quả trực tiếp. Claude đối chiếu góp ý với repo rồi chỉnh plan, nêu ngắn lý do tiếp thu hoặc bác bỏ.
3. Trình plan cuối bằng `AskUserQuestion` với ba lựa chọn `Duyệt & giao Codex`, `Sửa plan`, `Claude tự làm (không Codex)`. Chỉ bắt đầu sửa sản phẩm sau khi người dùng duyệt. Nếu chọn sửa plan, chỉnh theo phản hồi rồi trình lại. Với phạm vi đã được duyệt, chỉ xin duyệt phần thay đổi cần quyết định mới.
4. Khi chọn Codex, giao một lượt `codex:codex-rescue` foreground với `--write` cho phần đã duyệt. Khi người dùng chọn Claude tự làm, Claude thực hiện cùng ca thử đầu, thu bằng chứng và kiểm lại toàn bộ tiêu chí. Với cả hai lựa chọn, áp dụng quy trình thực thi và nghiệm thu ở trên.

