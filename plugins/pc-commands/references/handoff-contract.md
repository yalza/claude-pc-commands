# Hợp đồng bàn giao Claude ↔ Codex

Áp dụng cho lượt thực thi của `/pc`, `/pcq`, `/pcdesgin`; giữ ngân sách retry và áp dụng các mốc review UI theo chế độ đã chọn trong command. Claude đọc một lần mỗi task và đưa các trường cần thiết vào prompt Codex, không yêu cầu Codex tự tìm tài liệu này. Đây là quy ước prompt, không phải schema được runtime tự cưỡng chế.

## Một yêu cầu hiện hành

- Mỗi handoff có `task_id`, `plan_version`, `attempt_id` duy nhất và `item_id` ổn định. Codex trả lại đúng các ID này. `attempt_id` mới không reset retry; lượt review/read-only không tiêu thụ retry thực thi.
- Claude giữ yêu cầu hiện hành, các quyết định đã chốt và nguồn tham chiếu trong bản ghi. Ghi rõ `goal`, `in_scope`, `out_of_scope`, `constraints`, `assumptions`; phân biệt yêu cầu user, sự kiện đã kiểm chứng và giả thuyết. Không biến gợi ý của agent thành yêu cầu user.
- Khi user đổi yêu cầu, Claude cập nhật plan_version và mô tả thay đổi. Các lane không chồng lấn có thể tiếp tục trong lúc plan mới đang được chuẩn bị. Dừng hoặc chờ xác nhận kết thúc chỉ đối với lane cũ chạm cùng file, vùng, workspace hoặc artifact. Kết quả bản cũ chỉ là bằng chứng lịch sử; đối chiếu phần có thể tái dùng với bản mới, không mặc nhiên công nhận hoàn thành và không tự hoàn tác thay đổi.
- Ghi baseline: workspace, branch/HEAD nếu có Git, danh sách thay đổi sẵn có cần giữ. HEAD không đại diện cho nội dung chưa commit: bằng chứng test phải kèm attempt_id, file/phạm vi đã kiểm và thời điểm sau lần sửa cuối. Phát hiện thay đổi ngoài dự kiến trên phần đang làm thì đối chiếu trước khi sửa tiếp, không reset/ghi đè.

## Hiểu đúng và tự chủ trong phạm vi

- Codex tự đối chiếu mục tiêu, phạm vi và tiêu chí trước khi sửa; ghi ngắn cách hiểu và giả định trong kết quả. Không thêm một lượt gọi chỉ để lặp lại plan đối với task rõ ràng. `/pcdesgin` xác nhận hiểu demo theo chế độ compact/staged đã quy định.
- Thiếu chi tiết triển khai có thể suy ra từ repo thì tự chọn theo pattern hiện có và ghi quyết định. Thiếu quyết định ảnh hưởng hành vi sản phẩm, dữ liệu, API công khai hoặc phạm vi thì trả `blocked` cho item bị ảnh hưởng với câu hỏi cụ thể và lựa chọn đề xuất; vẫn làm phần độc lập đã được duyệt nếu an toàn.
- Codex được phản biện plan bằng bằng chứng, không buộc làm theo giả định sai. Báo `conflict: yêu cầu/giả định | bằng chứng | phương án`; Claude đối chiếu nguồn và quyết định trong phạm vi đã duyệt. Chỉ hỏi user khi thiếu quyết định thực sự; không để hai agent tự tranh luận nhiều vòng hay âm thầm mở rộng phạm vi.
- Nếu phần việc phụ thuộc item chưa đạt, ghi `depends_on` và chỉ cho item phụ thuộc chờ điều kiện đó. Các item độc lập vẫn tiếp tục khi ownership, workspace và artifact đã tách an toàn; không báo pass bằng dữ liệu giả. Không tự thêm framework, refactor ngoài phạm vi hoặc hạ tiêu chí để đóng task.

## Phối hợp song song giữa Codex và Claude

