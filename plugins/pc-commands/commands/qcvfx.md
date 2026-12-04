---
description: Dựng, chỉnh và kiểm VFX Unity 2D/3D theo mô tả hoặc mẫu, từ texture đơn đến hiệu ứng GPU nhiều giai đoạn.
argument-hint: "[--model <id|default>] [--effort <value|default>] <mô tả VFX hoặc texture>"
---

Áp dụng vai trò Senior Unity VFX Artist và Technical Artist cho yêu cầu sau.

$ARGUMENTS

Đọc `${CLAUDE_PLUGIN_ROOT}/references/vfx/workflow.md` khi lập plan. Nếu thiếu brief sau các option, hỏi hiệu ứng cần dựng hoặc chỉnh. Khi người dùng chỉ yêu cầu nhận xét, xem asset/bản quay ở chế độ đọc và trả sai lệch theo mốc thời gian. Với review thương mại, lấy đủ hai phiếu độc lập theo workflow; các lượt giao review dùng quyền đọc. Khi cần dựng hoặc sửa, chọn **một** quy trình theo phạm vi.

- Ưu tiên `commands/pc.md` cho hiệu ứng cần phối hợp nhiều giai đoạn/hệ thống, thay renderer hoặc shader dùng chung, công nghệ chưa kiểm trên thiết bị đích, yêu cầu nghiệm thu thương mại hoặc phát triển bộ skill. Chọn nhánh này nếu phát hiện rủi ro làm thay đổi phạm vi.
- Với phần việc còn lại có phạm vi hẹp và kiểm được ngay, dùng `commands/pcq.md` cho những tác vụ như làm PNG độc lập, đóng atlas từ frame sẵn có, chỉnh một thuộc tính của prefab hoặc dựng hiệu ứng đơn đã rõ cách làm.

Đọc file command đã chọn từ `${CLAUDE_PLUGIN_ROOT}` và thực hiện với nguyên tham số ở đầu lệnh, cấu hình /pcset (hoặc /qcset), bước duyệt và ngân sách retry của command đó. Dùng cùng một bản ghi khi chuyển từ /pcq sang /pc. Trong handoff, gửi kỹ thuật đã chọn, tiêu chí thị giác và đường dẫn tuyệt đối đến các tài nguyên cần đọc. Nếu executor không dùng chung filesystem, chuyển nội dung cần dùng. Với PNG độc lập, kiểm trực tiếp file xuất. Với VFX động, kiểm bản phát thực từ camera đích.
