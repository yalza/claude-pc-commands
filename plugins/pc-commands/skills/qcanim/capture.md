# Quay một AnimationClip độc lập

Helper [CaptureClipFrames.cs](scripts/CaptureClipFrames.cs) dùng camera Unity để render sprite, chuyển động transform và Generic clip có thể lấy pose trực tiếp. Dùng cho bản xem trước trên Built-in Render Pipeline. Với yêu cầu về hành vi trong game hay hình ảnh của cả scene, quay Game View theo [motion.md](motion.md).

Để dùng helper, biên dịch file trong một thư mục Editor của project thử hoặc tooling Editor của tác vụ. Khi chạy batch mode, giữ thiết bị đồ họa hoạt động để camera render được. Truyền prefab và clip thật, chuẩn bị camera theo góc đã chốt. Ví dụ sau nằm trong một phương thức Editor có các biến `prefab`, `clip` và `outputDirectory` (đường dẫn tuyệt đối, thư mục mới cho mỗi lượt). Cấu hình camera minh họa dành cho sprite tại gốc tọa độ. Với model 3D, bố trí camera, ánh sáng và vật liệu theo brief.

```csharp
var scene = UnityEditor.SceneManagement.EditorSceneManager.NewPreviewScene();
try
{
    var root = (UnityEngine.GameObject)UnityEditor.PrefabUtility.InstantiatePrefab(prefab, scene);
    var view = new UnityEngine.GameObject("Preview Camera");
    UnityEngine.SceneManagement.SceneManager.MoveGameObjectToScene(view, scene);
    var camera = view.AddComponent<UnityEngine.Camera>();
    camera.orthographic = true;
    camera.orthographicSize = 3;
    camera.transform.position = new UnityEngine.Vector3(0, 0, -10);
    camera.clearFlags = UnityEngine.CameraClearFlags.SolidColor;
    camera.backgroundColor = UnityEngine.Color.gray;
    int frames = PcCommands.AnimationPreview.CaptureClipFrames.Write(
        root, clip, camera, outputDirectory, 1280, 720, 30);
}
finally
{
    UnityEditor.SceneManagement.EditorSceneManager.ClosePreviewScene(scene);
}
```

Truyền đối tượng gốc của các binding vào `Write`. Frame `i` lấy pose tại `i / fps`, bắt đầu từ 0 và kết thúc ngay trước `clip.length`. Ví dụ một vòng 2 giây ở 30 fps cho 60 PNG, đánh số từ 000000 đến 000059. Nếu video nhảy dài 1 giây ở 24 fps phải thấy bóng đáp đất, đặt tiếp xúc muộn nhất ở frame 23 hoặc kéo dài bản quay nếu brief cho phép. Nếu bị ngắt giữa chừng, giữ chuỗi chưa đủ để chẩn đoán và quay lại vào thư mục mới.

Khi cần MP4 và có FFmpeg, chạy trong thư mục PNG. Thay 30 bằng FPS đã dùng khi quay. Công thức H.264 này dùng chiều rộng và chiều cao chẵn, cho video màu đục. Với yêu cầu nền trong suốt, chọn chuỗi PNG RGBA hoặc định dạng video hỗ trợ alpha theo brief và kiểm kênh alpha.

```sh
ffmpeg -n -framerate 30 -start_number 0 -i frame_%06d.png -c:v libx264 -pix_fmt yuv420p -movflags +faststart preview.mp4
ffprobe -v error -select_streams v:0 -count_frames -show_entries stream=width,height,avg_frame_rate,nb_read_frames,duration -of json preview.mp4
```

So số frame giải mã được với số frame cần giao và xem video thực. Nếu dùng một bộ mã hóa khác, kiểm các thuộc tính tương đương trên file xuất cuối.
