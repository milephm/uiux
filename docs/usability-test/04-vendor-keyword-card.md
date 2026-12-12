# StreetBite — Vendor Keyword Card and One-Minute Explanation

This is the training material for the committed training scenario. Vendors receive "a one-minute explanation and a keyword card". The targets are: "at least 95% of vendors send a correct status message after reading the card once"; "learning takes no more than 2 minutes"; "ease-of-learning rating of at least 4 / 5".

The keywords and reply texts are taken exactly from `docs/requirements/04-data-and-content-model.md` §4. The card prints the shortest forms; the app's message parser (`app/src/domain/status.ts`) also accepts the spoken forms listed in the table below. `{giờ}` stands for the time of the message (HH:mm). For the test, every reply shows "07:40" because the demo clock is set to 07:40.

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
| Vào trang của quán (mã PIN do Hội cấp, **không in ở đây**), rồi nhắn **một con số** (1, 2 hoặc 3) vào ô tin nhắn và bấm **Gửi**. Số quán của cô: ______ *(trong buổi thử: trang này nằm trên máy của nhóm)* | |
| **1** | **MỞ HÀNG** · đang bán |
| **2** | **HẾT HÀNG** · đã hết |
| **3** | **NGHỈ** · hôm nay không bán |
| Máy sẽ nhắn lại ngay, ví dụ: | "Đã ghi: HẾT HÀNG lúc 07:40. Nhắn nhầm? Nhắn 1 để mở lại." |

*EN gloss (not printed):*
- Title: "Tell customers: open or sold out".
- "Sign in to your stall's page (the PIN comes from the association and is not printed here), then write **one digit** (1, 2 or 3) in the message box and tap **Gửi**. Your stall number: ______ (in the test, this page is on the team's phone)". In a real roll-out the card would say to send the digit to the association's number or Zalo; the MVP stands in a PIN page for that.
- 1 = OPEN, selling now · 2 = SOLD OUT · 3 = CLOSED, not selling today.
- "You get a reply straight away, for example: 'Recorded: SOLD OUT at 07:40. Sent by mistake? Send 1 to reopen.'"

### Back

| | |
|---|---|
| **Nhắn nhầm?** | Nhắn lại số đúng. Máy chỉ lấy tin gửi sau cùng. |
| **Không kịp nhắn?** | Không sao. Khách sẽ thấy: "Thường mở giờ này · hôm nay chưa xác nhận". |
| **Nhắn chữ cũng được** | Chỉ cần một chữ: mở · hết · nghỉ *(có dấu hay không dấu đều được)* |
| **Máy báo "Chưa hiểu tin nhắn"?** | Nhắn lại **1**, **2** hoặc **3**. |
| **Giá, giờ, món ghi sai?** | Nhắn chữ **Sửa** rồi viết điều cần sửa, trong cùng một tin. Ví dụ: *Sửa: phở bò giá 50 nghìn* |
| | Máy nhắn lại: "Cảm ơn. Hội sẽ kiểm tra trước khi sửa." |

*EN gloss (not printed):*
- "Sent the wrong one? Send the right digit again. Only the last message is used."
- "No time to send? That's fine. Customers will see 'Usually open now · not confirmed today'."
- "Words also work. One word is enough: mở · hết · nghỉ (with or without accents)."
- "Phone says 'Message not understood'? Send 1, 2 or 3 again."
- "Price, hours or dish wrong? Send the word **Sửa** and then what to fix, in the same message. Example: 'Sửa: phở bò costs 50 thousand'. Reply: 'Thank you. The association will check before changing anything.'"

### Every reply the vendor can receive (for the moderator; not printed)

