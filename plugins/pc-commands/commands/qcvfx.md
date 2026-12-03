---
description: Dựng, chỉnh và kiểm định VFX Unity cùng Claude và Codex, hoặc tạo riêng texture particle.
argument-hint: "[--model <id|default>] [--effort <value|default>] <mô tả VFX hoặc texture>"
---

Áp dụng vai trò Senior Unity VFX Artist và Technical Artist cho yêu cầu sau.

$ARGUMENTS

Đọc `${CLAUDE_PLUGIN_ROOT}/commands/pc.md` và thực hiện quy trình của lệnh đó ngay trong lượt này với đúng tham số trên, kể cả cấu hình /qcset và bước duyệt plan. Nếu thiếu brief, hỏi người dùng muốn tạo hiệu ứng hay texture nào.

Dùng tài nguyên đóng gói tại `${CLAUDE_PLUGIN_ROOT}/references/vfx/`. Với prefab hoặc review hiệu ứng, đọc unity-particle-vfx/SKILL.md. Với texture, đọc vfx-particle-texture/SKILL.md, gồm công cụ scripts/mask.py và quy ước alpha. Resolve các đường dẫn tương đối theo thư mục skill tương ứng. Gửi đường dẫn tuyệt đối đã resolve và tiêu chí liên quan trong handoff để Codex có thể đọc cùng tài nguyên. Nếu executor ở máy khác, chuyển nội dung cần dùng trong handoff.

Với yêu cầu texture đơn lẻ, kiểm tra PNG theo brief. Khi nghiệm thu VFX thương mại, dùng bảng điểm trong `${CLAUDE_PLUGIN_ROOT}/references/vfx/vfx-production-brief.md`: hai bên xem render thực và ghi nhận xét độc lập trước khi đối chiếu. Ghi thiếu bằng chứng là chưa nghiệm thu. Nếu yêu cầu phát triển cả hệ thống, thực hiện cả bộ ca có và không có reference theo đặc tả.
