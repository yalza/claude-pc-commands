---
name: creative-video-verify
description: Tạo và nghiệm thu video creative theo reference và mô tả bằng tiêu chí đo được. Dùng khi cần khớp chính xác bố cục, camera, chuyển động, nhịp, màu, chữ, âm thanh hoặc continuity, với vòng render, đối chiếu và sửa lỗi có bằng chứng.
---

# Creative Video Verify

Skill này dùng để sản xuất video và chứng minh video đạt brief. Mục tiêu là giữ đúng ý định sáng tạo trong mô tả, khớp các đặc tính quan trọng của reference ở mức được phép, rồi bàn giao bằng chứng để có thể kiểm tra lại. Không đánh dấu final chỉ vì một frame trông đẹp hoặc vì prompt đã được viết đầy đủ.

## Khi sử dụng

Dùng skill cho video tạo mới, video quay từ Unity hoặc Blender, motion graphics, screen capture, live-action, video từ footage có sẵn, video có reference, hoặc video cần bám chặt một mô tả chi tiết. Skill này hoạt động cùng creative-video-studio, qcanim và renderer đang có. Nó thêm lớp đo lường và nghiệm thu, không thay thế pipeline dựng video.

Nếu reference là sản phẩm của bên khác, chỉ học cấu trúc, nhịp và nguyên lý hình ảnh khi người dùng chưa xác nhận quyền sử dụng. Không sao chép footage, audio, logo, khuôn mặt, câu chữ hoặc nhận diện độc quyền.

## Nguyên tắc bắt buộc

- Giữ nguyên file reference, brief đã khóa, asset nguồn, prompt, seed hoặc tham số sinh, các take và bản render cuối. Không ghi đè take cũ.
- Chuyển mọi yêu cầu quan trọng thành tiêu chí quan sát được. Mỗi tiêu chí có giá trị đích, dung sai, mức bắt buộc, nguồn và bằng chứng.
- So sánh reference và output ở cùng tỉ lệ, cùng hướng nhìn và cùng mốc thời gian. Nếu FPS hoặc thời lượng khác nhau, lập bảng ánh xạ thời gian trước khi so.
- Tách lỗi nội dung, bố cục, hình ảnh, motion, audio, chữ và kỹ thuật. Mỗi lượt sửa chỉ thay một nguyên nhân chính để biết lỗi đã được khắc phục.
- Dùng preview trước master. Chỉ gọi bản cuối khi tất cả tiêu chí bắt buộc có kết quả `pass` và file thực tế đã được phát hoặc giải mã kiểm tra.
- Nếu thiếu reference, asset, quyền sử dụng, renderer hoặc bằng chứng playback, ghi `blocked` và nêu chính xác điều kiện còn thiếu. Không gọi placeholder là final.

## Quy trình chuẩn

### 1. Khóa brief và hợp đồng nghiệm thu

Tạo `brief.md` và `acceptance-matrix.csv` trước khi dựng. Đọc [schema acceptance matrix](references/acceptance-matrix.md) trước khi điền file. Ghi mục tiêu, khán giả, nền tảng, thời lượng, tỉ lệ, độ phân giải, FPS, codec, màu, ngôn ngữ, CTA, yêu cầu âm thanh, caption, asset, quyền sử dụng và điều cấm.

Tách brief thành các nhóm tiêu chí sau

- Nội dung gồm subject, hành động, đạo cụ, câu chuyện, claim và CTA
- Bố cục gồm vị trí, kích thước, hướng nhìn, khoảng trống, safe area và chữ
- Camera gồm loại ống kính hoặc orthographic, góc, khoảng cách, chuyển động, tốc độ và điểm khóa
- Ánh sáng và màu gồm nguồn sáng, bóng, exposure, white balance, palette, contrast và grain
- Motion gồm pose đầu/cuối, mốc hành động, hướng, easing, nhịp, loop và chuyển cảnh
- Audio gồm thoại, nhạc, ambience, foley, SFX, sync, loudness và channel layout
- Kỹ thuật gồm duration, frame count, resolution, frame rate, codec, pixel format và tên file

Mỗi dòng trong matrix phải có `shot_id`, `criterion_id`, `source_timecode`, `output_timecode`, `metric`, `target`, `tolerance`, `evidence`, `status` và `mandatory`. Có thể thêm `category`, `requirement` và `notes`. Với mô tả định tính, nêu dấu hiệu nhìn thấy được. Ví dụ, "camera thấp và subject ở 1/3 phải" trở thành vị trí tâm subject trong vùng chuẩn hóa, khoảng nhìn thấy mặt đất và hướng camera.

