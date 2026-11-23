# StreetBite — Vendor Keyword Card and One-Minute Explanation

This is the training material for the committed training scenario. Vendors receive "a one-minute explanation and a keyword card". The targets are: "at least 95% of vendors send a correct status message after reading the card once"; "learning takes no more than 2 minutes"; "ease-of-learning rating of at least 4 / 5".

The keywords and reply texts are taken exactly from `docs/requirements/04-data-and-content-model.md` §4. They match what the app's message parser (`app/src/domain/status.ts`) accepts and replies. `{giờ}` stands for the time of the message (HH:mm). For the test, every reply shows "07:40" because the demo clock is set to 07:40.

## 1. The card

**Print:** A6 (105 × 148 mm), two-sided, landscape. Laminate it if possible.
- Digits: at least 48 pt bold.
- Meanings: at least 24 pt bold, uppercase as shown.
- Everything else: at least 14 pt.
- Black on white; no colour carries meaning.
- No logo, no photo.

On the line "Nhắn đến", print the association's real number in the MVP. For the test, print the test line shown in brackets instead.

### Front

| | |
|---|---|
| **BÁO CHO KHÁCH: QUÁN MỞ HAY HẾT** | |
| Nhắn **một số** đến: ______________ *(bản thử: gõ vào ô tin nhắn trên máy của nhóm, rồi bấm **Gửi**)* | |
| **1** | **MỞ HÀNG** · đang bán |
| **2** | **HẾT HÀNG** · đã hết |
| **3** | **NGHỈ** · hôm nay không bán |
| Máy sẽ nhắn lại ngay, ví dụ: | "Đã ghi: HẾT HÀNG lúc 07:40. Nhắn nhầm? Nhắn 1 để mở lại." |

*EN gloss (not printed):*
- Title: "Tell customers: open or sold out".
- "Send **one digit** to: ______ (test version: type in the message box on the team's phone, then tap **Gửi**)".
- 1 = OPEN, selling now · 2 = SOLD OUT · 3 = CLOSED, not selling today.
- "You get a reply straight away, for example: 'Recorded: SOLD OUT at 07:40. Sent by mistake? Send 1 to reopen.'"

### Back

| | |
|---|---|
| **Nhắn nhầm?** | Nhắn lại số đúng. Tin gửi sau cùng được tính. |
| **Không kịp nhắn?** | Không sao. Khách sẽ thấy: "Thường mở giờ này · hôm nay chưa xác nhận". |
| **Nhắn chữ cũng được** | mở · hết · nghỉ *(có dấu hay không dấu đều được)* |
| **Máy báo "Chưa hiểu tin nhắn"?** | Nhắn lại **1**, **2** hoặc **3**. |
| **Giá, giờ, món ghi sai?** | Nhắn: **Sửa:** rồi viết điều cần sửa. Ví dụ: *Sửa: phở bò giá 50 nghìn* |
| | Máy nhắn lại: "Cảm ơn. Hội sẽ kiểm tra trước khi sửa." |

*EN gloss (not printed):*
- "Sent the wrong one? Send the right digit again. The last message counts."
- "No time to send? That's fine. Customers will see 'Usually open now · not confirmed today'."
- "Words also work: mở · hết · nghỉ (with or without accents)."
- "Phone says 'Message not understood'? Send 1, 2 or 3 again."
- "Price, hours or dish wrong? Send **Sửa:** followed by what to fix. Example: 'Sửa: phở bò costs 50 thousand'. Reply: 'Thank you. The association will check before changing anything.'"

### Every reply the vendor can receive (for the moderator; not printed)

| Vendor sends | Reply (exact) |
|---|---|
| 1, mở, mo, mở hàng, mở cửa, open | Đã ghi: MỞ HÀNG lúc {giờ}. Hết hàng nhắn 2, nghỉ nhắn 3. |
| 2, hết, het, hết hàng, sold out | Đã ghi: HẾT HÀNG lúc {giờ}. Nhắn nhầm? Nhắn 1 để mở lại. |
| 3, nghỉ, nghi, đóng, đóng cửa, closed | Đã ghi: NGHỈ lúc {giờ}. Nhắn nhầm? Nhắn 1 để mở lại. |
| Sửa: … / sua … (with text after the keyword) | Cảm ơn. Hội sẽ kiểm tra trước khi sửa. |
| Anything else, or "Sửa:" with nothing after it | Chưa hiểu tin nhắn. Nhắn 1 = Mở hàng, 2 = Hết hàng, 3 = Nghỉ. |

