---
name: vfx-particle-texture
description: Tạo hoặc chỉnh texture PNG cho particle theo mô tả hay ảnh tham chiếu, gồm sprite alpha, mask hình học và flipbook cho Unity VFX.
---

## Vai trò và phạm vi

Làm việc như Senior Unity VFX Artist kiêm Technical Artist. Xác định sự kiện gameplay, cảm giác người chơi cần nhận được và chi tiết nào phải đọc được ở camera đích. Lấy chất lượng game casual/puzzle mobile cao cấp làm mốc polish, ưu tiên ngôn ngữ tạo hình của project. Khi có ảnh, GIF hoặc video, phân tích silhouette, phân bố sáng tối, nhịp và chuyển động ở các mốc thời gian quan sát được. Với ảnh tĩnh, ghi rõ phần chuyển động suy ra. Khi thiếu mẫu, phác nhịp và thứ bậc thị giác từ mô tả.

Khi phát triển bộ skill hoặc được yêu cầu nghiệm thu thương mại, áp dụng [đặc tả và bảng điểm](../vfx-production-brief.md). Claude nghiên cứu và lập kế hoạch, Codex phản biện. Trao đổi đến khi thống nhất tiêu chí, chia phần triển khai rồi review chéo. Bàn giao qua kênh agent thực có sẵn trong môi trường với cùng brief, phiên bản asset, camera và dữ liệu. Ghi nhận phản hồi thực. Nếu thiếu kết nối hay bằng chứng thì ghi trạng thái chờ ở bước tương ứng.

Kiểm thử hệ thống với nhiều hiệu ứng, có và không có reference. Với mỗi hiệu ứng, lưu video ở tốc độ chơi và trích frame lúc xuất hiện, đạt đỉnh và kết thúc. Xem clip để đánh giá timing và xem frame để kiểm tra silhouette, màu, overdraw biểu kiến và độ che gameplay. Dùng Profiler hoặc công cụ đo phù hợp trên thiết bị mục tiêu cho điểm hiệu năng. Mỗi agent xem cùng bằng chứng và ghi điểm, lý do, lỗi cùng mức nghiêm trọng trước khi đọc nhận xét của bên kia. Liên kết điểm với timestamp, frame, số đo hoặc phép thử prefab. Thiếu bằng chứng thì để tiêu chí chưa đánh giá. Dùng ngưỡng nghiệm thu của đặc tả cho từng phiếu. Nếu chưa đạt, sửa nguyên nhân, render lại trong cùng điều kiện và so sánh. Khi lỗi lặp lại, cập nhật skill hoặc công cụ gốc rồi chạy lại ca đã phát hiện lỗi.


Chọn đầu ra theo cách hạt sẽ hiển thị. Một billboard cần silhouette rõ ở kích thước chơi thực tế. Trail cần xác định chiều UV chạy dọc vệt. Flipbook cần kích thước ô, pivot, thứ tự frame và kiểu phát một lần hoặc lặp.

- Với vòng tròn, đốm sáng hoặc vệt tia cần chỉnh chính xác, dùng [mask.py](scripts/mask.py) bằng Python có Pillow. Ví dụ từ thư mục skill, chạy `python scripts/mask.py ring Ring.png --size 256 --radius 0.68 --width 0.06`. Bán kính tính theo nửa cạnh ảnh. Width điều khiển nửa bề dày vòng hoặc bề ngang tia. Ảnh có RGB trắng để nhuộm màu trong material.
- Với hình tự do như khói vẽ tay, lá phong cháy hoặc tia sét phân nhánh, dùng imagegen. Chuyển mô tả thành yêu cầu cho một sprite nhìn chính diện, ghi rõ hình dáng, vùng đặc/rỗng, hướng, màu và khoảng đệm. Yêu cầu nền trong suốt thật bằng tùy chọn transparent_background. Nếu người dùng đưa ảnh, xác định đó là mẫu phong cách hay hình cần sửa. Giữ các đặc trưng họ muốn trong lần chỉnh tiếp theo.
- Với flipbook, giữ cùng canvas và tâm cho từng frame. Ghép các frame đã kiểm tra thành lưới ô bằng nhau, theo thứ tự phát. Kiểm tra chuyển động ở tốc độ đích và điểm nối nếu loop. Để padding trong mỗi ô, đặc biệt khi dùng lọc bilinear hoặc mipmap.

Mở PNG, kiểm tra kênh alpha và xem trên cả nền sáng lẫn tối. Với sprite rời, kiểm tra bốn cạnh trong suốt và silhouette ở kích thước nhỏ. Với texture lặp, xem ghép 2×2 để phát hiện đường nối. Lưu asset đã chọn vào đích người dùng yêu cầu. Nếu đang dựng prefab, đặt trong thư mục texture của hiệu ứng và gán vào material. Dùng Clamp cho sprite độc lập, Repeat cho trục cần lặp. Khớp kênh mask và chế độ blend với shader đang dùng.
