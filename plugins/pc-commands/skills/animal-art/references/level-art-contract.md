# Level art contract

Áp dụng cho level có nhân vật, dụng cụ, overlay và nhiều step liên tiếp. Mục tiêu là mỗi step biến đổi đúng state trước đó và giữ nguyên vị trí nhân vật.

## Canonical character sheet

Trước khi gen asset mới, lấy sprite nhân vật chuẩn từ level hiện hành và cố định canvas, aspect ratio, camera, scale, pivot, Pixels Per Unit, body bbox và landmark `head`, `face`, `hairline`, `eyes`, `mouth`, `neck`, `shoulders`, `paws`, `tail`.

Mọi state của cùng một character phải dùng cùng canonical sheet. Không gen lại toàn bộ character ở từng step.

## State-chain manifest

Mỗi level có `level_id`, `character_id`, `base_state`, `steps` và `final_state`. Mỗi step có `step_id`, `step_type`, `input_state`, `output_state`, `tool_id`, `operation_mask`, `overlay_asset`, `anchor_landmarks`, `z_order`, `expected_delta` và `forbidden_delta`.

`input_state` của step sau phải bằng `output_state` của step trước. `operation_mask` giới hạn vùng được phép thay đổi. `forbidden_delta` bảo vệ các vùng không liên quan.

## Quy tắc theo thao tác

- Cắt tóc hoặc cạo lông dùng mask vùng tóc và state trước đó làm input. Phần tóc đã cắt biến mất đúng trong mask, phần tóc còn lại giữ nguyên silhouette và landmark.
- Kẻ vết hoặc scratch tạo overlay riêng có cùng canvas và anchor. Overlay nằm trên vùng da đã xác định, có alpha sạch và có bằng chứng trước/sau.
- Đắp mặt nạ, gel hoặc bọt tạo layer riêng theo face mask. Không vẽ lại đầu nhân vật khiến mắt, miệng hoặc tai lệch.
- Đắp quần áo hoặc outfit dùng anchor trên vai, cổ, thân và tay. Kiểm tra occlusion, z-order và vùng tay lộ ra trong Unity.
- Dụng cụ và hiệu ứng chỉ thay đổi vùng tương tác. Không cho phép generator đổi camera, scale hoặc pose nhân vật.

## Acceptance bắt buộc

Mỗi step có ảnh `before`, `after`, `mask`, `overlay` và screenshot runtime. QA kiểm landmark, pixel trong `operation_mask`, pixel ngoài mask, tool target, state kế tiếp, crop, halo, anchor, z-order và kéo giãn.

Nếu một step fail, sửa step đó và chạy lại state-chain từ step gần nhất. Không regenerate riêng ảnh cuối để che lỗi.


## Fast reskin path

Dùng khi level gốc đã có layout và gameplay đúng.

1. Chụp snapshot level gốc và tạo canonical sheet một lần.
2. Đóng băng canvas, pivot, PPU, camera, transform, z-order và step order.
3. Tái sử dụng mask, landmark và target transform của asset gốc.
4. Gen một hero reskin cho từng nhóm asset. Chỉ thay màu, vật liệu, pattern, tóc, outfit hoặc overlay đã yêu cầu.
5. Sau khi hero pass, chạy batch bằng cùng prompt, reference và mask. Không gen lại full character cho thay đổi cục bộ.
6. Chạy QA tự động trên mọi asset, review trực quan hero và chỉ mở rộng review cho asset fail hoặc step có delta ngoài mask.
7. Sync vào Unity bằng đúng kích thước source. Chạy playthrough từ step đầu tới cuối trước khi chấp nhận.

Fast mode giảm lượt gen bằng cách tái sử dụng cấu trúc gameplay. Nó vẫn giữ strict gate cho mask, anchor, state-chain và screenshot runtime.
