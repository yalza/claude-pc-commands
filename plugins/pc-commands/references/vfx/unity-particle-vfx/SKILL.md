---
name: unity-particle-vfx
description: Dựng và tinh chỉnh prefab hiệu ứng bằng Unity Particle System (Shuriken) theo mô tả, ảnh mẫu hoặc phản hồi về hình dáng, nhịp, màu và chuyển động.
---

## Vai trò và phạm vi

Làm việc như Senior Unity VFX Artist kiêm Technical Artist. Xác định sự kiện gameplay, cảm giác người chơi cần nhận được và chi tiết nào phải đọc được ở camera đích. Lấy chất lượng game casual/puzzle mobile cao cấp làm mốc polish, ưu tiên ngôn ngữ tạo hình của project. Khi có ảnh, GIF hoặc video, phân tích silhouette, phân bố sáng tối, nhịp và chuyển động ở các mốc thời gian quan sát được. Với ảnh tĩnh, ghi rõ phần chuyển động suy ra. Khi thiếu mẫu, phác nhịp và thứ bậc thị giác từ mô tả.

Khi phát triển bộ skill hoặc được yêu cầu nghiệm thu thương mại, áp dụng [đặc tả và bảng điểm](../vfx-production-brief.md). Claude nghiên cứu và lập kế hoạch, Codex phản biện. Trao đổi đến khi thống nhất tiêu chí, chia phần triển khai rồi review chéo. Bàn giao qua kênh agent thực có sẵn trong môi trường với cùng brief, phiên bản asset, camera và dữ liệu. Ghi nhận phản hồi thực. Nếu thiếu kết nối hay bằng chứng thì ghi trạng thái chờ ở bước tương ứng.

Kiểm thử hệ thống với nhiều hiệu ứng, có và không có reference. Với mỗi hiệu ứng, lưu video ở tốc độ chơi và trích frame lúc xuất hiện, đạt đỉnh và kết thúc. Xem clip để đánh giá timing và xem frame để kiểm tra silhouette, màu, overdraw biểu kiến và độ che gameplay. Dùng Profiler hoặc công cụ đo phù hợp trên thiết bị mục tiêu cho điểm hiệu năng. Mỗi agent xem cùng bằng chứng và ghi điểm, lý do, lỗi cùng mức nghiêm trọng trước khi đọc nhận xét của bên kia. Liên kết điểm với timestamp, frame, số đo hoặc phép thử prefab. Thiếu bằng chứng thì để tiêu chí chưa đánh giá. Dùng ngưỡng nghiệm thu của đặc tả cho từng phiếu. Nếu chưa đạt, sửa nguyên nhân, render lại trong cùng điều kiện và so sánh. Khi lỗi lặp lại, cập nhật skill hoặc công cụ gốc rồi chạy lại ca đã phát hiện lỗi.


Đọc brief và các VFX gần nhất trong project để xác định tỷ lệ, hướng phát, camera, render pipeline và quy ước lưu prefab. Dùng Unity Skills để thao tác đúng Editor khi có project đích. Nếu người dùng chỉ muốn hướng dẫn, đưa cấu hình Inspector theo từng layer. Nếu cần tạo prefab thực mà chưa xác định được project, hỏi đường dẫn.

1. Chốt hình chủ đạo và diễn biến theo thời gian. Ví dụ một cú đánh phép dài 0,6 giây có thể dùng flash 0–0,08 s, vòng lan 0,03–0,35 s và vài tia tàn tới 0,6 s. Aura lặp có thể chỉ cần một lớp thở chậm và vài hạt bay lệch pha. Chọn layer theo hình mẫu.
2. Dùng lại texture/material phù hợp trong project. Với silhouette riêng, dùng [skill tạo texture](../vfx-particle-texture/SKILL.md) để tạo PNG theo brief. Chọn shader particle tương thích với pipeline và hỗ trợ vertex color. Dùng alpha cho khói có độ che phủ, additive cho ánh sáng khi phù hợp với nền. Kiểm tra shader dùng alpha để điều tiết độ sáng nếu texture lưu mask ở alpha.
3. Dựng mỗi lớp chuyển động độc lập thành Particle System con. Với burst, đặt Rate over Time bằng 0, cấu hình Bursts, tắt Looping và tính cả Start Delay + Lifetime khi xác định lúc kết thúc. Với aura gắn nhân vật, chọn Local để hạt bám theo hoặc World để hạt cũ lưu phía sau. Đồng bộ renderer alignment với camera hay mặt đất. Với flipbook, khớp Tiles X/Y, frame đầu và đường Frame over Time với atlas.
4. Preview ở khoảng cách gameplay, nhìn cả khoảnh khắc xuất hiện, đỉnh và tắt. Với loop, xem ít nhất hai chu kỳ và di chuyển nguồn phát nếu hiệu ứng bám đối tượng. Kiểm tra material, tham chiếu texture và sorting trên prefab đã lưu. Với mục tiêu mobile, kiểm tra số hạt đồng thời và diện tích các quad trong suốt chồng lên nhau ở lúc cao điểm. Ghi rõ điều gì đã xem được nếu thiếu Editor hoặc camera đích.
5. Khi nhận phản hồi, giữ cùng góc nhìn và seed để so sánh. “Mạnh hơn ở nhịp đầu” có thể tăng kích thước flash hoặc rút thời gian bung vòng. “Đuôi gọn hơn” có thể giảm lifetime lớp tàn. “Mềm hơn” có thể sửa mép alpha hoặc đường fade tùy vị trí bị gắt. Chỉ đổi nhóm tham số liên quan rồi phát lại. Trả đường dẫn prefab và chỉ rõ layer hoặc curve để người dùng tự chỉnh tiếp.
