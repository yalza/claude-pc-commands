---
description: Tạo mới hoặc reskin art cho Animal Makeover ASMR MiniGames với style lock, alpha QA và manifest.
argument-hint: "[--model <id|default>] [--effort <value|default>] <brief tạo art mới, reskin hoặc đường dẫn manifest>"
---

Áp dụng skill `${CLAUDE_PLUGIN_ROOT}/skills/animal-art/SKILL.md` cho yêu cầu sau.

$ARGUMENTS

Parse `--model` và `--effort` ở đầu lệnh trước brief. Nếu không có, dùng snapshot `/pcset` hiện tại. Model/effort được chuyển nguyên vẹn vào command `/pc` hoặc `/pcq` đã chọn.

Đọc thêm `${CLAUDE_PLUGIN_ROOT}/skills/animal-art/prompt-templates.md`, `${CLAUDE_PLUGIN_ROOT}/skills/animal-art/references/manifest.example.json` và `${CLAUDE_PLUGIN_ROOT}/skills/animal-art/references/level-art-contract.md`. Dùng `${CLAUDE_PLUGIN_ROOT}/commands/pc.md` cho level nhiều step, state-chain, mask, outfit hoặc thay art bible. Dùng `${CLAUDE_PLUGIN_ROOT}/commands/pcq.md` cho một asset hoặc repair nhỏ đã có reference và manifest.

Plan phải chốt `speed_profile` (`fast` hoặc `strict`) và mode (`new`, `reskin` hoặc `variant`), art bible, canonical character sheet, state-chain, operation mask, landmarks, canvas, padding, anchor, alpha/background, model, output và `first_check` trên một hero step. Sau khi user duyệt, handoff phải yêu cầu executor tạo/cập nhật manifest, chạy `validate_art.py`, lưu `qa.json`, giữ cả bản gốc và bản approved, rồi trả đường dẫn artifact. Claude mở file thật trên nền sáng và tối ở kích thước 100%, kiểm từng before/after step trong Unity và chỉ chấp nhận khi mọi acceptance criteria bắt buộc có bằng chứng.

Nếu backend image không hỗ trợ transparent output, ghi rõ model/backend thực tế và chuyển sang mask hậu kỳ. Không báo `PASS` chỉ dựa vào preview hoặc lời mô tả.
