---
description: Tạo và nghiệm thu video creative theo reference và mô tả với matrix tiêu chí, overlay review và vòng sửa có bằng chứng.
argument-hint: "[--model <id|default>] [--effort <value|default>] <brief, đường dẫn reference hoặc asset>"
---

Áp dụng skill `${CLAUDE_PLUGIN_ROOT}/skills/creative-video-verify/SKILL.md` cho yêu cầu sau.

$ARGUMENTS

Parse `--model` và `--effort` ở đầu lệnh trước brief. Nếu không có, dùng snapshot `/pcset` hiện tại. Ghi nguyên model và effort vào manifest của take.

Đây là workflow cần độ chính xác cao. Dùng `${CLAUDE_PLUGIN_ROOT}/commands/pc.md` cho plan, handoff, thực thi và review. Chỉ dùng `${CLAUDE_PLUGIN_ROOT}/commands/pcq.md` cho thao tác nhỏ trên một take đã có manifest và reference-analysis hoàn chỉnh.

Trước khi giao executor, plan phải chốt reference, brief, output contract, acceptance matrix, shot proof, `first_check`, ngưỡng pass/fail, chính sách retry, điều kiện dừng và đường dẫn tuyệt đối tới asset. Nếu có reference video, lấy metadata và anchors trước khi viết shot list. Nếu có audio, kiểm tra provider hoặc tách audio để phân tích riêng.

Handoff bắt buộc yêu cầu executor giữ take cũ, tạo proof shot trước rough cut, lưu `reference-analysis.json`, `acceptance-matrix.csv`, `shotlist.csv`, manifest và bằng chứng overlay hoặc playback. Mỗi lượt sửa chỉ thay một nguyên nhân chính. Không gọi render là final khi chưa có `qa/report.json`, metadata kiểm chứng và mọi tiêu chí mandatory ở trạng thái `pass`.

Sau khi executor trả kết quả, mở bản render thực tế, kiểm theo từng anchor và ghi rõ timestamp hoặc frame. Nếu fail, gửi lại nguyên nhân và take mới theo retry loop của skill. Khi thiếu renderer, asset, reference hoặc bằng chứng playback, bàn giao trạng thái `blocked` cùng điều kiện tiếp tục.

