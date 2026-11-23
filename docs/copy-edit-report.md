# Báo cáo biên tập văn bản giao diện StreetBite (Anh – Việt)

Ngày 23/11/2026 · nhánh `prototype` · hai commit: `a1ce937` (fix: an empty correction message is not queued) và `0b4c238` (docs: copy edit of English and Vietnamese interface text).

Tóm tắt: đã đọc toàn bộ `vi.ts`, `en.ts`, dữ liệu mẫu (`stalls.ts`, `dishes.ts`, `guide.ts`), các chuỗi viết thẳng trong màn hình giả lập và trang của Hội, cùng `README.md`. Sửa **131 chuỗi tiếng Việt** và **14 chuỗi tiếng Anh** (không tính README). Không đụng tới chuỗi nào do đặc tả 04 cố định, không đổi khóa, placeholder, id, logic hay bố cục. Các chuỗi tiếng Anh được trích nguyên văn trong tài liệu 03 (ví dụ "Right for now", "Food-walk tour", "coming up") tôi cũng để nguyên và nêu đề xuất ở mục 3.

Chưa kiểm tra bằng mắt bố cục tiếng Việt ở 390 px: bộ e2e chỉ đo bố cục ở giao diện tiếng Anh. Tôi giữ độ dài chuỗi tương đương bản cũ, nhưng nhóm nên lướt qua các màn hình ở tiếng Việt một lần trước khi cho người dùng thử.

## 1. Bảng thuật ngữ

| English | Tiếng Việt | Ghi chú |
|---|---|---|
| stall | quán | Trước lẫn "quầy" và "quán". Đặc tả đã dùng "chủ quán"; trang của Hội dùng "Quán". "Quán số {n}". |
| vendor / owner | chủ quán | Trước lẫn "người bán" và "chủ quán". Tiếng Anh thống nhất "vendor" (trừ câu miễn trừ do đặc tả cố định, xem mục 3). |
| association | Hội (viết hoa) | Trước lẫn "hội" và "hiệp hội". Câu trả lời của đặc tả cũng gọi "Hội". |
| dish | món | Giữ nguyên. |
| order (danh từ) | đơn; lần nhắc đầy đủ: đơn gọi món | "Thêm vào đơn", "Xem đơn", "Xóa đơn". |
| to order / tab Order | Gọi món | Thay "Đặt món". Khớp "thẻ gọi món". |
| order card | thẻ gọi món | Giữ nguyên. |
| saved / save / remove | Đã lưu / Lưu / Bỏ lưu | Giữ nguyên. |
| filter | bộ lọc | Giữ nguyên. |
| sold out (quán) | hết hàng | Theo đặc tả. |
| sold out (món, trên thẻ) | hết món | Theo đặc tả. |
| closed today | nghỉ | Theo đặc tả. |
| confirmed (by vendor) | (đã) xác nhận | |
| verified (by association) | (đã) kiểm tra | Thay "xác minh"; đặc tả dùng "Hội sẽ kiểm tra". |
| Safety Profile | hồ sơ ăn uống | Thay "Hồ sơ an toàn". Cần chủ sản phẩm quyết định, xem mục 4. |
| avoid | kiêng | Giữ nguyên. "Kiêng {item}" trên chip hồ sơ. |
| diet (preset) | chế độ ăn | Giữ nguyên. |
| fit labels | Hợp với bạn / Hỏi trước / Không hợp | Theo đặc tả. |
| may contain / contains | có thể có / có | Không dùng "chứa". |
| can be left out | bỏ được, có thể bỏ | |
| tour (sản phẩm) | Tour ẩm thực đi bộ | Thay "Tour ăn vặt đi bộ". |
| tour request | yêu cầu đặt tour; ngắn: yêu cầu | Trùng với trang của Hội. |
| pending / confirmed / declined | Chờ xác nhận / Đã xác nhận / Đã từ chối | |
| sun mode | Chế độ ngoài trời | Thay "Chế độ nắng". |
| offline | không có mạng; "đã lưu về máy" | Bỏ "ngoại tuyến". |
| demo / prototype | demo | "Công cụ demo", "Đồng hồ demo", "dữ liệu demo". |
| report wrong information | báo thông tin sai | Giữ nguyên. |
| correction (trang của Hội) | góp ý sửa | Giữ nguyên. |
| hours | giờ bán | Một từ cho cả khách và Hội (trước Hội thấy "Giờ mở"). |
| fair order | xếp luân phiên | Thay "Thứ tự công bằng". Xem mục 4. |
| e-mail | email | Tiếng Anh giữ "e-mail" vì đặc tả cố định. |
| soy sauce / pickles / fried | xì dầu / dưa góp / rán | Cách gọi miền Bắc thay "nước tương", "đồ chua", "chiên". Cùng một nguyên liệu. |
| filming | quay video | Thay "quay phim". |
| you / we | bạn / (lược chủ ngữ, hoặc "ứng dụng", "Hội") | Bỏ "chúng tôi". |

## 2. Các chuỗi đã sửa

### 2.1 `app/src/i18n/vi.ts` (93)

