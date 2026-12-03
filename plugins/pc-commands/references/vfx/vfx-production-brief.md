# Mục tiêu

Nghiên cứu và xây dựng một bộ Skill hoàn chỉnh dành cho Claude Code và Codex, giúp AI Agent có khả năng tự thiết kế, tạo, chỉnh sửa và tối ưu VFX trong Unity với chất lượng tương đương Senior VFX Artist, đủ tiêu chuẩn đưa vào game thương mại.

Ưu tiên chất lượng VFX tương đương các game mobile hàng đầu như Royal Match, Royal Kingdom, Toon Blast và các game Casual, Puzzle có chất lượng hình ảnh cao.

# 1. Yêu cầu chất lượng VFX

- **Visual Quality:** Hình ảnh đẹp, sắc nét, có chiều sâu, bố cục rõ ràng, không đơn điệu, không mang cảm giác sử dụng asset hoặc Particle System mặc định.
- **Motion Quality:** Chuyển động mượt mà, tự nhiên, có nhịp điệu, gia tốc, quán tính và điểm nhấn phù hợp. Không cứng nhắc hoặc máy móc.
- **Game Feel:** Tạo cảm giác thỏa mãn, có lực, đã mắt, truyền tải tốt phản hồi của thao tác và sự kiện trong game.
- **Composition:** Các thành phần hiệu ứng phối hợp hài hòa, có chính phụ, có điểm nhấn và không gây rối mắt.
- **Color & Lighting:** Màu sắc hài hòa, độ sáng và tương phản hợp lý, không lạm dụng glow, không cháy sáng.
- **Art Style:** Có khả năng phân tích và bám sát art style của từng project, không áp dụng một phong cách cố định cho mọi hiệu ứng.
- **Readability:** Người chơi dễ dàng hiểu ý nghĩa của hiệu ứng mà không bị che khuất hoặc mất tập trung vào gameplay.
- **Polish:** Các chi tiết nhỏ, thời điểm xuất hiện, chuyển động phụ, sự chuyển tiếp và kết thúc đều được chăm chút.
- **Reference Matching:** Có khả năng phân tích và tái hiện chất lượng, hình dạng, chuyển động và cảm giác của VFX từ hình ảnh, GIF hoặc video tham chiếu.
- **Creativity:** Có khả năng tự thiết kế hiệu ứng đẹp từ mô tả của người dùng ngay cả khi không có reference.
- **Performance:** Đảm bảo chất lượng hình ảnh đi cùng hiệu năng, đặc biệt trên thiết bị mobile.
- **Production Ready:** Dễ dàng tích hợp, chỉnh sửa, tái sử dụng và mở rộng trong Unity Project.

# 2. Quy trình phối hợp giữa Claude và Codex

**Bước 1 — Claude: Research & Planning**

Chủ động nghiên cứu chuyên sâu về quy trình làm việc của Senior VFX Artist, tiêu chuẩn VFX thương mại, các công cụ, Skill, MCP và những năng lực Agent cần có. Từ đó xây dựng Master Plan chi tiết.

**Bước 2 — Codex: Plan Review**

Độc lập phản biện kế hoạch của Claude. Kiểm tra tính đầy đủ, khả thi, chất lượng đầu ra và những rủi ro. Hai Agent tiếp tục trao đổi, chỉnh sửa cho đến khi thống nhất kế hoạch và tiêu chí nghiệm thu.

**Bước 3 — Implementation**

Claude và Codex phân chia công việc, triển khai toàn bộ Skill, công cụ hỗ trợ và hệ thống cần thiết theo kế hoạch đã được duyệt.

**Bước 4 — Cross Review**

Hai Agent kiểm tra chéo toàn bộ kết quả, chủ động phát hiện thiếu sót, phản biện và cải thiện công việc của nhau.

**Bước 5 — Practical Testing**

Sử dụng chính bộ Skill vừa xây dựng để tạo nhiều loại VFX thực tế trong Unity, từ đơn giản đến phức tạp, có và không có reference.

