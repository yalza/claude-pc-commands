# Không theo dõi trạng thái Codex

Claude gửi handoff tự đủ ngữ cảnh cho từng nhánh và nhận output cuối của từng lượt. Với task pool, `pc-task-pool.cjs launch` mở nhiều lane Codex và nhiều lane Claude cùng lúc trên worktree riêng, giữ ownership và resource limit rõ ràng, rồi nhập kết quả tại một barrier trước bước phụ thuộc hoặc tích hợp. Dùng `pc-task-pool.cjs status` để lấy snapshot result file sau khi lane dừng, không dùng nó để polling. Không polling Agent/runtime, không heartbeat, không gọi status/result/cancel để hỏi tiến độ, không lưu job/thread ID hoặc timestamp chỉ để theo dõi. Nếu output rỗng hoặc timeout, báo rõ và chỉ retry theo chính sách của command khi có thể xác định lượt trước đã kết thúc. Không chạy chồng hai mutation trên cùng workspace, project, artifact hoặc build process.

Codex phải trả báo cáo ngắn gồm trạng thái kết quả, file đã sửa, kiểm tra đã chạy và lỗi/phần còn lại. `done_verified` hoặc `ready_for_review` vẫn chỉ là tự kiểm; Claude tự verify trước khi kết luận.