| Khóa / vị trí | Trước | Sau | Lý do |
|---|---|---|---|
| `nav.label` | Chính | Menu chính | Nhãn cho trình đọc màn hình; "Chính" đứng một mình không rõ nghĩa. |
| `nav.order` | Đặt món | Gọi món | Ở quán vỉa hè người ta "gọi món"; "đặt món" gợi ý đặt trước/giao hàng. Khớp với "thẻ gọi món". |
| `err.date` | Chọn ngày từ ngày mai đến tối đa 60 ngày tới. | Chọn ngày trong vòng 60 ngày tới, sớm nhất là ngày mai. | Câu cũ dịch từng chữ ("đến tối đa 60 ngày tới"). |
| `err.groupSize` | Nhóm từ 1 đến 12 người. Nếu đông hơn, hãy gửi hai yêu cầu. | Mỗi nhóm từ 1 đến 12 người. Nếu đông hơn, hãy gửi hai yêu cầu. | Thêm "Mỗi" cho thành câu. |
| `err.contactName` | Cho chúng tôi biết hỏi tên ai. | Nhập tên người liên hệ. | "Cho chúng tôi biết hỏi tên ai" là dịch máy, khó hiểu; dùng đúng tên trường. |
| `err.contact` | Nhập số điện thoại hoặc e-mail. | Nhập số điện thoại hoặc email. | Tiếng Việt viết "email", không gạch nối. |
| `fit.reason.removable` | Có thể làm không có {items} — hãy hỏi | Có thể bỏ {items} — hãy hỏi | "Làm không có" lủng củng; "bỏ" là từ người bán vẫn dùng, khớp dòng nước mắm. |
| `fit.reason.unconfirmed` | Người bán chưa xác nhận | Chủ quán chưa xác nhận | Thống nhất "chủ quán" (đặc tả đã dùng "hỏi chủ quán"). |
| `confirm.yes` | Người bán đã xác nhận · hội đã xác minh · {date} | Chủ quán đã xác nhận · Hội đã kiểm tra · {date} | Thống nhất "chủ quán", "Hội"; "xác minh" là từ hành chính, đặc tả dùng "kiểm tra". |
| `stall.line` | Quầy số {n} · {kind} | Quán số {n} · {kind} | Thống nhất một từ "quán" (trước lẫn "quầy" và "quán"). |
| `busy.caption` | Thường đông {blocks} · vắng hơn sau {end} | Thường đông lúc {blocks} · vắng hơn sau {end} | Thêm "lúc" trước khung giờ cho thành câu. |
| `welcome.title` | Hồ sơ an toàn của bạn | Hồ sơ ăn uống của bạn | "Hồ sơ an toàn" là dịch từng chữ, người Việt không hiểu ngay là về ăn kiêng/dị ứng. |
| `welcome.intro` | Cho chúng tôi biết bạn kiêng gì. Chúng tôi đánh dấu món ăn và viết bằng tiếng Việt vào thẻ gọi món. | Hãy cho biết bạn kiêng gì. Ứng dụng sẽ gắn nhãn cho từng món và ghi điều bạn kiêng bằng tiếng Việt lên thẻ gọi món. | Bỏ lặp "chúng tôi"; "đánh dấu món ăn và viết bằng tiếng Việt" thiếu tân ngữ, không rõ viết gì. |
| `welcome.preview.empty` | Chưa có gì để cảnh báo. Hãy chọn dị ứng hoặc món bạn kiêng. | Chưa có gì cần ghi. Hãy chọn thứ bạn dị ứng hoặc kiêng. | "Món bạn kiêng" sai nghĩa (người dùng chọn thành phần, không chọn món). |
| `welcome.legend.fits` | Món này không có gì bạn kiêng | Món không có thứ bạn kiêng | Ba dòng chú giải viết song song, cùng dùng "có" như nhãn lý do. |
| `welcome.legend.ask_first` | Có thể chứa thứ bạn kiêng. Hãy hỏi người bán | Món có thể có thứ bạn kiêng. Hãy hỏi chủ quán | Song song với hai dòng kia; "chủ quán" thống nhất. |
| `welcome.legend.not_for_you` | Có chứa thứ bạn kiêng | Món có thứ bạn kiêng | Song song; bỏ "có chứa" thừa chữ. |
| `welcome.disclaimer` | Bản dịch giúp bạn giao tiếp nhưng không đảm bảo an toàn. Nếu dị ứng nặng, hãy luôn xác nhận lại với người bán. | Bản dịch giúp bạn giao tiếp nhưng không đảm bảo an toàn. Nếu bạn bị dị ứng nặng, hãy luôn hỏi lại chủ quán. | "Xác nhận lại với người bán" cứng; "hỏi lại chủ quán" là cách nói thường ngày. |
| `settings.text.larger` | Lớn hơn | Rất lớn | "Lớn hơn" đứng cạnh "Lớn" dễ hiểu thành so sánh, không phải mức thứ ba. |
| `settings.sun` | Chế độ nắng | Chế độ ngoài trời | "Chế độ nắng" là dịch từng chữ của "Sun mode"; điện thoại tiếng Việt gọi là "chế độ ngoài trời". |
| `settings.sun.hint` | Tương phản cao khi ngoài trời nắng | Tăng tương phản để dễ đọc dưới nắng | Nói rõ lợi ích, gọn hơn. |
| `settings.profile` | Sửa hồ sơ an toàn | Sửa hồ sơ ăn uống | Theo thuật ngữ "hồ sơ ăn uống". |
| `settings.offline` | Ngoại tuyến | Dùng khi không có mạng | "Ngoại tuyến" là từ kỹ thuật; thẻ gọi món đã nói "không có mạng". |
| `settings.offlineNotReady` | Bản lưu ngoại tuyến: chưa sẵn sàng | Chưa lưu xong dữ liệu về máy | "Bản lưu ngoại tuyến: chưa sẵn sàng" dịch từng chữ. |
| `settings.offlineLine` | Đã lưu ngoại tuyến · {n} quán dùng được không cần mạng | Đã lưu về máy · {n} quán dùng được khi không có mạng | Thống nhất cách nói "không có mạng"; bỏ "ngoại tuyến". |
| `settings.dataDate` | Dữ liệu kiểm tra ngày {date} | Dữ liệu được kiểm tra ngày {date} | Thêm "được" cho đúng thể bị động. |
| `settings.tools` | Công cụ bản mẫu | Công cụ demo | Thống nhất một từ "demo" (trước có cả "bản mẫu" và "demo"). |
| `settings.simulator` | Giả lập tin nhắn người bán | Giả lập tin nhắn chủ quán | Trùng với tiêu đề màn hình giả lập. |
| `settings.admin` | Trang quản trị hiệp hội | Trang quản lý của Hội | Thống nhất "Hội" (trước lẫn "hội" và "hiệp hội"); "quản trị" nặng tính kỹ thuật. |
| `settings.reset.body` | Thao tác này xóa hồ sơ, quán đã lưu, đơn, báo cáo và yêu cầu, rồi bắt đầu lại. | Hồ sơ, quán đã lưu, đơn gọi món, báo sai và yêu cầu đặt tour sẽ bị xóa. Ứng dụng bắt đầu lại từ đầu. | "Thao tác này xóa…" cứng; gọi rõ từng loại dữ liệu ("báo cáo", "yêu cầu" quá chung). |
| `home.greet.snack` | Ăn xế nhé? | Ăn quà chiều nhé? | "Ăn xế" là tiếng miền Nam; Hà Nội nói "quà chiều". |
| `home.profile.empty` | Đặt chế độ ăn | Chọn chế độ ăn | "Đặt chế độ ăn" là dịch từng chữ của "Set". |
| `home.profile.no` | Không {item} | Kiêng {item} | "Không thịt lợn" cụt; "Kiêng thịt lợn" tự nhiên và khớp với "Tôi kiêng". |
| `home.right` | Hợp lúc này | Món hợp giờ này | "Hợp lúc này" thiếu chủ thể; "giờ này" khớp dòng trạng thái của đặc tả. |
| `home.empty` | Hiện không có món phù hợp | Hiện không có món nào phù hợp | Hai thông báo trống viết cùng một mẫu. |
| `home.noStalls` | Hiện chưa có quán nào phù hợp | Hiện không có quán nào phù hợp | Hai thông báo trống viết cùng một mẫu. |
| `home.tour` | Tour ăn vặt đi bộ | Tour ẩm thực đi bộ | "Ăn vặt" là đồ ăn vặt; tour đi qua quán phở, bún chả nên gọi "ẩm thực". |
| `explore.sort.fair` | Thứ tự công bằng | Xếp luân phiên | "Thứ tự công bằng" dịch từng chữ, không nói được là thứ tự các quán được xoay vòng. |
| `explore.locationOff` | Vị trí đang tắt — đang hiện thứ tự công bằng. | Chưa bật vị trí — đang xếp luân phiên. | Theo thuật ngữ trên; "Vị trí đang tắt — đang hiện" lặp "đang". |
| `explore.noDishes` | Không tìm thấy món. Thử từ khác hoặc xóa bộ lọc. | Không tìm thấy món nào. Hãy thử từ khác hoặc xóa bộ lọc. | Thêm "nào", "Hãy" cho thành câu tự nhiên. |
| `dish.price` | {price} · xác nhận {date} | {price} · xác nhận ngày {date} | Trước ngày tháng cần chữ "ngày". |
| `warn.notForYou` | Món có {list}, mà bạn kiêng. | Món này có {list}, là thứ bạn kiêng. | "…, mà bạn kiêng" là cấu trúc dịch từ "which you avoid". |
| `warn.notSoldToday` | Món chỉ bán vào mùng 1 và rằm, mà hôm nay không phải ngày đó. | Món này chỉ bán mùng 1 và rằm, hôm nay không bán. | Gọn hơn và khớp câu của đặc tả ("hôm nay không bán"). |
| `dish.newOrder.title` | Bắt đầu đơn mới tại {stall}? | Tạo đơn mới ở {stall}? | "Bắt đầu đơn mới tại" dịch từng chữ; "tại" trang trọng quá. |
| `dish.newOrder.confirm` | Bắt đầu đơn mới | Tạo đơn mới | Như trên. |
| `stall.goodToKnow` | Cần biết | Nên biết | "Cần biết" nghe như bắt buộc; "Good to know" là "nên biết". |
| `stall.photos.no` | Vui lòng không chụp ảnh chủ quán | Xin đừng chụp ảnh chủ quán | "Vui lòng không…" là giọng thông báo; "Xin đừng" khớp giọng thẻ gọi món. |
| `stall.photos.ask` | Vui lòng hỏi trước khi quay phim | Hãy hỏi trước khi quay video | "Quay phim" là làm phim; khách quay video bằng điện thoại. |
| `stall.confirmedOn` | Thông tin quán xác nhận {date} | Thông tin quán được xác nhận ngày {date} | Thêm "được … ngày" cho đúng câu. |
| `stall.where` | Tìm quán ở đâu | Quán ở đâu | "Tìm quán ở đâu" là dịch từng chữ. |
| `stall.maps` | Mở trong Bản đồ | Mở ứng dụng bản đồ | "Mở trong Bản đồ" dịch từng chữ; nói rõ là mở ứng dụng khác. |
| `stall.shareFailed` | Không thể chia sẻ — hãy sao chép địa chỉ từ trình duyệt. | Không chia sẻ được — hãy sao chép địa chỉ trên trình duyệt. | "Không thể…" cứng; "từ trình duyệt" là dịch từng chữ. |
| `report.what` | Điều gì sai? | Thông tin nào sai? | "Điều gì sai?" dịch từng chữ. |
| `report.text` | Cho chúng tôi biết bạn thấy gì (tối đa 280 ký tự) | Mô tả điều bạn thấy (tối đa 280 ký tự) | Bỏ "Cho chúng tôi biết…" dài và máy móc. |
| `report.thanks` | Cảm ơn bạn. Hội kiểm tra báo cáo trước khi thay đổi bất cứ điều gì. | Cảm ơn bạn. Hội sẽ kiểm tra trước khi sửa. | Khớp đúng câu trả lời chủ quán trong đặc tả; "thay đổi bất cứ điều gì" dịch từng chữ. |
| `saved.empty` | Chưa lưu quán nào. | Bạn chưa lưu quán nào. | Thêm chủ ngữ cho thành câu. |
| `nav.orderCount` | Đơn, {n} món | Đơn gọi món, {n} món | Theo nhãn "Gọi món" mới của thanh điều hướng. |
| `nav.orderCount.one` | Đơn, 1 món | Đơn gọi món, 1 món | Như trên. |
| `order.empty` | Đơn của bạn đang trống | Đơn chưa có món nào | "Đơn của bạn đang trống" dịch từng chữ. |
| `order.total` | Tổng ước tính | Tạm tính | Từ quen thuộc trong các ứng dụng Việt; "Tổng ước tính" là dịch từng chữ. |
| `order.cash` | Bạn trả tiền mặt cho người bán. | Bạn trả tiền mặt cho chủ quán. | Thống nhất "chủ quán". |
| `order.show` | Đưa cho người bán xem | Đưa chủ quán xem | Thống nhất "chủ quán"; ngắn hơn cho nút bấm. |
| `card.forYou` | Cho bạn · Tiếng Anh | Dành cho bạn · Tiếng Anh | "Cho bạn" cụt. |
| `card.yes` | Người bán nói: có, sẽ làm ngay | Chủ quán trả lời: có, còn món | "Sẽ làm ngay" không đúng nghĩa nút "Có" (còn món); cặp với "hết món". |
| `card.soldOut` | Người bán nói: hết món | Chủ quán trả lời: hết món | Thống nhất "chủ quán"; đây là câu trả lời nên dùng "trả lời". |
| `diet.no` | Người bán nói: không, món này không có | Chủ quán trả lời: không, món này không có | Thống nhất "Chủ quán trả lời". |
| `diet.yes` | Người bán nói: có, món này có | Chủ quán trả lời: có, món này có | Thống nhất "Chủ quán trả lời". |
| `diet.omitYes` | Người bán nói: có, bỏ được | Chủ quán trả lời: được, bỏ được | Nút bấm là "Được", nên câu giải thích cũng dùng "được". |
| `diet.omitNo` | Người bán nói: không, không bỏ được | Chủ quán trả lời: không bỏ được | Bỏ "không, không" lặp. |
| `diet.nothingToAsk` | Không có gì cần hỏi cho món này — thông tin đã được xác nhận. | Món này không có gì cần hỏi — thông tin đã được xác nhận. | "Không có gì cần hỏi cho món này" dịch từng chữ. |
| `diet.backToDish` | Về trang món | Quay lại món | "Về trang món" nói theo kiểu trang web. |
| `diet.needProfile` | Hãy đặt Hồ sơ an toàn trước | Hãy tạo hồ sơ ăn uống trước | Theo thuật ngữ; "đặt hồ sơ" dịch từng chữ của "set". |
| `diet.needProfileBody` | Chúng tôi cần biết bạn kiêng gì trước khi hỏi người bán. | Cần biết bạn kiêng gì thì mới hỏi chủ quán được. | Bỏ "chúng tôi"; thống nhất "chủ quán". |
| `diet.setProfile` | Đặt hồ sơ | Tạo hồ sơ | "Đặt hồ sơ" dịch từng chữ. |
| `notFound.body` | Trang này không tồn tại hoặc không còn được liệt kê. | Trang này không tồn tại hoặc không còn hiển thị. | "Không còn được liệt kê" dịch từng chữ của "listed". |
| `notFound.home` | Về Trang chủ | Về trang chủ | Không viết hoa giữa câu. |
| `tour.title` | Tour ăn vặt đi bộ | Tour ẩm thực đi bộ | Như "home.tour". |
| `tour.what` | Một hướng dẫn viên địa phương dẫn nhóm bạn đến bốn hoặc năm quầy của hội. Khoảng hai tiếng. | Hướng dẫn viên người địa phương đưa nhóm bạn đi bộ qua bốn, năm quán của Hội. Khoảng hai tiếng. | "Một hướng dẫn viên…" là mạo từ dịch từ tiếng Anh; "quầy" đổi thành "quán". |
| `tour.when` | Tour bắt đầu lúc 08:30 hoặc 09:30, sau giờ cao điểm buổi sáng, để khách quen giữ được chỗ ngồi. | Tour bắt đầu lúc 08:30 hoặc 09:30, sau giờ đông khách buổi sáng, để khách quen vẫn có chỗ ngồi. | "Giờ cao điểm" dùng cho giao thông; quán thì nói "đông khách". |
| `tour.contact` | Điện thoại hoặc e-mail | Điện thoại hoặc email | Viết "email". |
| `tour.diet` | Ghi chú ăn uống (không bắt buộc) | Ghi chú về ăn uống (không bắt buộc) | Thêm "về" cho rõ. |
| `tour.mine` | Yêu cầu của tôi | Yêu cầu đã gửi | Ứng dụng gọi người dùng là "bạn"; "của tôi" lệch ngôi với "Yêu cầu của bạn". |
| `tour.status.pending` | Đang chờ | Chờ xác nhận | "Đang chờ" không nói chờ gì. |
| `tour.next.pending` | Hội sẽ xác nhận qua điện thoại hoặc e-mail. | Hội sẽ xác nhận qua điện thoại hoặc email. | Viết "email". |
| `tour.next.confirmed` | Hẹn gặp bạn lúc {slot} ngày {date}. Gặp nhau ở cổng chợ. | Hẹn bạn lúc {slot} ngày {date}. Điểm hẹn: cổng chợ. | "Gặp nhau ở cổng chợ" lặp ý "hẹn gặp". |
| `tour.next.declined` | Hội không nhận được nhóm này. Hãy thử ngày khác. | Hội không thể đón nhóm vào ngày này. Hãy thử ngày khác. | "Không nhận được nhóm này" dễ hiểu nhầm là chưa nhận được tin. |
| `tour.request.title` | Yêu cầu tour | Yêu cầu đặt tour | Trùng với tên dùng ở trang của Hội. |
| `guide.title` | Cách ăn ở quầy | Cách ăn ở quán vỉa hè | Trùng với thẻ ở Trang chủ (trước một nơi "quầy", một nơi "quán vỉa hè"). |
| `guide.atTheStall` | Tại quầy | Ở quán | Thống nhất "quán"; "tại" trang trọng. |
| `guide.eating` | Ăn | Khi ăn | "Ăn" đứng một mình làm tiêu đề thì cụt. |
| `guide.ordering.1` | Chỉ vào món bạn muốn nếu khó nói. | Nếu khó nói, cứ chỉ vào món bạn muốn. | Đảo vế cho đúng trật tự tiếng Việt. |
| `guide.ordering.2` | Hỏi trước khi đổi món; nói lịch sự điều bạn kiêng. | Muốn bớt hay bỏ gì trong món, hãy hỏi trước; nói nhẹ nhàng điều bạn kiêng. | "Đổi món" nghĩa là đổi sang món khác, sai ý "thay đổi trong món". |
| `guide.eating.1` | Rau thơm và nước chấm trên bàn là để bạn dùng. | Rau thơm và nước chấm trên bàn là để bạn tự lấy. | "Là để bạn dùng" dịch từng chữ. |