| Vendor sends | Reply (exact) |
|---|---|
| 1, một, mở, mo, mở hàng, mở cửa, mở lại, bán, đang bán, vẫn bán, open | Đã ghi: MỞ HÀNG lúc {giờ}. Hết hàng nhắn 2, nghỉ nhắn 3. |
| 2, hai, hết, het, hết hàng, hết món, đã hết, sold out | Đã ghi: HẾT HÀNG lúc {giờ}. Nhắn nhầm? Nhắn 1 để mở lại. |
| 3, ba, nghỉ, nghi, nghỉ bán, không bán, đóng, đóng cửa, closed | Đã ghi: NGHỈ lúc {giờ}. Nhắn nhầm? Nhắn 1 để mở lại. |
| 4, bốn, còn ít, sắp hết, gần hết, few left (added 12 Dec 2026; not on the printed card, so the pilot does not test it) | Đã ghi: CÒN ÍT lúc {giờ}. Khách lạ được báo phần còn lại để cho khách quen. Hết hẳn nhắn 2. |
| có, được, ok / không, không được (only while the association's question about a tour group is open) | The answer is recorded and the reply thanks the vendor; with no open question: "Hội chưa hỏi gì…" |
| Sửa: … / sua … (with text after the keyword; recorded as the vendor's, tied to the dish it names) | Cảm ơn. Hội sẽ kiểm tra trước khi sửa. |
| "Sửa" or "Sửa:" with nothing after it | Chưa có điều cần sửa. Viết ngay sau chữ Sửa, trong cùng một tin. Ví dụ: Sửa: phở bò giá 50 nghìn. |
| Anything else | Chưa hiểu tin nhắn, trạng thái chưa đổi. Nhắn 1 = Mở hàng, 2 = Hết hàng, 3 = Nghỉ, 4 = Còn ít. |
| An empty message | No reply; nothing is sent |

Messages are matched in any letter case, with or without diacritics, and with stray spaces or punctuation at either end (doc 04 §4). The words "nhắn", "số", "quán" and "hôm nay" in front, and "rồi", "hôm nay", "ạ", "nhé" at the end, are ignored: "nhắn số 1", "hết rồi" and "hôm nay nghỉ" are accepted. A longer sentence is not: "hôm nay hết hàng sớm vì đông khách" gets the "Chưa hiểu tin nhắn" reply.

## 2. The one-minute spoken explanation

Read it word for word at a normal speaking pace; it takes about 60–70 seconds. In the test, the observer starts the learning clock at the first word (plan §5.3, TRN). Do not add examples or answer questions until the vendor has sent the first message.

The script uses **cô** and **cháu**. Change them to fit the vendor's age and sex (see `02-moderator-script.md` §2).

> Cô ơi, khách nước ngoài xem điện thoại để biết quán mình đang bán hay đã hết, đỡ phải đi đến nơi rồi mới biết.

*EN: Foreign customers look at their phones to see whether your stall is selling or sold out, so they don't walk all the way here to find out.*

> Cô không phải cài gì cả, chỉ nhắn một tin có một con số thôi ạ.

*EN: You don't install anything; you just send one text with one digit.*

> Sáng ra dọn hàng xong, cô nhắn số một, nghĩa là đang bán. Lúc nào hết hàng, cô nhắn số hai. Hôm nào nghỉ, cô nhắn số ba.

*EN: In the morning, once you've set up, send 1: that means open. When the food runs out, send 2. On a day off, send 3.*

> Nhắn xong, máy nhắn lại ngay cho cô, ghi rõ là mở, hết hay nghỉ, lúc mấy giờ.

*EN: Right after you send it, you get a reply saying open, sold out or closed, and at what time.*

> Lỡ nhắn nhầm thì cô cứ nhắn lại số đúng, máy chỉ lấy tin sau cùng. Hôm nào bận quá không nhắn cũng không sao. Khách sẽ thấy quán "thường mở giờ này, hôm nay chưa xác nhận".

*EN: If you send the wrong one, just send the right digit; only the last message is used. If you're too busy to send anything, that's fine; customers will see "usually open now, not confirmed today".*

> Còn nếu giá hay món bị ghi sai, cô nhắn chữ "Sửa" rồi viết điều cần sửa. Hội các quán trong khu sẽ kiểm tra rồi mới sửa.

*EN: And if a price or dish is wrong, send the word "Sửa" and then what needs fixing. The stall owners' association checks it before changing anything.*

> Tất cả đều ghi trên cái thẻ này ạ.

*EN: It's all written on this card.*

*Moderator note:* Hand over the card front up at this point (`02-moderator-script.md` §2.6).

## 3. Consistency check (done when this card was written)

| Card or explanation says | Source | Matches the app? |
|---|---|---|
| 1 = MỞ HÀNG, 2 = HẾT HÀNG, 3 = NGHỈ | doc 04 §4; the vendor page's quick keys 1 · 2 · 3 are captioned "Mở hàng", "Hết hàng", "Nghỉ" | Yes |
| Words mở / hết / nghỉ, with or without accents | doc 04 §4 normalisation | Yes (other accepted words are not printed, to keep the card short) |
| Spoken "nhắn số một / số hai / số ba" | doc 04 §4 | Yes: "một", "số 1", "nhắn số một" and the like are accepted |
| Example reply "Đã ghi: HẾT HÀNG lúc 07:40. Nhắn nhầm? Nhắn 1 để mở lại." | doc 04 §4 | Yes |
| Only the last message is used | FR-32; `latestUpdate()` takes the newest | Yes |
| No message → "Thường mở giờ này · hôm nay chưa xác nhận" | doc 04 §3 (state usually_open, Vietnamese) | Yes, during the stall's usual hours; outside them customers see "Thường nghỉ giờ này" |
| "Sửa:" followed by text → "Cảm ơn. Hội sẽ kiểm tra trước khi sửa." | doc 04 §4 | Yes. "Sửa:" with nothing after it gets the reply "Chưa có điều cần sửa…" |
| "Chưa hiểu tin nhắn" → send 1, 2 or 3 | doc 04 §4 unknown reply | Yes |

The spec gives the "Sửa" correction to regular customers (FR-50). Any sender's "Sửa:" message is queued, so the card offers it to vendors too.
