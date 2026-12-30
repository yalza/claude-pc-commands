# Task pool bền vững cho Codex và Claude

Task pool là nguồn trạng thái chung cho mọi lane. Hội thoại chỉ mang thông tin tạm thời. Sau khi
context bị compact, phiên Claude mới đọc lại manifest rồi tiếp tục theo `next_action` của từng lane.

## Chu trình nhanh

Sau khi scope đã được duyệt, Claude thực hiện các bước sau trong cùng lượt:

1. Tạo một manifest JSON tại `~/.claude/pc-handoffs/<task_id>.pool.json`.
2. Khai báo một lane cho mỗi phần việc có ownership riêng. Lane Codex và lane Claude đều dùng cùng
   schema. Mỗi lane phải có `worktree`, `branch`, `claimed_paths`, `depends_on`, `resource_class`,
   `barrier` và `command`.
3. Chạy `init` để kiểm tra path lock, dependency và tạo hoặc tái sử dụng worktree.
4. Chạy `launch` một lần. Lệnh này khởi chạy các lane ready cùng lúc, ghi log riêng cho từng lane và
   cập nhật trạng thái trong manifest. Không mở một lane foreground rồi chờ lane đó xong mới mở lane
   khác.
5. Claude tiếp tục phần read-only, fixture, kiểm tra Graphify hoặc lane write được phân quyền trong
   worktree riêng. Lane phụ thuộc chỉ được mở sau barrier của lane trước.
6. Sau khi các lane đã ghi RESULT, chạy `status` để tạo snapshot. Integrator đọc snapshot, review chéo,
   merge theo dependency order trong integration worktree sạch rồi chạy final checks.

Các lệnh đều in JSON khi dùng `--json`. Mã thoát khác không chỉ ra pool bị hỏng toàn bộ. Chỉ lane có
lỗi bị đánh dấu `blocked` hoặc `failed`, còn lane độc lập được phép tiếp tục.

```powershell
$pool = "$HOME/.claude/pc-handoffs/<task_id>.pool.json"
$tool = Join-Path $env:CLAUDE_PLUGIN_ROOT "scripts/pc-task-pool.cjs"
node $tool init --manifest $pool --json
node $tool launch --manifest $pool --json
node $tool status --manifest $pool --json
node $tool update --manifest $pool --lane <lane_id> --status done --delegate-required false --review-status accepted --cross-check-by <owner>
```

`init` là idempotent. Gọi lại sau compact sẽ kiểm tra worktree và branch hiện tại rồi giữ nguyên lane
đã tồn tại. `launch` không chạy lại lane có `status` là `running`, `done`, `blocked` hoặc `failed`.
Lane đang `running` phải được xác minh đã dừng bằng `pid` hoặc `attempt_id` trước khi chuyển về
`ready_to_dispatch`. Nếu không xác minh được, giữ lane `blocked` để tránh duplicate writer.
Coordinator dùng `update` sau khi đã nhận RESULT và cross-check để chuyển lane từ `awaiting_cross_check`
sang `done` hoặc `accepted`, ghi reviewer và conflict status. Lane phụ thuộc chỉ được `launch` sau khi
dependency đã ở `done` hoặc `accepted`.

## Manifest tối thiểu

```json
{
  "schema_version": 1,
  "pool_id": "pc-20261230-084500",
  "task_id": "safe-task-id",
  "workflow": "pc",
  "repo": "D:/repo",
  "base_commit": "HEAD",
  "integration_worktree": "D:/repo-worktrees/safe-task-id-integration",
  "max_parallel": 4,
  "lanes": [
    {
      "lane_id": "codex-core",
      "owner": "codex",
      "worktree": "D:/repo-worktrees/safe-task-id-codex-core",
      "branch": "pc/safe-task-id/codex-core",
      "base_commit": "HEAD",
      "claimed_paths": ["src/core/**"],
      "depends_on": [],
      "priority": 1,
      "resource_class": "cpu",
      "barrier": "core-tests",
      "command": {"program": "codex", "args": ["--write", "<self-contained-request>"]},
      "status": "planned",
      "delegate_required": true,
      "attempt_id": null,
      "pid": null,
      "started_at": null,
      "finished_at": null,
      "cross_check_by": "claude-review",
      "review_status": "pending"
    }
  ],
  "events": []
}
```

`claimed_paths` dùng đường dẫn tương đối từ repo. Tool chuẩn hóa dấu phân cách và chặn mọi giao nhau
giữa hai lane write. Hai lane chỉ được dùng cùng path khi một lane là `read_only: true` và không có
`command` ghi. `repo`, `worktree` và `integration_worktree` phải là đường dẫn tuyệt đối. Không đặt
secret trong manifest hoặc command args.

## Khôi phục sau compact

Claude đọc file task record và pool manifest trước khi khảo sát thêm. Với mỗi lane:

- `planned` hoặc `ready_to_dispatch` cùng `delegate_required: true` được dựng lại REQUEST từ manifest
  rồi giao ngay khi dependency và resource đã sẵn sàng.
- `running` được kiểm tra `pid`, `attempt_id` và log. Chưa xác minh dừng thì không tạo writer mới.
- `awaiting_cross_check` giữ nguyên artifact và owner. Claude review chéo trước khi cho merge.
- `failed` hoặc `blocked` giữ nguyên `remaining`, `blocked_reason` và retry budget. Lane độc lập không
  bị dừng theo.
- `done` chỉ là executor đã xong. Chỉ `accepted` sau cross-check, integration và final checks.

Mỗi lần thay đổi trạng thái, ghi một event ngắn vào `events` và cập nhật `continuation_capsule` trong
task record. Pool manifest giúp khôi phục lane, còn task record giữ quyết định nghiệm thu và cổng user.

## Tích hợp

Integrator tạo hoặc tái sử dụng `integration_worktree` từ `base_commit`, đọc các lane đã qua
cross-check rồi merge theo thứ tự dependency. Nếu có conflict, chỉ khóa lane liên quan, ghi conflict
vào manifest và tiếp tục review các lane độc lập. Sau khi merge, chạy final checks trên integration
worktree. Chỉ sau khi checks pass mới cập nhật task record thành `accepted`.