### 2.2 `app/src/i18n/en.ts` (5)

| Khóa / vị trí | Trước | Sau | Lý do |
|---|---|---|---|
| `welcome.intro` | Tell us what you avoid. We flag dishes and write it on your order card in Vietnamese. | Tell us what you avoid. We label each dish, and your order card says it in Vietnamese. | "Flag dishes" là cách nói bóng; "write it" không rõ "it" là gì. |
| `welcome.legend.ask_first` | Might contain something you avoid. Ask the seller | May contain something you avoid. Ask the vendor | Thống nhất "vendor" (trước lẫn "seller") và "May contain" như nhãn lý do. |
| `home.craving` | What are you craving? | What would you like to eat? | "Craving" là từ khó với người không phải bản ngữ. |
| `settings.reset.body` | This clears your profile, saved stalls, order, reports and requests, and starts over. | This clears your profile, saved stalls, order, reports and tour requests, and starts over. | "Requests" đứng một mình không rõ là yêu cầu gì. |
| `guide.ordering.2` | Ask before you change a dish; say what you avoid, politely. | Ask before changing anything in a dish, and say politely what you avoid. | "Change a dish" mơ hồ (đổi món hay sửa món); bỏ dấu chấm phẩy. |

### 2.3 `app/src/data/stalls.ts` (2)

