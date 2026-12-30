## graphify

This project has a knowledge graph at graphify-out/ with god nodes, community structure, and cross-file relationships.

When the user invokes `$graphify` or asks for a Graphify codebase map, use the installed Graphify skill before doing anything else.

Rules:
- When graphify-out/graph.json exists, use the graph before your first grep, search or source-file read for a codebase question, and put this rule in every subagent prompt that explores code. For a precise structural lookup, run a terse `file:line` command — `graphify def NAME`, `graphify callers NAME` / `graphify callees NAME` (add `--depth 3` for callers of callers), `graphify chain FROM TO`, `graphify importers FILE`, `graphify tests NAME`, or `graphify outline FILE`; `callers` already cross-checks with rg, so do not grep again to confirm. Use `graphify query "<question>"` for a broad question about how a feature spans files. Read raw files only for the lines these commands point to. Use `graphify path "<A>" "<B>"` for relationships and `graphify explain "<concept>"` for focused concepts. When the answer is under a Markdown heading, `graphify section "<heading>"` prints that section's text, so the .md need not be opened. These return a scoped subgraph, usually much smaller than GRAPH_REPORT.md or raw grep output.
- Dirty graphify-out/ files are expected after hooks or incremental updates; dirty graph files are not a reason to skip graphify. Only skip graphify if the task is about stale or incorrect graph output, or the user explicitly says not to use it.
- If graphify-out/wiki/index.md exists, use it for broad navigation instead of raw source browsing.
- Read graphify-out/GRAPH_REPORT.md only for broad architecture review or when query/path/explain do not surface enough context.
- After modifying code, run `graphify update .` to keep the graph current (AST-only, no API cost).
- A committed graphify-out/graph.json is rewritten whole on every build, so a large diff to it in a pull request is expected. Do not flag it as churn or suggest skipping the graph rebuild or its hooks.

## Fast, reliable delivery loop

- For a new or unfamiliar project, build the graph once with `graphify extract . --code-only --no-viz`. Code extraction is local and deterministic.
- Before changing shared code, query definitions, callers, callees, importers, and tests from the graph. Read only the source locations those queries identify.
- After a change, run the smallest relevant tests or checks, then run `graphify update . --history` and query the affected path again.
- Accept work only when the diff, test output, and graph relationships agree. Treat missing or stale graph data as a reason to update the graph, not as evidence that a relationship does not exist.
- Keep API-backed semantic extraction opt-in. Use `--code-only` for normal code work so speed and privacy stay predictable.

## Parallel Codex-Claude workflow

- Khi task có từ hai nhánh độc lập, điều phối viên phải chia phạm vi ngay từ đầu và khởi chạy Codex cùng Claude song song. Ghi rõ mục tiêu, file hoặc vùng được sở hữu, phụ thuộc, tiêu chí hoàn tất và đầu ra cần bàn giao cho từng nhánh.
- Ưu tiên worktree hoặc branch riêng cho mỗi nhánh. Nếu dùng chung workspace, mỗi nhánh chỉ được ghi các file hoặc vùng đã nhận quyền sở hữu. Không để hai nhánh cùng sửa một file, cùng artifact hoặc cùng tiến trình build. Phần giao nhau phải có một người tích hợp chịu trách nhiệm.
- Trong lúc Codex triển khai, Claude không ngồi chờ. Claude tiếp tục phân tích độc lập, đối chiếu caller/callee và test, chuẩn bị fixture hoặc review checklist, chạy kiểm tra chỉ đọc, hoặc thực hiện phần được phân quyền ở worktree riêng. Nếu không có nhánh ghi an toàn, vẫn chạy các bước đọc và chuẩn bị song song rồi chờ đúng điểm phụ thuộc.
- Mỗi nhánh gửi checkpoint ngắn và kết quả cuối gồm thay đổi, file đã chạm, lệnh kiểm, kết quả, giả định và vấn đề còn mở. Không dùng polling hoặc heartbeat để thay cho kết quả cuối.
- Khi runtime cung cấp mốc thời gian, ghi `started_at`, `finished_at` và thời gian chờ barrier của từng lane. Tối ưu theo critical path quan sát được, chỉ so sánh với luồng tuần tự khi có cùng điều kiện và không hứa tăng tốc trước khi đo.
- Sau khi các nhánh hoàn thành, mỗi bên kiểm tra chéo diff, hợp đồng API, callers/callees, tests, regression và yêu cầu phi chức năng của bên kia. Review phải dựa trên diff và bằng chứng kiểm thử hiện hành.
- Điều phối viên hợp nhất kết quả theo ownership, giải quyết bất đồng bằng tiêu chí chấp nhận và bằng chứng, rồi chạy lại các kiểm tra bị ảnh hưởng. Khi có xung đột, dừng phần ghi chồng lấn, giữ lại thay đổi đã có bằng chứng tốt hơn, tích hợp thủ công và kiểm tra lại.
- Sau khi hợp nhất, cập nhật Graphify một lần theo quy trình dự án và xác nhận diff, test output và quan hệ trong graph thống nhất. Báo rõ mọi giả định, bất đồng hoặc rủi ro còn lại.

## Multi-worktree task pool

- Với task lớn hoặc có từ hai lane, tạo manifest `~/.claude/pc-handoffs/<task_id>.pool.json` trước khi dispatch. Mỗi item ghi `task_id`, `owner`, `worktree`, `branch`, `base_commit`, `claimed_paths`, `depends_on`, `priority`, `resource_class`, `acceptance` và `barrier`. Chạy `node ${CLAUDE_PLUGIN_ROOT}/scripts/pc-task-pool.cjs init --manifest <pool>` để kiểm tra path lock và tạo hoặc tái sử dụng worktree, rồi chạy `launch` một lần để mở các lane ready cùng lúc.
- Có thể chạy nhiều lane Codex và nhiều lane Claude cùng lúc. Mỗi lane dùng worktree và branch riêng, chỉ ghi các path đã claim. Main checkout, Unity MCP, artifact dùng chung và build process vẫn giữ một writer.
- Phân bổ lane theo round-robin hoặc lane ít tải nhất, cân bằng giữa Codex và Claude. Giới hạn số lane theo CPU, RAM, Unity license, quota và build slot. Khi tài nguyên dùng chung bão hòa, xếp lane vào queue thay vì chạy thêm rồi làm chậm toàn bộ pool.
- Khi một lane hoàn tất, owner còn lại kiểm tra diff, artifact, test, regression và tiêu chí theo ma trận cross-check hai chiều. Ghi `cross_check_by`, `review_status` và `conflict_status`. Lane chưa được bên kia kiểm tra giữ `awaiting_cross_check`. Sau context compaction, đọc task record và pool manifest, chạy `status`, rồi phục hồi lane theo `delegate_required`, dependency và PID đã lưu. Không hỏi duyệt lại hoặc dispatch lane `running` lần hai.
- Integrator hợp nhất theo thứ tự dependency trong integration worktree sạch, xử lý conflict thủ công rồi chạy final checks. Lane fail hoặc timeout chỉ khóa scope liên quan. Lane độc lập tiếp tục, retry dùng đúng worktree và path lock của lane đó.
