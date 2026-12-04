---
name: qcanim
description: Tạo, sửa và quay hoạt ảnh Unity 2D hoặc 3D theo mô tả, ảnh, GIF hay video mẫu. Dùng cho AnimationClip, nhân vật, vật thể xoay, camera orbit hoặc xuất video từ animation có sẵn.
---

# Hoạt ảnh Unity theo mô tả

Yêu cầu của người dùng: $ARGUMENTS

Claude dùng quy trình trong `${CLAUDE_PLUGIN_ROOT}/commands/pc.md` với nguyên tham số đầu vào, gồm lựa chọn model/effort và bước duyệt plan. Nếu skill được gọi theo ngữ cảnh, dùng brief hiện tại. Khi đang ở trong một tác vụ PC đã có plan, bổ sung các tiêu chí hoạt ảnh vào tác vụ đó. Nếu chưa có brief, hỏi người dùng muốn thấy chuyển động nào và trên đối tượng nào.

Đọc [hướng dẫn dựng và nghiệm thu](motion.md). Đưa vào handoff phần áp dụng cho yêu cầu, đường dẫn asset/reference và đường dẫn tuyệt đối tới tài nguyên skill mà executor cần. Với executor ở máy khác, chuyển nội dung hoặc tài nguyên cần thiết qua kênh bàn giao hiện có. Codex thực thi trong đúng project, Claude mở bản quay mới nhất và đối chiếu từng tiêu chí với brief.

Phạm vi tùy yêu cầu. “Xoay vật” thay đổi hướng vật quanh pivot, “camera quay quanh” thay đổi góc nhìn, còn “quay clip đang có” giữ nguyên chuyển động và chỉ ghi hình. Nếu câu chữ và reference vẫn cho phép hai cách hiểu dẫn đến hai sản phẩm khác nhau, hỏi một câu ngắn ở bước lập plan.