| Khóa / vị trí | Trước | Sau | Lý do |
|---|---|---|---|
| `s04 landmark (vi)` | Ngõ 12, nhà đầu tiên | Ngõ 12, nhà đầu ngõ | Cách chỉ đường quen thuộc ở Hà Nội. |
| `s11 landmark (vi)` | Trên gác, phía trên tiệm may | Trên gác, phía trên hiệu may | "Tiệm may" là tiếng miền Nam; Hà Nội nói "hiệu may". |

### 2.4 `app/src/data/dishes.ts` (38)

| Khóa / vị trí | Trước | Sau | Lý do |
|---|---|---|---|
| `pho-bo desc (vi)` | Nước dùng bò trong, hầm qua đêm, chan lên bánh phở và những lát thịt bò mỏng. | Nước dùng bò trong, ninh qua đêm, chan lên bánh phở và thịt bò thái mỏng. | Nước phở thì "ninh"; "những lát thịt bò mỏng" dịch từng chữ. |
| `pho-bo howToEat 2 (vi)` | Thêm chút chanh, vài lát ớt và rau thơm đi kèm. | Vắt chút chanh, thêm vài lát ớt và rau thơm ăn kèm. | Chanh thì "vắt"; "ăn kèm" thay "đi kèm". |
| `pho-bo howToEat 3 (vi)` | Gắp bánh phở bằng đũa và húp nước dùng bằng thìa. | Dùng đũa gắp bánh phở, dùng thìa húp nước. | Trật tự câu tự nhiên hơn. |
| `pho-ga desc (vi)` | Phở nhẹ vị hơn: nước dùng gà vàng ươm với bánh phở và thịt gà xé. | Vị thanh hơn phở bò: nước dùng gà vàng óng, bánh phở và thịt gà xé. | "Nhẹ vị" là dịch của "lighter"; tiếng Việt nói "thanh". |
| `pho-ga howToEat 1 (vi)` | Nếm nước dùng trước; vị nhẹ hơn phở bò. | Nếm nước dùng trước; vị thanh hơn phở bò. | Như trên. |
| `pho-ga howToEat 1 (en)` | Taste the broth first; it is gentler than the beef version. | Taste the broth first; it is lighter than the beef phở. | Khớp với mô tả ("A lighter phở"); "gentler … version" không rõ. |
| `banh-mi-thap-cam desc (vi)` | Ổ bánh mì giòn kẹp giò chả, pate, trứng ốp la, đồ chua và rau thơm. | Bánh mì giòn kẹp giò chả, pate, trứng ốp, dưa góp và rau thơm. | "Ổ bánh mì", "ốp la", "đồ chua" là tiếng miền Nam; Hà Nội nói "trứng ốp", "dưa góp". |
| `banh-mi-thap-cam ingredient (en)` | pork cold cuts | pork cold cuts and pork | Bản tiếng Anh thiếu "và thịt lợn" so với bản tiếng Việt ("giò chả và thịt lợn"); không đổi thành phần. |
| `banh-mi-thap-cam ingredient (vi)` | đồ chua, rau mùi | dưa góp, rau mùi | Cùng một thứ (rau củ muối chua), viết theo cách gọi miền Bắc. |
| `banh-mi-chay ingredient (vi)` | đồ chua | dưa góp | Như trên. |
| `ingredient "soy sauce" (vi), 4 món` | nước tương | xì dầu | Cùng một thứ; Hà Nội gọi là "xì dầu", "nước tương" là cách gọi miền Nam. |
| `banh-mi-thap-cam howToEat 2 (vi)` | Nói "ít cay" nếu muốn ít ớt hơn. | Nói "ít cay" nếu muốn bớt ớt. | Gọn, tự nhiên hơn. |
| `banh-mi-chay desc (vi)` | Bánh mì kẹp đậu phụ chiên, đồ chua và rau thơm, làm theo yêu cầu. | Bánh mì kẹp đậu phụ rán, dưa góp và rau thơm, làm theo yêu cầu. | "Chiên", "đồ chua" là tiếng miền Nam; miền Bắc nói "rán", "dưa góp". |
| `banh-mi-chay ingredient (vi)` | đậu phụ chiên | đậu phụ rán | Cùng một thứ, viết theo cách gọi miền Bắc. |
| `banh-mi-chay howToEat 1 (vi)` | Hỏi người bán trước; món này chỉ làm theo yêu cầu. | Hỏi chủ quán trước; món này chỉ làm theo yêu cầu. | Thống nhất "chủ quán". |
| `banh-mi-chay howToEat 1 (en)` | Ask the seller first; it is made only on request. | Ask the vendor first; it is made only on request. | Thống nhất "vendor". |
| `xoi-xeo desc (vi)` | Xôi nghệ phủ đậu xanh nghiền và hành phi giòn. | Xôi vàng màu nghệ, phủ đậu xanh nghiền và hành phi giòn. | "Xôi nghệ" nghe như tên một món khác; bản tiếng Anh nói "coloured with turmeric". |
| `xoi-xeo howToEat 1 (vi)` | Xôi gói trong lá; mở ra và ăn bằng thìa hoặc tay. | Xôi gói trong lá; mở ra rồi ăn bằng thìa hoặc bằng tay. | Sửa nhẹ cho trôi chảy. |
| `xoi-xeo howToEat 2 (vi)` | Ăn khi còn ấm, vào buổi sáng sớm. | Nên ăn lúc còn ấm, vào sáng sớm. | Sửa nhẹ cho trôi chảy. |
| `banh-cuon desc (vi)` | Lớp bánh gạo hấp mỏng cuộn thịt lợn băm, ăn kèm rau thơm và nước chấm. | Bánh bột gạo tráng mỏng, cuốn thịt lợn băm, ăn kèm rau thơm và nước chấm. | "Lớp bánh gạo hấp mỏng cuộn" là dịch máy; bánh cuốn thì "tráng" và "cuốn". |
| `banh-cuon ingredient (en)` | fish-sauce dip | fish-sauce dipping sauce | Một tên tiếng Anh cho cùng "nước mắm pha" ở hai món. |
| `banh-cuon howToEat 1 (vi)` | Chấm từng cuốn bánh vào nước chấm trước khi ăn. | Chấm từng miếng bánh vào nước chấm rồi ăn. | "Cuốn bánh" không ai nói; "trước khi ăn" dịch từng chữ. |
| `com-chay howToEat 1 (vi)` | Chỉ vào các món bạn muốn; người bán sẽ xới vào đĩa. | Chỉ vào các món bạn muốn; chủ quán sẽ lấy vào đĩa cho bạn. | "Xới" chỉ dùng cho cơm; thống nhất "chủ quán". |
| `com-chay howToEat 1 (en)` | Point at the dishes you want; the seller fills your plate. | Point at the dishes you want; the vendor fills your plate. | Thống nhất "vendor". |
| `com-chay howToEat 2 (vi)` | Ăn các món với cơm, mỗi lần một chút. | Ăn kèm với cơm, mỗi món một ít. | Câu cũ dịch từng chữ. |
| `bun-cha desc (en)` | Charcoal-grilled pork patties and slices in a sweet-sour broth, with rice vermicelli and herbs. | Charcoal-grilled pork patties and slices in a sweet-sour dipping sauce, with rice vermicelli and herbs. | Bún chả không có "broth" (nước dùng); đó là nước chấm, bản tiếng Việt cũng viết "nước chấm". |
| `bun-cha desc (vi)` | Chả và thịt lợn nướng than trong bát nước chấm chua ngọt, ăn với bún và rau sống. | Chả và thịt lợn nướng than hoa, thả trong bát nước chấm chua ngọt, ăn với bún và rau sống. | Thêm động từ "thả" cho thành câu; "than hoa" là cách nói ở Hà Nội. |
| `bun-cha ingredient (en)` | fish-sauce broth | fish-sauce dipping sauce | Như trên; cùng "nước mắm pha" với bánh cuốn. |
| `bun-cha howToEat 1 (en)` | Put some noodles and herbs into the bowl of grilled pork and broth. | Put some noodles and herbs into the bowl of grilled pork and sauce. | Như trên. |
| `bun-cha howToEat 1 (vi)` | Cho bún và rau vào bát chả nướng và nước chấm. | Gắp bún và rau sống vào bát chả có nước chấm. | "Bát chả nướng và nước chấm" dịch từng chữ. |
| `bun-cha howToEat 2 (vi)` | Thêm ớt và tỏi để bên cạnh tùy khẩu vị. | Thêm tỏi, ớt để sẵn trên bàn tùy khẩu vị. | "Để bên cạnh" không rõ. |
| `ca-phe-trung desc (vi)` | Cà phê đậm phủ lớp kem đặc ngọt từ lòng đỏ trứng đánh bông và sữa đặc. | Cà phê đậm, phủ lớp kem trứng sánh ngọt đánh từ lòng đỏ trứng và sữa đặc. | "Kem đặc ngọt từ…" lủng củng, lặp "đặc". |
| `ca-phe-trung howToEat 1 (vi)` | Nhấp từ từ bằng thìa nhỏ; vị béo và ngọt. | Dùng thìa nhỏ xúc ăn từ từ; vị béo và ngọt. | Không ai "nhấp bằng thìa". |
| `ca-phe-trung howToEat 1 (en)` | Sip it slowly with a small spoon; it is rich and sweet. | Take it slowly with a small spoon; it is rich and sweet. | "Sip … with a spoon" không hợp nghĩa. |
| `che-bon-mua desc (vi)` | Chè lạnh với thạch, đậu và nước cốt dừa trên đá bào. | Chè mát với thạch, đậu và nước cốt dừa, ăn với đá bào. | "Trên đá bào" dịch từng chữ của "over crushed ice". |
| `che-bon-mua howToEat 1 (vi)` | Trộn đều mọi thứ bằng thìa dài. | Dùng thìa dài trộn đều. | "Mọi thứ" dịch từng chữ. |
| `che-bon-mua howToEat 2 (vi)` | Ăn sớm; đá tan rất nhanh. | Ăn ngay kẻo đá tan. | "Ăn sớm" nghĩa là ăn vào lúc sớm, sai ý. |
| `che-dau-den howToEat 1 (vi)` | Ăn bằng thìa, cả đậu lẫn nước chè ngọt. | Dùng thìa ăn cả đậu lẫn nước. | "Nước chè ngọt" thừa chữ. |

