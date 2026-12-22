---
name: animal-art
description: Tạo và kiểm định bộ art 2D nhất quán cho reskin Animal Makeover ASMR MiniGames, gồm nhân vật, vật phẩm, icon, background và ảnh cắt nền trong suốt. Dùng khi cần gen nhiều asset cùng art direction, giữ đúng silhouette, kích thước, alpha và import Unity.
---

# Animal Makeover ASMR MiniGames art pipeline

Yêu cầu của người dùng: $ARGUMENTS

Skill này biến một brief reskin thành bộ asset có thể đưa vào game. Luôn làm theo các pha dưới đây và giữ lại manifest, prompt, kết quả kiểm định cùng phiên bản cuối. Không coi một ảnh nhìn đẹp trong chat là đạt nếu asset chưa qua kiểm tra alpha, kích thước và cách hiển thị trong game.

## 1. Chốt brief trong một lần hỏi

Nếu brief còn thiếu thông tin ảnh hưởng trực tiếp tới kết quả, chỉ hỏi một lượt với tối đa bốn ý:

- Danh sách asset và số lượng từng loại. Ví dụ `pet_body`, `tool_icon`, `bubble_fx`, `background`.
- Reference được phép dùng cho style, silhouette hoặc bố cục. Ghi rõ ảnh nào là reference và ảnh nào là ảnh cần sửa.
- Kích thước/pivot/tỉ lệ hiển thị trong Unity. Mặc định sprite đơn là PNG RGBA, cạnh dài 2048 px, padding 8%, pivot center.
- Art direction khóa cho cả batch. Ghi style, palette, outline, ánh sáng, camera và các điều cấm.

Nếu các mục trên đã đủ thì tiếp tục, không hỏi lại để giữ tốc độ.

## 2. Tạo asset manifest trước khi gen

Tạo `art/manifest.json` trong project hoặc thư mục output được user chỉ định. Mỗi asset có `id`, `kind`, `prompt`, `width`, `height`, `transparent`, `reference_ids`, `must_keep`, `avoid`, `status`, `final_path`, `pivot` và `pixels_per_unit`. `final_path` là đường dẫn tương đối dưới thư mục truyền cho `--root`. Chỉ dùng một art bible cho cả batch:

```text
Style lock: <2D/3D, mức stylization, độ dày outline>
Palette lock: <màu chính, màu phụ, màu nền>
Camera lock: <góc nhìn, tiêu cự, hướng sáng>
Shape lock: <silhouette, tỉ lệ đầu/thân, độ tròn/góc cạnh>
Material lock: <lông, da, kim loại, nhựa, độ bóng>
Export lock: PNG RGBA, no watermark, no text, no baked UI, no floor shadow
```

Không thay đổi style lock giữa các asset. Mỗi lần sửa chỉ thay đổi một biến được nêu rõ trong manifest.

## 3. Quy tắc chọn model và tốc độ

- Dùng `/pcset gpt-6.3-astra high` hoặc model mạnh nhất đang có trong máy cho bước phân tích brief, tạo manifest, viết prompt và review. Nếu model đó không khả dụng, dùng model đứng đầu danh sách runtime và ghi lại ID đã chọn.
- Dùng built-in `image_gen` mặc định. Công cụ này có thể tự quản lý model ảnh và không phải lúc nào cũng nhận `model_id`. Vì vậy skill phải ghi model/backend thực tế mà runtime trả về, không tuyên bố đã dùng model ảnh cụ thể nếu runtime không cung cấp thông tin đó. Không tự chuyển sang CLI/API hoặc model thấp hơn. Chỉ dùng CLI khi user chọn rõ và đã cấu hình `OPENAI_API_KEY`.
- Làm hai lượt cho mỗi asset. Lượt 1 là một draft vuông để khóa silhouette và style. Lượt 2 là final với đúng tỉ lệ, alpha và prompt đã sửa. Không gen hàng loạt prompt khác nhau trong cùng một call.
- Với asset lặp lại theo style, giữ nguyên art bible và reference, thay đúng `subject` hoặc `pose`. Không mô tả lại style bằng các từ mâu thuẫn.

## 4. Prompt production cho asset game

Mỗi prompt dùng khung sau, ngắn nhưng đầy đủ:

