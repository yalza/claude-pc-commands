---
name: vfx-particle-texture
description: Tạo hoặc chỉnh texture PNG cho particle theo mô tả hay ảnh tham chiếu, gồm sprite alpha, mask hình học và flipbook cho Unity VFX.
---

## Tạo texture cho hiệu ứng

Theo [quy trình VFX](../workflow.md), chốt hình, kênh màu/alpha và cách lấy mẫu trước khi tạo texture. Khi texture là sản phẩm duy nhất, dùng reference, PNG xuất và bản xem ở kích thước đích làm bằng chứng.

Chọn đầu ra theo cách hạt sẽ hiển thị. Một billboard cần silhouette rõ ở kích thước chơi thực tế. Trail cần xác định chiều UV chạy dọc vệt. Flipbook cần kích thước ô, pivot, thứ tự frame và kiểu phát một lần hoặc lặp.

- Với vòng tròn, đốm sáng hoặc vệt tia cần chỉnh chính xác, dùng [mask.py](scripts/mask.py) bằng Python có Pillow. Ví dụ từ thư mục skill, chạy `python scripts/mask.py ring Ring.png --size 256 --radius 0.68 --width 0.06`. Bán kính tính theo nửa cạnh ảnh. Width điều khiển nửa bề dày vòng hoặc bề ngang tia. Ảnh có RGB trắng để nhuộm màu trong material.
- Với hình tự do như khói vẽ tay, lá phong cháy hoặc tia sét phân nhánh, dùng imagegen. Chuyển mô tả thành yêu cầu cho một sprite nhìn chính diện, ghi rõ hình dáng, vùng đặc/rỗng, hướng, màu và khoảng đệm. Yêu cầu nền trong suốt thật bằng tùy chọn transparent_background. Nếu người dùng đưa ảnh, xác định đó là mẫu phong cách hay hình cần sửa. Giữ các đặc trưng họ muốn trong lần chỉnh tiếp theo.
- Với flipbook, giữ cùng canvas, tâm và padding trong từng frame. Dùng [frames.py](scripts/frames.py) với Python và Pillow (≥9.1). Ví dụ `python scripts/frames.py atlas frames Smoke.png --columns 4 --max-size 2048` ghép PNG đánh số liên tục từ trái sang phải, từ hàng trên xuống. Công cụ in Tiles X/Y, chỉ số frame thật cuối và số ô đệm lặp hình cuối. Cấu hình thời gian phát theo số frame thật; với loop, chọn số cột chia hết số frame hoặc giới hạn khoảng lấy mẫu để tránh khựng. Kiểm trên renderer đích ở tốc độ chơi.
- Từ một lần quay FPS cố định, chạy `python scripts/frames.py sheet frames Review.png --fps 30 --times 0.1 0.4 0.8` với timestamp nằm trong bản quay. Thời gian tính từ ảnh đầu tiên; nhãn là chỉ số bắt đầu từ 0 và thời điểm thật của frame. Bỏ `--times` để xem nhanh các mốc cách đều. Đặt ảnh kết quả ngoài thư mục nguồn.

Mở PNG, kiểm tra kênh alpha và xem trên cả nền sáng lẫn tối. Với sprite rời, kiểm tra bốn cạnh trong suốt và silhouette ở kích thước nhỏ. Với texture lặp, xem ghép 2×2 để phát hiện đường nối. Lưu asset đã chọn vào đích người dùng yêu cầu. Nếu đang dựng prefab, đặt trong thư mục texture của hiệu ứng và gán vào material. Dùng Clamp cho sprite độc lập, Repeat cho trục cần lặp. Khớp kênh mask và chế độ blend với shader đang dùng.