Đặt tolerance riêng cho từng metric. Nếu brief chưa có tolerance, dùng mốc khởi đầu bảo thủ và ghi rõ trong matrix để người dùng sửa. Có thể bắt đầu với shot boundary sai lệch không quá 2 frames, cue sai lệch không quá 1 frame, tâm subject sai lệch không quá 3% khung hình, scale sai lệch không quá 5% và text sai một ký tự là fail. Đây là mốc kiểm tra, không phải giới hạn cố định cho mọi thể loại.

Chỉ hỏi khi thiếu thông tin làm thay đổi sản phẩm. Nếu có thể tự suy ra, chọn mặc định hợp lý và ghi vào brief cùng lý do.

### 2. Phân tích reference trước khi tạo shot

Kiểm tra path hoặc URL, quyền đọc, định dạng, duration, resolution, aspect ratio, FPS, frame count, codec, color space và audio track. Dùng `ffprobe` hoặc công cụ tương đương khi có thể. Tách audio ra phân tích riêng nếu model đọc frame nhưng không đọc được audio.

Tạo `reference-analysis.json` với các phần sau

- metadata của file và tool dùng để đọc
- frame anchors ở đầu, cuối, hook, các điểm đổi shot, pose và beat quan trọng
- shot map với start, end, shot size, camera, subject, background, text và transition
- event map với timestamp, hành động, hướng, tốc độ và khoảng giữ pose
- color, lighting, typography và sound notes
- các đặc tính được phép học từ reference và các đặc tính phải tạo mới

Nếu aspect ratio, crop hoặc orientation của reference khác output, ghi `aspect_mapping` với source canvas, output canvas, crop window, letterbox hoặc reframe rule. Chuyển anchor qua mapping đó trước khi tính sai lệch. Không so pixel trực tiếp giữa hai canvas chưa được quy đổi.

Với mỗi shot, ghi fingerprint gồm normalized subject bounding box, subject center, scale, camera angle, motion direction, dominant colors, text box, cut type và audio cue. Tọa độ normalized dùng khoảng `0..1` theo chiều rộng và chiều cao frame. Ghi tool, version và giới hạn phân tích trong cùng file.

Nếu reference chỉ là ảnh tĩnh, khóa camera, bố cục, silhouette, palette và ánh sáng từ ảnh. Nhịp và thời lượng phải lấy từ brief hoặc được ghi là giả định.

### 3. Khóa style, camera và continuity

Tạo `style-lock.md` và `shotlist.csv`. Mỗi shot cần có timecode, purpose, subject, camera, framing, lens hoặc orthographic size, background, lighting, motion, transition, text, audio, asset IDs, continuity IDs và tiêu chí pass riêng.

Xác định anchor có thể đo được trước khi render. Các anchor thường dùng là tâm và bounding box của subject, đường chân trời, mép sản phẩm, vị trí mắt, điểm chạm đất, vị trí chữ, hướng chuyển động, thời điểm cut và thời điểm hit âm thanh. Dùng tọa độ chuẩn hóa từ 0 đến 1 khi so các độ phân giải khác nhau.

Không đổi camera, tỉ lệ, palette, seed, character sheet hoặc audio bed giữa các shot nếu style lock chưa cho phép. Nếu cần đổi, tạo version mới và cập nhật matrix.

### 4. Preflight trước khi quay

Kiểm tra tool và asset thực tế. Xác nhận project, scene, camera, render pipeline, renderer, fonts, codec, audio provider, storage và quyền ghi file. Kiểm tra asset có đúng version, tỉ lệ, alpha, màu, pivot, frame rate và license.

Tạo shot proof dài khoảng 3 đến 5 giây cho rủi ro lớn nhất của từng camera hoặc lighting setup độc nhất. Nếu các shot dùng setup giống nhau, một proof đại diện là đủ khi matrix ghi rõ phạm vi. Đối chiếu proof với reference hoặc style frame trước khi render toàn bộ. Nếu proof lệch camera, silhouette, tỷ lệ chủ thể, nhịp, màu hoặc âm thanh thì sửa ở nguồn trước khi nhân lên các shot khác.

### 5. Sản xuất theo take có truy vết

Dựng rough cut trước rồi mới dựng fine cut và master. Tổ chức file theo take riêng. Lưu prompt, seed, model hoặc backend thực tế, phiên bản tool, scene, camera settings, asset IDs, audio stems và thời điểm render.

Mỗi take phải có manifest gồm source, output, settings, warnings và parent take. Khi dùng Unity hoặc Blender, quay đúng camera đích và render pipeline đích. Khi dùng footage, giữ bản gốc và edit decision list có timecode. Khi tạo audio, giữ dialogue, music, SFX và ambience thành stem riêng nếu workflow hỗ trợ.

### 6. Đối chiếu bằng overlay và bằng chứng

Sau mỗi rough cut và trước master, thực hiện cả hai lớp kiểm tra sau

