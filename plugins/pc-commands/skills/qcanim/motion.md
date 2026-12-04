# Dựng chuyển động và quay trong Unity

## Chốt những gì phải thấy

Từ brief và asset thực tế, xác định đối tượng, góc nhìn, tư thế đầu/cuối, các mốc hành động, hướng và biên độ, thời lượng, nhịp, kiểu lặp. Xác định sản phẩm cần giao (clip dùng trong game, chỉnh state hiện có, video, hoặc cả hai). Ghi lựa chọn tự suy ra như FPS, camera hay khoảng giữ pose vào plan để người dùng có thể sửa. Chọn 2D, 3D hoặc cả hai theo yêu cầu cụ thể.

Với video/GIF mẫu, ghi thời điểm các pose chính, đoạn tăng/giảm tốc và điểm cắt vòng. Với ảnh tĩnh, dùng ảnh để khớp pose và bố cục, lấy nhịp từ brief hoặc ghi giả định. Với mô tả bằng chữ, biến các chi tiết quan trọng thành tiêu chí quan sát được. Ví dụ, “nhảy lên rồi đáp đúng chỗ trong 1 giây” cần thấy điểm rời đất, đỉnh, điểm chạm, thời lượng và vị trí đáp. Chỉ đặt dung sai có ý nghĩa theo đơn vị, FPS và mức chính xác của brief.

## Dựng và gắn vào project

Kiểm tra đúng project đang mở, prefab/scene đích, hierarchy dưới Animator, clip/controller/Timeline và camera hiện có. Dùng các thao tác Editor/MCP mà phiên thực thi thực sự cung cấp, hoặc Unity Editor API trong phạm vi plan. Lưu clip chỉnh sửa thành `.anim` riêng nếu clip nguồn nằm trong model import chỉ đọc.

- **2D bằng sprite** — lấy đúng sprite con trong spritesheet, sắp theo thứ tự hành động. Dùng object-reference key trên `SpriteRenderer.m_Sprite` cho từng lần đổi hình, đặt rõ thời gian giữ hình cuối. Kiểm pivot, pixels per unit và sorting tại các pose dễ rung hoặc biến mất. Với nhân vật có xương, đặt key trên rig có sẵn. Với UI, dùng thuộc tính của `RectTransform` và kiểm ở kích thước Canvas đích.
- **3D** — dùng clip transform cho đạo cụ, Generic cho hierarchy xương tương ứng hoặc Humanoid với Avatar tương thích. Kiểm trục local/world, pivot, hướng nhìn, tiếp xúc chân và root motion khi có di chuyển. Với một vòng 360°, đặt curve Euler liên tục theo trục hoặc chia thành các cung nhỏ hơn 180° nếu dùng quaternion. Xem hướng ở ¼, ½, ¾ vòng. Pose đầu và cuối trùng nhau vẫn có thể là một vật đứng yên.
- **Phát trong game** — giữ binding tương đối với đúng gốc Animator, nối vào state/transition hoặc Timeline mà brief yêu cầu. Thử bằng trigger, input hoặc điểm vào thực tế nếu đó là tiêu chí. Khi chỉ quay animation sẵn có, dùng clip/state và camera hiện tại hoặc camera đã thống nhất cho cảnh quay.

## Quay và xuất

Dùng Game View hoặc camera đích. Với Unity Recorder có sẵn, chọn Movie hoặc Image Sequence, nguồn hình, độ phân giải, FPS cố định và khoảng frame. Canh frame đầu với lúc bắt đầu hành động. Chọn Game View khi cần Canvas Overlay, camera stack hay kết quả compositing cuối. Ghi Play Mode cho Animator transition, IK, root motion, Timeline, physics hoặc hành vi do script điều khiển. Lưu vào thư mục riêng của lượt quay.

Với clip sprite/transform độc lập trên Built-in Render Pipeline, có thể dùng [CaptureClipFrames.cs](scripts/CaptureClipFrames.cs) để lấy chuỗi PNG theo thời gian clip. Cách gọi và ghép MP4 có trong [hướng dẫn quay clip độc lập](capture.md). Dùng đường quay tương thích với render pipeline của project. Nếu chỉ có thể xuất PNG trong khi brief yêu cầu video, ghi nhận phần video còn thiếu.

## Nghiệm thu theo thời gian

1. Mở bản quay thực tế sau lần sửa cuối. Xem ở tốc độ phát đích và dừng ở các mốc đã chốt. Nếu chỉ có chuỗi frame, phát chuỗi theo đúng FPS. Đối chiếu cạnh nhau với reference ở cùng góc nhìn, tỉ lệ và thời điểm hành động khi có mẫu.
2. Kiểm cả pose **và khoảng giữa các pose**. Với loop, phát nối ít nhất hai chu kỳ để thấy khựng, trượt hoặc lặp dư một frame. Với one-shot, kiểm tư thế kết thúc và khoảng giữ theo brief. Kiểm file bàn giao mở được, đúng kích thước, số frame, thời lượng và FPS yêu cầu. Đối với clip độc lập, kiểm thêm pose tại chính thời điểm cuối nếu thời điểm đó nằm ngoài các mẫu video.
3. Ghi theo từng tiêu chí: yêu cầu, giá trị hoặc chuyển động quan sát được, đường dẫn bản quay và timestamp/frame, kết luận. Ví dụ: “đỉnh ở 0,50 s | frame 12/24 fps | tâm sprite cao hơn điểm đầu 1,6 unit”. Ghi góc nhìn hoặc phép đo đã dùng. Khi lệch, chỉ rõ mốc, phần lệch và nguyên nhân cần kiểm, sửa rồi quay lại theo quy trình retry hiện tại.
4. Bàn giao đường dẫn asset và bản quay, kèm kết quả đối chiếu ngắn. Chỉ nghiệm thu khi mọi tiêu chí bắt buộc có bằng chứng. Nếu thiếu project, reference bắt buộc, khả năng render hoặc bằng chứng playback, ghi phần đã làm, phần chưa kiểm và điều kiện để kiểm tiếp.