```text
Use case: stylized-concept
Asset type: Unity 2D game sprite / icon / background
Primary request: <một chủ thể, một hành động hoặc một vật phẩm>
Reference images: <id và vai trò, nếu có>
Style lock: <copy nguyên văn từ art bible>
Composition: centered, full subject visible, safe padding <x>%, orthographic game view
Lighting: <copy từ art bible>, soft contact shading only when requested
Transparency: true transparent alpha background, no backdrop, no ground, no cast shadow
Constraints: preserve silhouette and proportions, clean closed contour, no text, no logo, no watermark
Avoid: extra limbs, duplicate objects, cropped ears/tails/tools, frame, checkerboard, gray matte, white halo
```

Đối với ảnh sửa, lặp lại các bất biến như `change only the fur color; keep pose, silhouette, camera and edges unchanged`. Không yêu cầu model vẽ chữ trong sprite nếu chữ có thể dựng bằng UI.

## 5. Chống lỗi cắt ảnh và alpha

- Yêu cầu nền trong suốt thật ngay từ prompt. Không dùng nền caro làm nền ảnh.
- Yêu cầu `full subject visible`, khoảng an toàn quanh silhouette, không bóng đổ ngoài chủ thể và không vật thể chạm mép.
- Sau mỗi output, kiểm tra alpha bằng `scripts/validate_art.py`. Asset bị fail nếu mode không phải RGBA, alpha rỗng, bbox chạm mép, có viền mờ ngoài silhouette, sai tỉ lệ hoặc kích thước.
- Nếu fail, ưu tiên edit trên đúng output và thay một nguyên nhân mỗi lượt. Thứ tự sửa là alpha/background, crop/padding, silhouette, rồi mới tới màu và chi tiết.
- Không cắt bằng cách resize ảnh để che lỗi. Giữ bản gốc, tạo hậu tố `-v2`, `-v3` và ghi lý do fail trong manifest.
- Khi model vẫn tạo matte hoặc halo sau hai lượt edit, chuyển sang quy trình nền màu phẳng theo mask. Tạo `mask.png`, tách alpha ở bước hậu kỳ, kiểm tra lại bằng validator và báo rõ rằng alpha được hậu kỳ.

## 6. Kiểm định trước khi giao

Một asset chỉ đạt khi tất cả điều kiện đều đúng:

- Subject, pose, silhouette, palette và material khớp art bible.
- Không có vật thể thừa, crop mất chi tiết, chữ, watermark, checkerboard hoặc nền đục.
- PNG có alpha, bbox hợp lệ, padding đúng manifest, kích thước đúng manifest và tên file ổn định.
- Hiển thị đúng trên nền sáng và nền tối. Với sprite, pivot và Pixels Per Unit được ghi trong manifest.
- Batch review cho thấy các asset có cùng camera, outline, ánh sáng và tỉ lệ. Một asset lệch style phải quay lại prompt chung, không vá riêng bằng filter.
- Unity import review xác nhận đúng texture type, sprite mode, Pixels Per Unit, filter/compression, pivot và folder runtime. Kiểm tra ít nhất một scene thật với nền sáng và nền tối, sau đó chụp evidence của asset đang chạy trong game.

Tạo một contact sheet checkerboard cho toàn batch và review ở kích thước 100%. Contact sheet phải có nhãn asset ID, canvas và trạng thái QA. Bản preview giúp phát hiện lệch scale, camera và halo giữa các asset mà kiểm tra alpha riêng lẻ không thấy.

Chạy kiểm định:

```powershell
python "$env:CLAUDE_PLUGIN_ROOT\skills\animal-art\scripts\validate_art.py" --root .\art\final --manifest .\art\manifest.json --json .\art\qa.json --fail-on-warning
```

Kết quả phải có `passed: true` cho từng asset và `summary.passed == summary.total`. Nếu không có Pillow, báo dependency còn thiếu và không đánh dấu asset đạt.

## 7. Bàn giao nhanh

Bàn giao một gói có cấu trúc:

```text
art/
  manifest.json
  qa.json
  final/<asset-id>.png
  previews/<asset-id>-light.png
  previews/<asset-id>-dark.png
  prompts/<asset-id>.txt
```

Trong phản hồi cuối, nêu model/effort đã dùng, số draft/final, asset nào hậu kỳ mask, đường dẫn tuyệt đối, và mọi lỗi còn tồn tại. Asset chưa qua QA phải ghi `blocked`, không gọi là hoàn tất.