- Khi task có nhiều item độc lập, Claude lập `parallel_group` và task pool rồi dispatch các lane cùng lúc. Mỗi lane phải có `owner`, `item_id`, `worktree`, `branch`, `base_commit`, `claimed_paths`, `depends_on`, `priority`, `resource_class` và `barrier` cần đạt trước khi tích hợp. Có thể có nhiều lane Codex và nhiều lane Claude trong cùng pool.
- Pool phải được lưu thành `~/.claude/pc-handoffs/<task_id>.pool.json` theo [quy trình task pool](pc-task-pool.md) trước khi spawn. Manifest giữ `pool_id`, `integration_worktree`, `max_parallel`, `lanes[]` và `events[]`. `pc-task-pool.cjs init` là cổng kiểm tra bắt buộc cho path lock và worktree. `launch` là cổng dispatch duy nhất để mở các lane ready cùng lúc.
- Scheduler phân bổ lane theo round-robin hoặc lane ít tải nhất, giữ cân bằng giữa Codex và Claude. Giới hạn pool theo CPU, RAM, Unity license, quota và build slot. Khi tài nguyên dùng chung bão hòa, xếp lane vào queue và không khởi chạy thêm mutation.
- Mỗi lane dùng worktree và branch riêng, chỉ ghi path đã claim. Không để hai lane ghi cùng file, artifact, project hoặc tiến trình build. Main checkout và Unity MCP giữ một writer.
- Claude có thể làm write phần được phân quyền ở worktree riêng, hoặc chạy read-only review, phân tích caller/callee, chuẩn bị test và fixture trong lúc Codex đang triển khai. Review phụ thuộc trên workspace mutable chỉ bắt đầu sau barrier xác nhận writer đã kết thúc và attempt hiện hành khớp artifact.
- Mỗi lane trả checkpoint ngắn và `RESULT` riêng với changed_files, checks, assumptions, remaining và attempt ID. Owner còn lại kiểm tra chéo diff, artifact và test theo ma trận cross-check hai chiều. Lane chưa được kiểm tra giữ `awaiting_cross_check`. Claude tổng hợp sau khi mọi lane thuộc barrier đã trả kết quả, đối chiếu chéo diff và bằng chứng rồi mới tích hợp. Không dùng polling hoặc heartbeat để giả lập tiến độ. Khi runtime cung cấp mốc thời gian, ghi `started_at`, `finished_at` và `barrier_wait` để theo dõi critical path.
- Executor chỉ ghi RESULT hoặc completion artifact trong worktree của lane. Coordinator cập nhật manifest bằng `pc-task-pool.cjs status` hoặc checkpoint nguyên tử, rồi ghi task record sau khi đã nhận output. Không cho nhiều lane cùng ghi một task record.
- Integrator hợp nhất theo thứ tự dependency trong integration worktree sạch, xử lý conflict thủ công và chạy final checks trước `accepted`. Lane fail hoặc timeout chỉ khóa scope liên quan. Lane độc lập tiếp tục, retry dùng đúng worktree và path lock của lane đó.

## Tiêu chí và bằng chứng

Mỗi item có danh sách `acceptance`: `criterion_id | hành vi mong đợi | cách kiểm`. Dùng điều kiện đầu vào → kết quả quan sát được; thêm trường hợp lỗi/biên liên quan khi cần, không tạo checklist hình thức. Với UI dùng ID vùng/tiêu chí đã có.

Codex trả mỗi tiêu chí: `criterion_id | pass/fail/not_run | bằng chứng`. Bằng chứng gồm lệnh/cách kiểm, kết quả thực tế, artifact nếu có và attempt_id. `not_run` phải ghi lý do; không biến thành pass. Test/code do Codex tự viết không tự chứng minh rằng cách hiểu yêu cầu đúng; Claude phải đối chiếu với tiêu chí ban đầu.

Claude lưu riêng `executor_status` và `review_status` (`pending`, `accepted`, `changes_requested`, `blocked`). Với task song song, ghi thêm `parallel_status` (`parallel_ready`, `running`, `awaiting_cross_check`, `merged`), `cross_check_by` và `conflict_status`. `done_verified` của Codex chỉ là tự kiểm; `ready_for_review` của UI cũng chưa phải được chấp nhận. Chỉ `accepted` sau khi Claude kiểm chứng tất cả tiêu chí bắt buộc trên bản hiện hành. Đã sửa tiếp phần liên quan thì bằng chứng cũ phải được đánh giá lại. Kiểm tra bắt buộc chưa chạy được thì báo chưa xác minh, không kết luận hoàn tất.

### Bản ghi tiếp tục qua context compaction

Bản ghi ngoài hội thoại là nguồn sự thật cho việc tiếp tục task. Mỗi task phải có một
`continuation_capsule` ngắn được cập nhật trước và sau mỗi handoff hoặc review. Capsule phải có
`state_version`, `workflow_state`, `next_action`, `delegate_required`, `owner`, `item_id`, `claimed_paths`,
`last_attempt_id`, `last_result`, `remaining`, `blocked_reason` và `updated_at` cùng các trường
REQUEST cần để dựng lại prompt. `workflow_state` tối thiểu gồm `planning`,
`awaiting_user_approval`, `ready_to_dispatch`, `codex_running`, `awaiting_cross_check`,
`changes_requested`, `blocked`, `accepted` và `stopped`.

