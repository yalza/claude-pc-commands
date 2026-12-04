# Một lượt quay cho cả playback và frame review

Dùng Recorder hay công cụ quay sẵn trong project. Chọn Game View cho Canvas Overlay hoặc hậu kỳ phụ thuộc lịch sử frame. Với XR, kiểm ở đúng mắt/góc nhìn mà brief yêu cầu. Khóa FPS và resolution, khớp frame đầu với trigger thật. Khi quay preview ngay sau import GPU graph, chờ biên dịch xong và cho camera render trước khi phát event. Giữ riêng ca khởi động lạnh nếu brief yêu cầu thấy lần phát đầu tiên trong game. Ghi thêm đoạn sau mốc tắt để bắt hạt còn phát, rồi kích hoạt lại cùng instance khi cần kiểm pooling. Lưu một thư mục hoặc video riêng cho mỗi lượt.

Với bản xem màu đục từ camera trong Unity 2022.3+/6, [CameraFrames.cs](scripts/CameraFrames.cs) là phương án khi project thiếu Recorder. Helper render lại camera ở trạng thái hiện tại. Nó hỗ trợ Built-in và SRP có `StandardRequest`. Dùng base camera với URP. Nếu cần đo frame time, chạy Profiler trong một lượt riêng vì việc đọc pixel về CPU và ghi PNG ảnh hưởng phép đo.

Biên dịch helper vào cùng assembly hoặc assembly mà harness Editor có thể tham chiếu. Chuẩn bị một take bằng `new PcCommands.VfxPreview.CameraFrames(absoluteDirectory, width, height)` và gọi `take.Capture(camera)` mỗi frame sau khi gameplay, VFX và camera đã cập nhật, ở ngoài callback render. Số frame đã ghi là `take.Count`. Trong Play Mode có thể đặt `Time.captureDeltaTime = 1f / fps` cho lượt quay. Ở cuối lượt, cả khi bị ngắt, gọi `take.Dispose()` và trả lại giá trị thời gian trước đó trong `finally` hoặc `OnDisable`. Kiểm ảnh thực ở mốc đầu và mốc tắt. Dùng take mới nếu lần trước bị ngắt.

Với chuỗi PNG đã quay, ví dụ sau dùng FPS 30. Chạy từ thư mục chứa `frame_000000.png` và ghi đầu ra bên ngoài thư mục đó. Thay đường dẫn tới [frames.py](vfx-particle-texture/scripts/frames.py) bằng đường dẫn thực trong plugin. Từ cùng chuỗi ảnh có thể ghép MP4 nếu máy có FFmpeg:

```sh
python /path/to/frames.py sheet . ../review.png --fps 30 --times 0.1 0.4 0.9
ffmpeg -n -framerate 30 -start_number 0 -i frame_%06d.png -c:v libx264 -pix_fmt yuv420p -movflags +faststart ../preview.mp4
```

Chọn mốc nằm trong thời lượng quay. Với GIF hoặc video tham chiếu có thời gian hiển thị frame thay đổi, dùng timestamp của nguồn khi đối chiếu.