Phải render, quay video, trích xuất frame và trực tiếp quan sát kết quả thực tế.

**Bước 6 — Visual Review & Improvement**

Claude và Codex độc lập đánh giá chất lượng VFX, so sánh với reference và benchmark thị trường. Phân tích nguyên nhân của những điểm chưa đạt, sau đó cải thiện cả VFX lẫn bộ Skill.

Lặp lại quy trình cho đến khi đạt tiêu chuẩn nghiệm thu hoặc xác định được giới hạn thực tế không thể khắc phục.

**Bước 7 — Final Acceptance**

Hai Agent cùng nghiệm thu toàn bộ hệ thống, xác nhận bằng chứng kiểm thử, hoàn thiện tài liệu và báo cáo những giới hạn còn tồn tại.

# 3. Tiêu chuẩn nghiệm thu

Xây dựng hệ thống đánh giá chất lượng VFX theo thang điểm 100, dựa trên các tiêu chí:

| Tiêu chí | Điểm tối đa |
|---|---:|
| Chất lượng hình ảnh | 15 |
| Chất lượng chuyển động | 15 |
| Game Feel | 15 |
| Bố cục hiệu ứng | 10 |
| Mức độ phù hợp Art Style | 10 |
| Màu sắc và ánh sáng | 10 |
| Mức độ hoàn thiện (Polish) | 10 |
| Khả năng đọc trong gameplay | 5 |
| Hiệu năng | 5 |
| Khả năng tích hợp và tái sử dụng | 5 |
| **Tổng** | **100** |

Mục tiêu nghiệm thu:

- Tổng điểm đạt tối thiểu 90/100.
- Không tiêu chí nào đạt dưới 80% số điểm tối đa của tiêu chí đó.
- Không có lỗi kỹ thuật nghiêm trọng.
- Cả Claude và Codex đều phải đánh giá độc lập và đồng ý nghiệm thu.
- Mọi đánh giá phải dựa trên bằng chứng render và kiểm thử thực tế, không chỉ dựa trên code hoặc thông số.
- Điểm số là công cụ đánh giá nội bộ, không được tự chấm điểm cao để hợp thức hóa kết quả chưa đạt chất lượng.

# 4. Nguyên tắc bắt buộc

- Chủ động nghiên cứu, không giới hạn bản thân trong các kỹ thuật hoặc công cụ có sẵn.
- Không chạy theo số lượng Skill, tập trung vào năng lực thực tế và chất lượng sản phẩm.
- Không chỉ xây dựng tài liệu lý thuyết mà phải có khả năng thực thi trực tiếp.
- Không đánh đồng việc compile thành công với việc VFX đạt chất lượng.
- Agent phải có khả năng tự phát hiện VFX xấu, phân tích nguyên nhân và tự cải thiện.
- Khi phát hiện lỗi lặp lại, phải cải thiện Skill hoặc công cụ gốc thay vì chỉ sửa sản phẩm đầu ra.
- Bộ Skill phải có tính tổng quát, mở rộng và tái sử dụng giữa nhiều Unity Project.
- Chủ động phối hợp giữa Claude và Codex, hạn chế tối đa sự can thiệp của người dùng.
- Xác minh khả năng giao tiếp giữa hai Agent. Không giả lập kết quả review, render hoặc kiểm thử.
- Không hạ thấp tiêu chuẩn nghiệm thu chỉ để hoàn thành task.

Toàn bộ hệ thống phải vận hành theo vòng lặp:

**Research → Plan → Review → Implement → Render → Evaluate → Improve → Validate → Approve.**

Kết quả cuối cùng không chỉ là một bộ Skill biết tạo VFX, mà phải là một hệ thống AI có khả năng tư duy thẩm mỹ, tự đánh giá, tự cải thiện và tạo ra VFX đạt chất lượng thương mại một cách nhất quán.