### 2.5 `app/src/data/guide.ts` (5)

| Khóa / vị trí | Trước | Sau | Lý do |
|---|---|---|---|
| `Ở quán, bước 1 (vi)` | Tìm một chiếc ghế trống và ngồi xuống; không phải xếp hàng, cũng không có người phục vụ. | Thấy ghế trống thì cứ ngồi; không cần xếp hàng, cũng không có người phục vụ. | "Tìm một chiếc ghế trống và ngồi xuống" dịch từng chữ. |
| `Ở quán, bước 2 (vi)` | Nói tên món, hoặc đưa thẻ gọi món của bạn. | Nói tên món, hoặc đưa thẻ gọi món cho chủ quán xem. | Thiếu người nhận ("đưa cho ai"). |
| `Khách lịch sự 2 (vi)` | Hỏi trước khi quay phim ("Cho em quay được không ạ?"). | Hỏi trước khi quay video ("Cho em quay được không ạ?"). | "Quay phim" là làm phim. |
| `Khách lịch sự 3 (vi)` | Đừng nhờ quán đổi công thức. | Đừng yêu cầu quán đổi cách nấu. | "Công thức" là từ sách vở; "nhờ" nhẹ hơn nghĩa gốc. |
| `Khách lịch sự 4 (vi)` | Khăn ướt trên bàn có thể tính thêm một ít tiền. | Dùng khăn ướt trên bàn có thể mất thêm chút tiền. | Câu cũ thiếu chủ thể (ai tính tiền). |

