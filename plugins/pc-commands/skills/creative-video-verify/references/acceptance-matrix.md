# Acceptance matrix

Tạo `acceptance-matrix.csv` trước rough cut. Một dòng mô tả một kiểm tra có thể xác nhận bằng quan sát hoặc metric. Không gộp nhiều yêu cầu vào một dòng vì khi fail sẽ không biết cần sửa biến nào.

## Cột bắt buộc

| Cột | Cách ghi |
| --- | --- |
| `shot_id` | ID ổn định như `S01` hoặc `S02` |
| `criterion_id` | ID ổn định như `S01-COMP-01` |
| `source_timecode` | Timecode hoặc khoảng của reference |
| `output_timecode` | Timecode hoặc khoảng của bản render |
| `metric` | Tên phép đo như `subject_center_xy`, `shot_boundary`, `text_ocr`, `audio_sync` |
| `target` | Giá trị cần đạt, dùng normalized coordinate khi có thể |
| `tolerance` | Sai lệch tối đa được phép |
| `evidence` | Đường dẫn screenshot, overlay, diff, log hoặc report |
| `status` | `pending`, `pass`, `fail`, `blocked`, `unverified` |
| `mandatory` | `true` hoặc `false` |

## Mẫu CSV

```csv
shot_id,criterion_id,source_timecode,output_timecode,metric,target,tolerance,evidence,status,mandatory
S01,S01-TIME-01,00:00:00.000-00:00:02.000,00:00:00.000-00:00:02.000,duration,2.000s,0.000s,qa/S01-duration.json,pending,true
S01,S01-COMP-01,00:00:00.800,00:00:00.800,subject_center_xy,"0.50,0.42","0.03,0.03",qa/S01-overlay-0800.png,pending,true
S01,S01-COMP-02,00:00:00.800,00:00:00.800,subject_bbox_norm,"0.28,0.18,0.44,0.68","0.05 each",qa/S01-bbox-0800.json,pending,true
S01,S01-TEXT-01,00:00:01.100-00:00:01.900,00:00:01.100-00:00:01.900,text_ocr,"same approved copy",0 chars,qa/S01-ocr.json,pending,true
S01,S01-AUDIO-01,00:00:01.000,00:00:01.000,audio_sync,"cue on frame",1 frame,qa/S01-audio-sync.json,unverified,false
```

## Evidence rules

- Evidence phải trỏ tới đúng take được kiểm tra và có timecode hoặc frame index.
- Overlay dùng cùng kích thước và cùng crop. Ghi opacity và color space trong report.
- Metric định lượng cần ghi giá trị đo được cùng target và tolerance. Nhận xét cảm tính chỉ dùng làm ghi chú bổ sung.
- Khi OCR, đối chiếu với copy đã duyệt và kiểm tra vị trí, safe area, line break cùng thời gian hiển thị.
- Khi audio chưa đọc được, status là `unverified` và không được nâng thành `pass` bằng suy đoán.

## Pass gate

`qa/report.json` chỉ được có `status: "passed"` khi mọi dòng `mandatory=true` có `status: "pass"`, mọi evidence tồn tại và metadata của file final khớp brief và style-lock. Một dòng `fail`, `blocked` hoặc `unverified` bắt buộc làm trạng thái chung thành `failed` hoặc `blocked` tùy nguyên nhân.