1. Kiểm tra kỹ thuật bằng metadata, số frame, duration, decode, audio track, A/V sync, black frame, freeze frame, dropout, clipping và vùng an toàn.
2. Kiểm tra nội dung bằng playback ở tốc độ đích, dừng tại các anchor, xem cạnh nhau, wipe và overlay bán trong suốt. Khi có thể, tạo difference image hoặc perceptual similarity report để ghi vị trí lệch.

Đối chiếu theo từng dòng matrix. Ghi `reference_time`, `output_time`, `frame`, giá trị quan sát được, sai lệch, file bằng chứng và kết luận. Evidence phải thuộc đúng take đang kiểm tra, có timecode hoặc frame index, và dùng cùng kích thước, crop, opacity cùng color space khi tạo overlay. Không dùng một điểm giống tổng quát để che một tiêu chí bắt buộc bị fail.

Các kiểm tra tối thiểu

- Subject đúng danh tính, số lượng, silhouette, pose, vị trí, kích thước và hướng
- Camera và framing giữ đúng anchor, headroom, lead room, horizon và safe area
- Hành động xuất hiện đúng thứ tự, hướng, mốc thời gian, easing và trạng thái kết thúc
- Ánh sáng, màu, exposure, white balance, texture và grain liên tục giữa các shot
- Text và caption đúng chính tả, thời điểm, font, vùng an toàn, contrast và thời gian đọc
- Audio đúng nội dung, sync, loudness, channel layout và mức nền dưới thoại
- Output mở được, đúng thông số, không có frame đen, freeze, flicker hoặc encode error

### 7. Vòng sửa có kiểm soát

Khi một tiêu chí fail, phân loại nguyên nhân gốc theo shot. Sửa biến có liên quan ở nguồn, tạo take mới và lặp lại đúng anchor đó. Không sửa bằng crop, speed change, blur hoặc color filter nếu các thao tác này che lỗi nhưng làm lệch tiêu chí khác.

Thứ tự ưu tiên là reference hoặc brief sai, camera và framing, subject hoặc asset, motion và timing, ánh sáng và màu, text, audio, rồi encode. Giữ lại take fail để có thể kiểm tra nguyên nhân. Nếu hai hoặc ba lượt sửa cùng một nguyên nhân không tạo tiến bộ, dừng lặp mù, chạy chẩn đoán mới hoặc đổi phương pháp rồi tiếp tục khi còn đường sửa. Chỉ ghi `blocked` khi nguyên nhân phụ thuộc vào quyền, tool, asset hoặc thông tin chưa có.

### 8. Final QC và bàn giao

Chỉ gọi final khi mọi dòng `mandatory=true` là `pass`, mọi evidence tồn tại và metadata của file final khớp brief. Một dòng mandatory có trạng thái `fail`, `blocked` hoặc `unverified` làm trạng thái chung thành `failed` hoặc `blocked`. Tạo `qa/report.json` và `qa/report.md` với tổng hợp pass, fail, blocked, cảnh báo, tool, phiên bản, đường dẫn bằng chứng và người hoặc agent thực hiện review.

Bộ bàn giao tối thiểu gồm

```text
creative-video/
  brief.md
  style-lock.md
  reference-analysis.json
  acceptance-matrix.csv
  shotlist.csv
  asset-manifest.json
  takes/<take-id>/...
  previews/<version>.mp4
  qa/report.json
  qa/report.md
  final/<version>.mp4
  source/
```

Nếu chỉ xuất được image sequence hoặc gói dựng, ghi rõ định dạng thực tế, bước còn thiếu và lệnh render có thể chạy. Không đổi tên preview thành final để che việc thiếu renderer.

## Tiêu chuẩn đầu ra

- Video khớp brief ở các tiêu chí nội dung, hình ảnh, motion, audio, chữ và kỹ thuật đã khóa.
- Mỗi kết luận có timestamp hoặc frame, phép đo hoặc mô tả quan sát được và đường dẫn bằng chứng.
- Reference và output được so ở cùng mốc thời gian hoặc có bảng ánh xạ rõ ràng.
- Final có metadata và playback evidence. Chỉ có file tồn tại chưa đủ để kết luận video đạt.
- Các sai lệch còn lại, giả định, placeholder và giới hạn của tool được nêu trong handoff.

## Lệnh kiểm tra mẫu

```powershell
ffprobe -v error -show_streams -show_format -of json .\final\master.mp4 > .\qa\ffprobe.json
ffmpeg -v error -i .\final\master.mp4 -f null -
```

Khi có công cụ phân tích frame, trích xuất các mốc theo `reference-analysis.json`, tạo contact sheet, overlay và ghi kết quả vào `qa/report.json`. Nếu không có công cụ so ảnh hoặc audio, thực hiện review bằng playback, lưu timestamp và nói rõ giới hạn trong báo cáo.