### 2.6 Trang của Hội: `AdminStalls.tsx` (1)

| Khóa / vị trí | Trước | Sau | Lý do |
|---|---|---|---|
| `Tiêu đề cột 3` | Dữ liệu xác nhận | Xác nhận lần cuối | "Dữ liệu xác nhận" đọc thành "dữ liệu dùng để xác nhận"; cột cho biết lần xác nhận gần nhất cách đây bao lâu. |

### 2.7 Trang của Hội: `AdminCorrections.tsx` (1)

| Khóa / vị trí | Trước | Sau | Lý do |
|---|---|---|---|
| `Nhãn loại góp ý` | hours: 'Giờ mở' | hours: 'Giờ bán' | Trùng với nhãn khách thấy khi báo sai ("Giờ bán"). |

### 2.8 Màn hình giả lập (`screens/sim/VendorSim.tsx`) và các chuỗi còn lại

Không sửa. "Giả lập tin nhắn chủ quán", "Quán", "Mở hàng / Hết hàng / Nghỉ", "Tin nhắn", "Gửi", "Khách đang thấy:" đã đúng giọng người bán. Ở trang của Hội, "Góp ý sửa", "Đặt tour", "Duyệt", "Từ chối", "Xác nhận", "Khách quen", "Du khách", "Cần kiểm tra", "Không có mục nào đang chờ." cũng giữ nguyên. Tìm trong `app/src` không còn chuỗi hiển thị nào viết thẳng ngoài các nút do đặc tả cố định (Có / Hết món / Không / Được / Không được).

### 2.9 `README.md` (tiếng Anh)

| Vị trí | Sửa gì | Lý do |
|---|---|---|
| Đoạn mở đầu | "market association" thành "district food association" | Đúng tên khách hàng trong tài liệu yêu cầu. |
| Run it | Thêm câu "Run every command below from the `app/` folder", thêm dòng `npm run preview`, nhắc tắt `npm run preview` trước khi chạy `npm run e2e` | Cả hai cùng dùng cổng 4173; người mới dễ vướng. |
| Open it on a phone | Nói rõ chế độ offline cần bản build (`npm run build` rồi `npm run preview`), không chạy với `npm run dev` | Bản cũ không nói, làm theo sẽ không thấy offline hoạt động. |
| The demo clock | Chỉ đường tới Settings (biểu tượng bánh răng ở Home); "enter … `2026-11-23 08:00`" thành "pick … 23 Nov 2026, 08:00"; thêm câu đồng hồ đứng yên tại thời điểm đã chọn | Ô nhập là bộ chọn ngày giờ, không gõ được chuỗi đó; đồng hồ demo không chạy tiếp. |
| Demo script, câu dẫn | Thêm: kịch bản dùng giao diện tiếng Anh; giả lập và trang của Hội luôn bằng tiếng Việt | Tránh bối rối khi nhãn trong kịch bản không khớp. |
| Bước 2 | Chỉ cách tìm Bánh mì chay (gõ "banh mi"); sửa lý do của nhãn Ask first | "the vendor must confirm no meat" sai ngữ pháp và khó hiểu. |
| Bước 3, 5 | Chú nghĩa tiếng Anh cho các nhãn tiếng Việt (Hết hàng, Khách đang thấy, Đặt tour, Xác nhận, Góp ý sửa, Quán); nói rõ "Cần kiểm tra" hiện khi dữ liệu quá 30 ngày; trạng thái Confirmed xem ở Tour → My requests | Đồng đội không đọc tiếng Việt vẫn chạy được demo; "not been confirmed lately" mơ hồ. |
| Bước 6 | Đổi tên thành "S6: offline" cho cùng mẫu; thêm các bước chạy bản build và chờ dòng "Saved offline" | Như mục "Open it on a phone". |