Khi một phiên mới hoặc phiên vừa compact bắt đầu, Claude phải đọc capsule trước khi làm bất kỳ
việc gì khác. Chỉ khi `workflow_state` là `ready_to_dispatch`, `delegate_required` là `true` và
phạm vi đã được duyệt thì Claude mới dựng lại REQUEST tự đủ và giao `codex:codex-rescue`. Không
được coi task là mới, hỏi lại user, hay tự làm thay phần đã giao chỉ vì lịch sử hội thoại không còn.
`delegate_required` chỉ được hạ sau khi RESULT của đúng `attempt_id` đã được ghi. Khi trạng thái là
`codex_running` hoặc `blocked`, không dispatch dù cờ này còn `true`. Phải xác minh executor cũ đã
dừng, ghi điều kiện đã giải quyết và chuyển lại `ready_to_dispatch` trước khi tạo mutation mới.

Feedback sửa lỗi phải có `criterion_id`, bước tái hiện, expected, actual, bằng chứng và phạm vi bị ảnh hưởng. Codex kiểm chứng lỗi rồi sửa nguyên nhân; không chỉ sửa cho khớp lời nhận xét. Nếu phản biện feedback thì đưa bằng chứng cùng điều kiện tái hiện. Giữ nguyên ID khi lỗi tái xuất hiện.

## Duyệt và review có trọng tâm

- **Một lần duyệt phạm vi:** `/pc` và `/pcq` giữ cổng duyệt ban đầu; sau khi user đã duyệt đúng phạm vi/tiêu chí, retry, đổi cách triển khai và review trong phạm vi đó tự tiếp tục. Lưu phạm vi được duyệt trong bản ghi. Chỉ yêu cầu duyệt phần mở rộng hoặc thay đổi tiêu chí/hành vi chưa được cho phép; không trình lại toàn bộ plan chỉ vì tăng plan_version. `/pcdesgin` giữ quyền triển khai từ lần gọi command.
- **Codex tự kiểm trước bàn giao:** chạy build/test liên quan và kiểm tra bắt buộc của repo, gửi bằng chứng trên bản sửa mới nhất. Tự xử lý lỗi phát hiện được trong cùng lượt nếu khả thi; không tạo vòng retry agent lồng nhau. Chưa kiểm được thì ghi not_run và lý do, không giấu lỗi để chuyển trách nhiệm sang reviewer.
- **Claude review độc lập, không lặp máy móc:** luôn đọc diff và đối chiếu tiêu chí. Có thể dùng kết quả test Codex nếu xác minh được artifact/log, đúng lệnh, workspace, môi trường và nội dung sau lần sửa cuối; ghi rõ ai chạy. Chạy lại khi thiếu bằng chứng, có thay đổi liên quan, kết quả mâu thuẫn, test không ổn định hoặc rủi ro cần kiểm chứng thêm. Tự kiểm hành vi quan trọng theo rủi ro; review UI thực tế và quy định test bắt buộc của repo vẫn giữ nguyên. Không dùng báo cáo miệng để thay bằng chứng.
- **Một gói feedback mỗi vòng:** rà soát hết tiêu chí có thể kiểm rồi gửi một danh sách với `issue_id | criterion_id | must_fix/suggestion | severity | reproduce | expected | actual | evidence`. Gom lỗi cùng nguyên nhân, ưu tiên lỗi chặn trước; không gọi Codex riêng cho từng lỗi. Nếu lỗi chặn khiến phần khác chưa kiểm được, ghi rõ danh sách chưa kiểm và kiểm tiếp sau khi sửa; không khẳng định danh sách lỗi đã đầy đủ.
- **Phân biệt bắt buộc và tùy chọn:** must_fix là tiêu chí chưa đạt, regression do thay đổi hoặc lỗi đúng đắn/an toàn có bằng chứng trong phần sửa. Suggestion là sở thích hoặc cải tiến ngoài tiêu chí, không chặn accepted, không tự mở vòng sửa hay mở rộng phạm vi. Rủi ro nghiêm trọng mới phát hiện ngoài phạm vi phải báo để quyết định, không giấu dưới nhãn suggestion. Không hạ mức sai lệch UI so với spec thành suggestion để bỏ qua.
- **Điểm dừng rõ ràng:** sau sửa, kiểm lại lỗi đã nêu và regression trong phần bị ảnh hưởng; mở rộng kiểm tra nếu chạm thành phần dùng chung hoặc chưa rõ phạm vi ảnh hưởng. Tất cả tiêu chí bắt buộc đạt, không còn must_fix, bằng chứng còn hợp lệ thì accepted và kết thúc; suggestions chỉ báo riêng, không tự thực hiện. Giữ nguyên ngân sách retry qua các vòng review.