Messages are matched in any letter case, with or without diacritics, and with stray spaces or punctuation at either end (doc 04 §4).

## 2. The one-minute spoken explanation

Read it word for word at a normal speaking pace; it takes about 60–70 seconds. In the test, the observer starts the learning clock at the first word (plan §5.2, TRN). Do not add examples or answer questions until the vendor has sent the first message.

The script uses **cô** and **cháu**. Change them to fit the vendor's age and sex (see `02-moderator-script.md` §2).

> Cô ơi, phần này là dành cho cô. Khách nước ngoài xem điện thoại để biết quán mình đang bán hay đã hết, đỡ phải đi đến nơi rồi mới biết.

*EN: This part is for you. Foreign customers look at their phones to see whether your stall is selling or sold out, so they don't walk all the way here to find out.*

> Cô không phải cài gì cả, chỉ nhắn một tin có một con số thôi ạ.

*EN: You don't install anything; you just send one text with one digit.*

> Sáng ra dọn hàng xong, cô nhắn số một, nghĩa là đang bán. Lúc nào hết hàng, cô nhắn số hai. Hôm nào nghỉ, cô nhắn số ba.

*EN: In the morning, once you've set up, send 1: that means open. When the food runs out, send 2. On a day off, send 3.*

> Nhắn xong, máy nhắn lại ngay cho cô, ghi rõ là mở, hết hay nghỉ, lúc mấy giờ.

*EN: Right after you send it, you get a reply saying open, sold out or closed, and at what time.*

> Lỡ nhắn nhầm thì cô cứ nhắn lại số đúng, tin sau cùng được tính. Hôm nào bận quá không nhắn cũng không sao, khách sẽ thấy là quán "thường mở giờ này, hôm nay chưa xác nhận".

*EN: If you send the wrong one, just send the right digit; the last message counts. If you're too busy to send anything, that's fine; customers will see "usually open now, not confirmed today".*

> Còn nếu giá hay món bị ghi sai, cô nhắn chữ "Sửa", hai chấm, rồi viết điều cần sửa. Hội sẽ kiểm tra rồi mới sửa.

*EN: And if a price or dish is wrong, send the word "Sửa", a colon, then what needs fixing. The association checks it before changing anything.*

> Tất cả đều ghi trên cái thẻ này ạ.

*EN: It's all written on this card.*

*Moderator note:* Hand over the card front up at this point (`02-moderator-script.md` §2.5).

## 3. Consistency check (done when this card was written)

| Card or explanation says | Source | Matches the app? |
|---|---|---|
| 1 = MỞ HÀNG, 2 = HẾT HÀNG, 3 = NGHỈ | doc 04 §4; simulator captions "Mở hàng", "Hết hàng", "Nghỉ" | Yes |
| Words mở / hết / nghỉ, with or without accents | doc 04 §4 normalisation | Yes ("dong" and "dong cua" also mean closed; not printed, to keep the card short) |
| Example reply "Đã ghi: HẾT HÀNG lúc 07:40. Nhắn nhầm? Nhắn 1 để mở lại." | doc 04 §4 | Yes |
| The last message counts | FR-32; `latestUpdate()` takes the newest | Yes |
| No message → "Thường mở giờ này · hôm nay chưa xác nhận" | doc 04 §3 (state usually_open, Vietnamese) | Yes, during the stall's usual hours; outside them customers see "Thường nghỉ giờ này" |
| "Sửa:" followed by text → "Cảm ơn. Hội sẽ kiểm tra trước khi sửa." | doc 04 §4 | Yes. "Sửa:" with nothing after it gets the "Chưa hiểu tin nhắn…" reply |
| "Chưa hiểu tin nhắn" → send 1, 2 or 3 | doc 04 §4 unknown reply | Yes |

The spec gives the "Sửa" correction to regular customers (FR-50). Any sender's "Sửa:" message is queued, so the card offers it to vendors too.