### 2.10 Kỳ vọng trong test đã cập nhật theo chuỗi mới

| Tệp | Trước | Sau |
|---|---|---|
| `app/src/i18n/i18n.test.ts` | `['Bắt đầu đơn mới tại ', '?']` | `['Tạo đơn mới ở ', '?']` |
| `app/src/screens/admin/Service.test.tsx` | `'Dữ liệu xác nhận'` | `'Xác nhận lần cuối'` |
| `app/src/screens/visitor/Home.test.tsx` | `It's breakfast time. What are you craving?` | `It's breakfast time. What would you like to eat?` |
| `app/src/screens/visitor/Welcome.test.tsx` | `'Lớn hơn'`, `'Chế độ nắng'` | `'Rất lớn'`, `'Chế độ ngoài trời'` |

Không test nào bị xóa hay nới lỏng. Bộ e2e không cần sửa.

Thay đổi hành vi đi kèm (commit `a1ce937`): tin nhắn sửa mà sau từ khóa không còn chữ nào ("sua", "sua:", "Sửa: ") giờ được coi là `unknown`, không xếp vào hàng chờ, chủ quán nhận câu trả lời hướng dẫn. Test cũ ghim `'sua:'` là góp ý rỗng đã đổi sang kỳ vọng `{ kind: 'unknown' }` (đã thấy test đỏ trước khi sửa mã), thêm trường hợp `'Sửa: '`. Mục 4 của tài liệu 04 có thêm mệnh đề tương ứng.

## 3. Chuỗi do đặc tả cố định mà tôi muốn đổi (chưa đổi)

| # | Ở đâu | Hiện tại | Đề xuất | Lý do |
|---|---|---|---|---|
| 1 | 04 §7, câu miễn trừ (en) | "…always confirm with the seller." | "…always confirm with the vendor." | Mọi chỗ khác trong ứng dụng gọi là "vendor"; đây là chỗ duy nhất còn "seller". |
| 2 | 03 V6, `card.yes` (en) | "The vendor says: yes, coming up" | "The vendor says: yes, we have it" | "Coming up" là thành ngữ, người không phải bản ngữ khó hiểu; nút "Có" nghĩa là còn món. Bản tiếng Việt tôi đã viết theo nghĩa này ("có, còn món"). |
| 3 | 03 V1, `home.right` (en) | "Right for now" | "Good right now" | "Right for now" dễ đọc thành "tạm thời thì được". |
| 4 | 03 V1/V8, `home.tour`, `tour.title` (en) | "Food-walk tour" | "Walking food tour" | Tên gọi quen thuộc quốc tế; "food-walk" không phải từ thông dụng. |
| 5 | 04 §8, tùy chọn món bún chả | không hành / no onion | không hành / no spring onion | Cùng một chữ tiếng Việt mà ở phở dịch "no spring onion", ở bún chả dịch "no onion". |
| 6 | 04 §2, peanut (vi) | đậu phộng (lạc) | lạc (đậu phộng) | Ở Hà Nội "lạc" là từ chính. Mục vừng đã viết từ Bắc trước ("vừng (mè)"), mục lạc lại viết từ Nam trước. Ảnh hưởng tiêu đề cảnh báo trên thẻ: "CHÁU BỊ DỊ ỨNG LẠC (ĐẬU PHỘNG)". |
| 7 | 04 §2, tree_nut (vi) | các loại hạt | các loại hạt cây (hạt điều, óc chó, hạnh nhân) | Với chủ quán, "các loại hạt" quá rộng (hạt sen, hạt vừng, cả lạc). Đây là thông tin an toàn nên cần ví dụ cụ thể. |
| 8 | 04 §2, shellfish (vi) | tôm cua | tôm, cua, ốc, sò | "Tôm cua" bỏ sót nhuyễn thể (ốc, sò, hến), trong khi "shellfish" bao gồm cả nhóm này. |
| 9 | 04 §2, gluten (vi) | bột mì | Giữ, nhưng cần biết giới hạn | "Bột mì" dễ hiểu với chủ quán nhưng hẹp hơn gluten (xì dầu, mì căn). Nên ghi chú trong tài liệu. |
| 10 | 04 §6, câu hỏi "Can omit" (vi) | "…món {nameVi} làm không có {list} được không ạ?" | "…món {nameVi} không cho {list} được không ạ?" | "Làm không có" lủng củng; "không cho … được không ạ" là câu khách Việt vẫn nói, và khớp với "Xin đừng cho … vào món" trên thẻ. |
| 11 | 04 §5, nhãn | Không hợp | Không hợp với bạn | Cho song song với "Hợp với bạn". Nếu sợ nhãn dài thì giữ. |
| 12 | 04 §6, câu tiếng Anh soi lại | "…Thank you!" | "…Thank you." | Quy ước giọng văn nói không dùng dấu chấm than. |
| 13 | 04 §6 so với 03 V8 | "e-mail" | "email" | Hai tài liệu viết hai kiểu; "email" phổ biến hơn. |

## 4. Những chỗ tôi chưa chắc, cần chủ sản phẩm quyết định