## Chỉ dẫn thực thi phải chuyển đến Codex

Claude đưa khối ngắn sau vào prompt của mỗi lượt **write**, cùng code map và lệnh kiểm thực tế. Không chỉ giữ quy tắc tối ưu trong context Claude; rescue là bộ chuyển tiếp, Codex phải nhận được chúng. Với lượt read-only, chỉ gửi yêu cầu review có trọng tâm, tuyệt đối không gửi chỉ dẫn sửa bên dưới.

> Hoàn tất phần việc được giao trong lượt này: xác nhận workspace và đọc hướng dẫn repo; bắt đầu từ file/symbol đã chỉ ra, kiểm chứng dữ liệu bàn giao rồi triển khai trực tiếp. Chỉ mở rộng khám phá khi có dependency hoặc câu hỏi chưa giải quyết; không lập lại toàn bộ plan. Chọn cách sửa nhỏ nhất đáp ứng đầy đủ tiêu chí, tái dùng pattern hiện có, không refactor hay thêm abstraction ngoài phạm vi. Gom các thay đổi liên quan rồi chạy kiểm tra phù hợp và kiểm tra bắt buộc. Tự xử lý lỗi do thay đổi của mình trong cùng lượt nếu khả thi; không dừng ở lời hứa, plan hoặc yêu cầu “tiếp tục” khi đã đủ quyền. Khi đã đạt tiêu chí và có bằng chứng thì bàn giao ngay, không tiếp tục đánh bóng ngoài yêu cầu. Nếu bị chặn thật sự hoặc không tiến triển sau các cách xử lý có căn cứ, trả phần đã xong, bằng chứng lỗi và điều kiện tiếp tục; không lặp vô hạn. Trả gọn file đã sửa, tiêu chí đạt/chưa đạt, lệnh kiểm + kết quả và việc còn lại; giữ log dài ở artifact nếu có.

Khi retry, thêm lỗi hiện hành và cách đã thất bại vào khối này; giữ phần đã đạt. Không dùng mục tiêu tốc độ để bỏ kiểm tra bắt buộc, giả bằng chứng hoặc vượt giới hạn quyền. Không áp deadline cứng rồi coi công việc chưa đủ là hoàn thành.

## Mẫu gọn trong prompt/kết quả

Không gửi placeholder. Có thể dùng Markdown thay JSON; không cần thêm lượt chỉ để sửa định dạng nếu thông tin đã đủ để Claude ánh xạ chắc chắn.

```text
REQUEST
task_id / plan_version / attempt_id / workspace / baseline
parallel_group / lane_id / parallel_status / owner / worktree / branch / claimed_paths / base_commit / cross_check_by
priority / resource_class / barrier
started_at / finished_at / barrier_wait (khi runtime cung cấp)
goal / in_scope / out_of_scope / constraints / assumptions
item_id / depends_on / acceptance[criterion_id, expected, check]
first_check[criterion_id, entry_point, input, expected, evidence] (write đầu của pc, pcq)
retry_used (pc, pcq) hoặc round + phase (pcdesgin)
đã đạt / lỗi mới nhất / cách đã thử / quyết định hiện hành

RESULT
task_id / plan_version / attempt_id / item_id
parallel_status / cross_check_by / conflict_status
understanding / assumptions_or_conflicts
executor_status / changed_files
criteria[criterion_id, pass|fail|not_run, evidence]
first_check_observation[criterion_id, actual, artifact_or_log, first_evidence_at] (pc, pcq khi có kết quả đầu)
remaining / error_kind / next_action
```

Output thiếu ID: Claude chỉ ánh xạ qua đúng Agent/job đã theo dõi và bản ghi tương ứng khi chắc chắn; ghi rõ đây là ánh xạ của Claude. Không lấy kết quả job khác hoặc gửi mutation lại chỉ vì thiếu trường. Nếu không xác định được nguồn kết quả thì giữ review_status pending/blocked và phục hồi metadata trước.
