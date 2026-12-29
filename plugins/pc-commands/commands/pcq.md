---
description: (pc quick) Claude lên plan ngắn → duyệt nhanh → Codex và Claude chạy nhánh độc lập → verify tối thiểu. Bỏ review chéo plan, vẫn kiểm tra chéo kết quả.
argument-hint: "[--model <id|default>] [--effort <value|default>] <mô tả task nhẹ cần làm>"
---

$ARGUMENTS

Đọc một lần [cấu hình Codex](../references/codex-settings.md), [hợp đồng bàn giao](../references/handoff-contract.md) và [quy trình thực thi](../references/pc-execution.md), tính từ `${CLAUDE_PLUGIN_ROOT}/commands/`. Parse option đầu lệnh trước. Nếu phần task còn trống, hỏi người dùng muốn làm gì. Khi tiếp tục task cũ, khôi phục đúng bước đang dở.

1. Claude khảo sát phạm vi hẹp và lập plan một đoạn gồm mục tiêu, vị trí sửa, tiêu chí nghiệm thu và ca thử đầu tiên (`first_check`). Với task lớn, nhiều rủi ro hoặc ảnh hưởng nhiều hệ thống, chuyển sang [/pc](pc.md). Nếu đã có bản ghi, mang theo phạm vi đã duyệt, snapshot và ngân sách retry còn lại.
2. Trình plan bằng `AskUserQuestion` với hai lựa chọn `Giao Codex` / `Sửa plan`. Nếu người dùng muốn chỉnh, cập nhật và trình lại. Nhánh nhanh bỏ lượt Codex phản biện plan.
3. Sau khi duyệt, nếu phạm vi có các item độc lập, tạo task pool và dùng cơ chế dispatch concurrent/background mà runtime hỗ trợ để giao nhiều lane Codex và nhiều lane Claude các ownership riêng cùng lúc. Gán worktree, branch, claimed paths, dependency và resource class cho từng lane. Claude xử lý item độc lập ở worktree riêng hoặc chạy phân tích, chuẩn bị test và kiểm tra read-only. Không cho hai agent ghi cùng file, artifact, project hoặc tiến trình build. Với task chỉ có một item không thể tách an toàn, Codex vẫn write một mình còn Claude làm các bước chuẩn bị không ghi song song. Nhập kết quả tại barrier, kiểm tra chéo theo owner đối diện rồi Claude nghiệm thu theo quy trình thực thi ở trên.