1. **"Hồ sơ ăn uống" thay "Hồ sơ an toàn".** Đây là tên một khái niệm của sản phẩm nên tôi đã cân nhắc kỹ. "Hồ sơ an toàn" là dịch từng chữ và không gợi ra chuyện ăn kiêng hay dị ứng. "Hồ sơ ăn uống" nói đúng nội dung nhưng mất sắc thái "an toàn". Nếu nhóm muốn giữ ý an toàn, phương án khác là "Hồ sơ dị ứng và ăn kiêng" (dài hơn). Đổi lại rất dễ: 3 khóa (`welcome.title`, `settings.profile`, `diet.needProfile`).
2. **"Xếp luân phiên" thay "Thứ tự công bằng".** Tôi hiểu "Fair order" là thứ tự xoay vòng để quán nào cũng có lúc đứng đầu (tài liệu 03 viết "rotating order"). Nếu nhóm muốn nhấn chữ "công bằng" trước giảng viên thì có thể dùng "Xếp công bằng".
3. **Tab "Gọi món".** Trước là "Đặt món". Tôi chọn "Gọi món" vì ứng dụng không gửi đơn đi đâu, khách tự đưa thẻ cho chủ quán. Nhãn cho trình đọc màn hình là "Đơn gọi món, {n} món".
4. **"Hội" viết hoa** ở mọi chỗ, kể cả giữa câu, như một tên riêng rút gọn. Nếu nhóm muốn viết thường thì đổi đồng loạt.
5. **Nguyên liệu bánh mì thập cẩm không khớp hai ngôn ngữ.** Tiếng Việt ghi "giò chả và thịt lợn", tiếng Anh chỉ ghi "pork cold cuts". Tôi coi bản tiếng Việt là gốc và sửa tiếng Anh thành "pork cold cuts and pork". Nhờ nhóm xác nhận bản nào đúng với dữ liệu gốc.
6. **Tên nguyên liệu theo miền Bắc:** "xì dầu" (thay "nước tương"), "dưa góp" (thay "đồ chua"), "đậu phụ rán" (thay "chiên"). Nguyên liệu không đổi, chỉ đổi cách gọi. Các tên này không xuất hiện trên thẻ đưa chủ quán. Nếu người dùng thử là người miền Nam thì "nước tương" dễ hiểu hơn; nhờ nhóm quyết định.
7. **"Dùng khăn ướt trên bàn có thể mất thêm chút tiền."** Đặc tả tiếng Anh nói "may cost a little extra"; tôi giữ ý "có thể". Dữ liệu quán ghi rõ "Khăn ướt 2k".
8. **Nhãn "Khách quen" ở trang Góp ý sửa.** Góp ý gửi từ màn hình giả lập tin nhắn của chủ quán lại hiện nguồn là "Khách quen". Đây là dữ liệu (`source: 'regular'`), không phải lỗi chữ, nên tôi không đụng. Nếu tin nhắn là của chủ quán thì nhãn nên là "Chủ quán".
9. **"0 ngày trước"** ở cột "Xác nhận lần cuối" khi quán vừa xác nhận hôm nay. Nên hiện "Hôm nay", nhưng đó là thay đổi logic nên tôi để lại.
10. **`aria-label="Hội"`** của thanh điều hướng trang quản lý (có test ghim). Trình đọc màn hình đọc "Hội, điều hướng", hiểu được nhưng "Mục quản lý của Hội" rõ hơn. Chưa đổi.
11. **"Đọc là: fuh baw"** hiện cả ở giao diện tiếng Việt. Phiên âm này dành cho người nói tiếng Anh; với người Việt nó vô nghĩa. Nên ẩn dòng này khi ngôn ngữ là tiếng Việt (thay đổi hành vi, chưa làm).
12. **"Đã từ chối"** cho yêu cầu đặt tour phía khách nghe hơi nặng. Phương án mềm hơn: "Chưa nhận được". Tôi giữ để khớp với trang của Hội.
13. **Chưa xem bố cục tiếng Việt ở 390 px** (xem phần tóm tắt). Chuỗi cần để ý nhất: dòng "Đã lưu về máy · 8 quán dùng được khi không có mạng" ở Trang chủ và nhãn "Chủ quán đã xác nhận · Hội đã kiểm tra · 12/11/2026".

## 5. Kết quả bốn lệnh (chạy trong `app/`, sau commit cuối)

| Lệnh | Kết quả |
|---|---|
| `npm test` | 21 tệp, 238 test, tất cả đạt |
| `npm run typecheck` | Đạt, không lỗi |
| `npm run build` | Đạt (bản build kèm service worker, 19 mục precache) |
| `npm run e2e` | 50 đạt, 1 bỏ qua (test chụp ảnh màn hình chỉ chạy khi đặt `SHOTS=1`) |

## Đã áp dụng sau khi duyệt

Chủ sản phẩm đã duyệt cả 13 đề xuất ở mục 3. Mã nguồn, tài liệu 02–04 và test đã được sửa cùng lúc.

| # | Trước | Sau | Ghi chú |
|---|---|---|---|
| 1 | …always confirm with the seller. | …always confirm with the vendor. | `welcome.disclaimer` (en), 04 §7 |
| 2 | The vendor says: yes, coming up | The vendor says: yes, we have it | `card.yes` (en), 03 V6 |
| 3 | Right for now | Good right now | `home.right` (en), 03 V1 |
| 4 | Food-walk tour | Walking food tour | `home.tour`, `tour.title` (en), 01, 02, 03, README |
| 5 | không hành / no onion (bún chả) | không hành / no spring onion | `dishes.ts`, 04 §8 |
| 6 | đậu phộng (lạc) | lạc (đậu phộng) | `substances.ts`, 04 §2. Tiêu đề thẻ: CHÁU BỊ DỊ ỨNG LẠC (ĐẬU PHỘNG) |
| 7 | các loại hạt | các loại hạt cây (hạt điều, óc chó, hạnh nhân) | `substances.ts`, 04 §2 |
| 8 | tôm cua | tôm, cua, ốc, sò | `substances.ts`, 04 §2 |
| 9 | bột mì | giữ "bột mì"; thêm ghi chú về giới hạn (hẹp hơn gluten) | 04 §2 |
| 10 | …món {nameVi} làm không có {list} được không ạ? | …món {nameVi} không cho {list} được không ạ? | Theo quyết định của chủ sản phẩm (đề xuất gốc của biên tập viên); các mục trong {list} nối bằng "và" |
| 11 | Không hợp | Không hợp với bạn | `fit.not_for_you` (vi), 04 §5 |
| 12 | …Thank you! | …Thank you. | `orderCard.ts`, 04 §6 |
| 13 | e-mail | email | en: `err.contact`, `tour.contact`, `tour.next.pending`; 04 §6 |

### Sửa thêm từ đợt rà soát

- `diet.omitYes` (vi): "Chủ quán trả lời: được, có thể bỏ"
- `warn.notForYou` (vi): "Món này có thứ bạn kiêng: {list}."
- `warn.title` (vi): "Vẫn thêm món này vào đơn?"
- `explore.locationOff`: "Không lấy được vị trí — đang xếp luân phiên." / "Could not get your location — showing the fair order."
- Cà phê trứng, mô tả (vi): "Cà phê đậm, phủ lớp kem sánh ngọt đánh từ lòng đỏ trứng và sữa đặc."
- Mẹo khách lịch sự số 4 (vi): "Khăn ướt trên bàn có thể bị tính thêm tiền."
- `diet.backToDish` (vi): "Xem lại món"
- `nav.label` (vi): "Điều hướng chính"
- Bánh mì thập cẩm (en): "pork cold cuts and pork" → "pork sausage and sliced pork" (bản tiếng Việt chỉ ghi "giò chả và thịt lợn", không nói thịt quay nên không dùng "roast pork").
