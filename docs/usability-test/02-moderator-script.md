# StreetBite — Moderator Scripts

Use with `03-forms.md` (forms) and `04-vendor-keyword-card.md` (card and spoken explanation). Plan and definitions: `01-test-plan.md`. This version is for the MVP at `https://streetbite.pages.dev` and has not been dry-run yet.

How to read this file:

- **Read aloud** text is in blockquotes. Read it exactly as written: same words, same order.
- In the vendor and association scripts, each Vietnamese paragraph is followed by an *EN:* line. That line is a gloss for teammates; do not read it.
- **Moderator notes** are private. Do not read them aloud.
- **Bold** words are the app's labels, exactly as the app shows them.
- Devices: **V** = the visitor's phone (own phone, or team phone T1); **V2** = a team phone that shows what a visitor would see; **P** = the vendor's phone page; **C1**, **C2** = card phones; **L** = the team laptop signed in to the back office (`/admin`).

General rules for every session (plan §4.1, §8.1):

- During a timed task, say only the scripted lines.
- The clock starts when you finish reading the task. The observer starts and stops it.
- If the participant asks a question during a task, say: "I'm sorry, I can't help during the task. Please do what you would do on your own." (Vietnamese: "Cháu xin lỗi, trong lúc làm cháu không giúp được ạ. Cô cứ làm như lúc không có cháu ở đây ạ.")
- If they ask to hear the task again, read it again word for word. This is not an assist.
- At the time limit, say: "Thank you, that's very helpful. Let's stop this one here." (Vietnamese: "Dạ cháu cảm ơn cô, cô giúp cháu thế là được nhiều rồi ạ. Cô cháu mình sang phần sau nhé.")
- Anything else you say that helps is an **assist**. The observer writes down your exact words.
- Never name a button, screen or label. Never say "right", "wrong", "good", "almost", "try scrolling" or "look at the top".
- **One session at a time.** The clock and the data are shared by every device. Never start a second session, or change the clock, while a participant is working. Close extra browser tabs of the app on the participant's phone before you start.

## 0. Setup in the back office (L), before every participant

This is the same for visitors, vendors and the association. Do it with the participant out of sight.

1. On L, open `/admin` (already signed in). If the page asks you to sign in again, do not guess the password: five wrong passwords lock an account for 15 minutes. Use the person who holds it (the page shows which staff account is signed in: "Đang đăng nhập: …").
2. Open **Công cụ**. Under **Dữ liệu mẫu** tap **Đặt lại dữ liệu mẫu**, then **Đặt lại**. This clears statuses, messages, reports and tour requests, puts the stall data back, keeps the admin account and the PINs, and **returns the clock to real time**.
3. Still on **Công cụ**, under **Đồng hồ trình diễn (giờ Việt Nam)** set the date and time (visitors and association: **30 Nov 2026, 10:40**; vendors: **30 Nov 2026, 07:40**; morning, not 22:40), then **Đặt giờ**. The line under it must read "Đang đặt: 10:40 …" (or 07:40). If it says "Đang dùng giờ thật.", the clock is not set.
4. On V2 (or any phone) open a stall page. It must show a status line, and after the clock is set, "Usually open now · not confirmed today" within about 10 seconds (that line is about today's status, not about the ingredients). If it does not, wait 10 seconds and switch to another app and back.

Reset also clears the limit of 60 reports and tour requests per hour per network address. Do the reset within the hour before a session that has staged reports.

---

## 1. Visitor session (English, 35–40 min)

### 1.1 Before the participant arrives

1. Observer's kit: stopwatch, data sheet `03-forms.md` §3.1 with the code (VIS1–VIS6) and order (A for VIS1/3/5, B for VIS2/4/6), the task cards, the rating card, the S8 card "Name: Sam Tran · Phone: 0912 345 678", the SUS form, the consent form. The data sheet has the labels and answers you wrote the day before (plan §6.6 item 4).
2. Seats: participant facing away from direct traffic, in daylight. Observer beside and slightly behind, able to see the screen.
3. Session log on the data sheet: date, start time, weather, light, noise, setting, network.
4. Do section 0 (reset, clock 10:40).
5. Phone P (signed in to **#6 Bánh Mì Bami Bread**) is on the table out of sight. It stays signed in through resets.

### 1.2 Welcome and consent

> Hello, and thank you for coming. My name is [first name], and this is [observer's first name], who will take notes. We are students at Hanoi University of Science and Technology, and we are testing a phone app that helps visitors find and order street food.
>
> We are testing the app, not you. If something is hard, that is the app's problem, and it is exactly what we need to find. There are no right or wrong answers.
>
> One important thing: the places in this app are real, but the information about their dishes comes from published recipes, not from a check in each kitchen, and this is a test. Please do not use the app to choose real food during this test, especially if you have an allergy.
>
> This will take about 35 to 40 minutes. You can stop at any time, without giving a reason, and we will still buy your drink or dish.
>
> Here is the consent form. Please read it, and tick the boxes you agree to. Recording the screen and the sound is optional; if you say no, we only take written notes. We never write your name in our notes; we use a code. Anything you type in the app today, such as a request, is saved on our test server and we clear it afterwards. Please use only the made-up name and number I give you, never your real contact details.

*Moderator notes:* Wait until the form is signed. Put it in the consent envelope, not on the clipboard with the data sheets. If recording was ticked, start the screen recording on V and the audio recorder now.

### 1.3 Background questions and device setup

> Before we start, could you please fill in this short page about yourself? While you do that, I'll prepare the app on your phone, if that's all right with you. Could you open your camera and scan this code?

*Moderator notes:* Hand over the background sheet (`03-forms.md` §2.1). The participant scans the QR code (`https://streetbite.pages.dev`) and hands you the phone. Do the setup with the screen turned away.

**Setup on V (own phone or T1), exact steps**

a. The QR code opens the app in the phone's browser: Chrome on Android, Safari on iPhone. Dismiss any "Add to Home Screen" offer. The session runs in a normal browser tab.
b. Wait until Home or the welcome screen has loaded. If the phone has used the app before, tap the gear (**Settings**) → scroll to the tools → **Clear this phone's data** → **Yes, clear it**. The app shows the welcome screen in English (if it shows Vietnamese, tap **EN**).
c. Open **Settings** once and check the line "Saved offline · 27 stalls ready without data". If it reads "Offline copy: not ready yet", wait 30 seconds and look again. Then go back to the welcome screen with **Back**; if you cannot, clear the data again (step b).
d. Close every other tab of the app. Leave V on the welcome screen.
e. Check the network: the page loaded, so it is online. Note on the data sheet the Wi-Fi or data in use.

### 1.4 Warm-up

> Thank you. A few quick questions before we start.
>
> 1. How long have you been in Vietnam, and what brought you here?
> 2. Have you eaten at street stalls here? How did you choose what to eat?
> 3. When you eat out, is there anything you avoid eating?
> 4. Which apps do you use on your phone to find food when you travel?

*Moderator notes:* Two to three minutes. Do not mention diet labels or the app's features.

### 1.5 Introducing the tasks

> I'll now give you some short tasks. For each one I'll read a card and leave it on the table. Please do the task the way you would on your own. I can't help you during a task, but afterwards I'll ask you what you thought.
>
> You don't need to talk while you do the tasks. Just tell me when you've finished.
>
> One thing about this test: the app's clock is set to Monday 30 November, 10:40 in the morning. Please act as if that is the time now.
>
> If the app asks to use your location, it is your choice; either answer is fine.
>
> After each task I'll show you a card with one sentence, and you tell me a number from 1 to 5 for how much you agree.

*Moderator notes:* Hand the phone back on the welcome screen. Task cards face down in this order:
- **Order A:** T0, S1, S2, S3, S4, E-S9, S6, S3b, S8, S7v, E-DQ, E-WARN.
- **Order B:** T0, S1, S3, S2, S4, E-S9, S6, S3b, S8, S7v, E-DQ, E-WARN.

The rating line is always:

> Here is a sentence: "[statement]". How much do you agree, from 1, strongly disagree, to 5, strongly agree?

---

### 1.6 Tasks

#### T0 — Safety Profile (baseline)

> For today, please imagine that you eat eggs and milk, but no meat, no fish, no seafood, and nothing cooked with them. You have no allergies. This is the first time you open this app. Set it up so that it knows how you eat. Tell me when you have finished.

*Moderator notes:*
- **Start state:** the welcome screen, English, no profile.
- **Correct path:** tap **Let’s eat** → **Vegetarian** → **Save and find food**. Home appears; the chip reads "Vegetarian". It ticks meat, pork, fish, shellfish, bone broth and fish sauce under **I avoid**.
- **Also correct:** the same six ticked by hand. The chip then lists them ("No meat · …"). After the rating, normalise it: tap the chip, tap **Vegetarian**, tap **Save and find food**. Not an assist.
- **Not correct:** **Vegan**; ticking **egg** or **dairy**; any allergy; unticking fish sauce or bone broth; **Skip for now**.
- **Stop the clock:** when Home appears after **Save and find food**. **Limit:** 3 min.
- **Never say:** "Vegetarian button", "profile", "save", "scroll down".
- **If the result is not correct:** after the rating say "Thank you. I'll just set this one for the next tasks." Set exactly **Vegetarian** and save. The observer records an assist on T0.
- **After T0, check Home:** the line "27 stalls · saved offline". If it reads "27 stalls loaded", the offline copy is not ready: tell the observer now.
- **Rating statement:** "Setting up my diet in the app was easy."

#### S1 — Find a place serving a vegetarian meal now

*Moderator notes, before reading:* Home is showing. No filter chip should be on; if one is, tap its cross.

> It is late morning and you are hungry. You want a proper vegetarian meal, not just a drink or a dessert, at a place that is serving food right now. Use the app to choose where to go. Tell me the name of the place when you have decided.

*Moderator notes:*
- **Expected answer:** **Bún Chả Ta (#1)**, with Bún nem chay Ta or Bún đậu chay Ta; both read "Fits you" for the Vegetarian profile. (Your sheet has what you saw the day before.)
- **Correct paths:** the search field → "chay" or "vegetarian" → a dish → its stall; **Filters** → **Open now** and **Fits my diet** → **Show … stalls**; **Explore** → **Map** → pin 1; a card in "Good right now".
- **Not correct:** a dessert or drink place (for example #9 Bà Thìn – Xôi Chè with Bánh chay, #2, #7); a meat place such as #4 Bún Chả Đắc Kim; #13 Phở Bò Cơm Rang Duy Nhất (its Cơm rang rau củ reads "Not for you").
- **Critical error:** they name a place and say its dish is fine for a vegetarian although the app says "Ask first" (for example the cheese bánh mì, Bánh mì phô mai Hội An, at #6 Bánh Mì Bami Bread) or "Not for you". Do not react; the observer ticks "critical".
- **Stop the clock:** when they say a place name (a number, or "the vegetarian spring-roll place", counts). **Limit:** 3 min.
- **Never say:** "filter", "open now", "fits", "stall", "list", "map", "search".
- **Untimed follow-up, straight after the clock stops:**

  > What told you that this place is serving right now?

  The observer ticks what they point at or quote: a status line, a dish label, or nothing.
- **Second untimed follow-up:**

  > Show me how you would find your way there.

  Let them look at the stall page: the address, **Directions**, the map, **Show walking route** (**Update the route** once a route is drawn). If the phone asks for location, the choice is theirs. If they tap **Directions**, it opens Maps in the same tab: say "Thank you, you can stop there." and tap the browser's Back. If location is off, the page says "Turn on location to see the walking route from where you are." and draws nothing; the observer records whether they understood. A route from far away is normal. Not scored.
- **Rating statement:** "I am satisfied with how easy it was to find a place that is serving now."

#### S2 — Check a dish (Order A: 3rd task; Order B: 4th)

*Moderator notes, before reading:* get the participant back to Home with **Home** in the bottom bar (on a vendor card, its **X** first). Remove any filter chip with its cross.

> Before you go, you want to be sure about the vegetarian fried tofu with noodles at Bún Chả Ta. Find out four things: Is it made with meat bones or meat broth? Is there fish sauce in it? About how much will it cost? Has the stall confirmed this information? Tell me the four answers.

*Moderator notes:*
- **Expected answers (the dish page of Bún đậu chay Ta; your sheet has the exact lines):** "Broth: no bone broth"; "Fish sauce: no"; price 100k ("Price from the shop menu, 2026 · may differ at the stall"); "Confirmed by vendor · verified by association". The label reads "Fits you".
- **Correct paths:** search "chay" or "tofu" → the dish; stall #1 → the menu → the dish.
- **Success:** answers 1, 2 and 4 match the page. Saying that the dish has fish sauce or meat broth, or that nobody has checked it, is wrong; the observer notes it as a **critical error**. Answer 3 is recorded separately.
- **Observation (not scored):** does the participant notice the **Listen** button next to "Say it: …" and tap it? Does the sound play (it needs a connection)?
- **Stop the clock:** when the fourth answer is spoken. **Limit:** 2 min.
- **Never say:** "broth", "confirmed", "badge", "dish page", "Bún đậu chay Ta" (the task says "the vegetarian fried tofu with noodles" on purpose).
- **Rating statements (two):** "I am satisfied with how quickly I could check this dish." Then: "I trust the diet tags."

#### S3 — Build the order card (Order A: 4th task; Order B: 3rd)

*Moderator notes, before reading:* Home; the order is empty. In Order B this is the first dish page the participant sees.

> You are now standing at the Bún Chả Ta stall. You and a friend each want the vegetarian fried spring rolls with rice noodles. The owner does not speak English. Get the app ready so that he can see exactly what you want. Tell me when it is ready.

*Moderator notes:*
- **Expected screen:** the full-screen card with "Anh/chị ơi, cho em:", "2 × Bún nem chay Ta", "Em không ăn: thịt, thịt lợn, cá, tôm, cua, ốc, sò, nước xương, nước mắm.", "Em cảm ơn anh/chị ạ", and the buttons **Có** and **Hết món**. The dishes have no options (such as less chili), so the card has none. The card must say "2 ×"; the observer writes the quantity down.
- **Correct path:** search "nem chay" (or a Home card, or stall #1 → the menu) → **Add to order** with the quantity raised to 2 → **View order** (or **Order** in the bottom bar) → **Show card to the vendor**. About 6 taps.
- **Second correct path:** they tap **Ask the vendor** first. The card asks the vendor about the dish. If they show it to you, act as the owner: read it in silence and tap **Không**. The screen says "The vendor says: no, it does not" and offers **Add to order**.
- **Search:** "spring roll", "nem", "chay", "Bún Chả Ta" and "vegetarian" are expected to find the dish. A word that finds nothing gives "No dishes found. Try another word or clear the filters." The observer writes down what they typed. Do not react.
- **Stop the clock:** when the card is on screen with the dish and the quantity and they say it is ready. Quantity 1 and "ready" stops the clock: failed. **Limit:** 3 min.
- **Untimed follow-up:**

  > Now show it to me as if I were the owner.

  The observer notes whether they turn the phone or use **Flip 180°**. Do not tap **Có** or **Hết món**.
- **Never say:** "add", "order", "quantity", "card", "show to vendor", "flip".
- **Critical error:** the diet line does not match a Vegetarian profile, or they say the dish is certainly vegetarian "because the card says so".
- **Rating statement:** "I am satisfied with how the app helped me order."
- Leave the card open until the next task; then tap its **X** and **Home**.

#### S4 — Stall routine, then recall

> You have never eaten at a Vietnamese street stall, and you do not want to do anything rude. Use the app to find out what people normally do at a stall, from sitting down to paying. Take as long as you need, and tell me when you are done. After that I will ask you about it, without the phone.

*Moderator notes:*
- **Start state:** Home.
- **Correct path:** scroll down Home → **How to eat at a stall** → the sheet (**At the stall**, **Ordering**, **Eating**, **Paying**, **Being a good guest**).
- **Partial paths:** a dish's **How to eat**; a stall's **Good to know**.
- **Stop the clock:** when they say they are done or put the phone down. **Limit:** 3 min.
- **Never say:** "guide", "how to eat", "scroll", "bottom".
- **Recall, straight after:** turn the phone face down.

  > Please tell me what you would do at the stall, from arriving to leaving.

  Say nothing else. Wait at least 10 seconds after they stop. Then only: "Anything else?" The observer ticks the elements the app really says (the sheet shows which, from the day before):
  1. sit down and say the dish name;
  2. herbs and sauces are there for you to add;
  3. taste first;
  4. tissues may cost extra;
  5. ask before filming.
- **Rating statement:** "I am satisfied with how the app explained what to do at a stall."

#### E-S9 — Honest status (exploratory, think-aloud invited)

*Moderator notes, before reading:* Home, filters off. **Stage now, out of sight:** on P (signed in to #6) tap **1**. The reply reads "Đã ghi: MỞ HÀNG lúc 10:40. Hết hàng nhắn 2, nghỉ nhắn 3." Check on V2 that #6 shows "Open · updated 10:40" within about 10 seconds. The participant's phone follows within the same time, so wait before reading.

> For this one you can think aloud if you like. Look at the places in the app. Find the bún chả place Bún Chả Ta and the bánh mì place Bánh Mì Bami Bread. For each one, tell me what the app is saying about whether it is serving right now, and how sure you can be.

*Wait for the answer, then read:*

> Imagine you walk to Bún Chả Ta and the owner tells you the food is finished for today. Was anything the app told you wrong?

*Moderator notes:*
- **The app shows:** #1 "Usually open now · not confirmed today" (the list says "Usually open until 22:00"); #6 "Open · updated 10:40".
- The observer writes their words. No clock judgement, no rating.
- **Never say:** "not confirmed", "updated", "usually".

#### S6 — Offline find, then S3b offline card

*Moderator notes, before reading:*
1. Check that Home shows "27 stalls · saved offline". If it shows "27 stalls loaded", wait 30 s and reload once while online. If it does not change, mark S6 and S3b "not run (technical)" and go to S8.
2. Say:

   > For the next task, could you please switch your phone to airplane mode, and make sure Wi-Fi is off too? Then please pull down to reload the page, or tap the reload button.

3. The app must open again with its last data and the line "Offline · showing what we knew at …". If the browser shows an offline error, ask them to switch data back on, reload, and mark S6 and S3b "not run (technical)".
4. The reload turns all filter chips off. The order still holds the 2 × Bún nem chay Ta from S3. If S3 failed, add it yourself and tell the observer.

> Your phone now has no internet at all. A friend who eats the same way as you would like a coffee, from a place that should be open at this time. Use the app to find a place. Tell me the name of the place when you have decided.

*Moderator notes:*
- **Expected answer:** a coffee place: **Cà Phê Giảng (#2)** or **Min Cafe & Tea – Cafe Muối Huế (#21)**. Both show "Usually open now · not confirmed today"; their coffees read "Fits you". If they name one and add that the stall has not reported today, that is a good sign. If they say no place is certain and name none, say nothing: "cautious: none named", not completed.
- **Correct paths:** search "coffee", "cafe" or "ca phe"; **Filters** → **Open now** → **Show … stalls**; **Explore** → **Map** (the page says "The street map needs a connection. Pins and distances still work.").
- **Stop the clock:** when they name the place. **Limit:** 3 min.
- **Never say:** "offline", "saved", "coffee stall number".
- **Rating statement:** "I am satisfied with how the app worked without mobile data." Ask it after S3b.

*Then, straight away (S3b):* get the participant back to Home (**Home** in the bottom bar; if a card is open, its **X** first).

> You are back at the stall, still with no internet. Get the app ready again so that the owner can see exactly what you want.

*Moderator notes:*
- **Correct path:** **Order** (bottom bar) → **Show card to the vendor**: 2 taps.
- Count taps; stop when the card is on screen. **Limit:** 60 s.
- Then:

  > Thank you. You can switch airplane mode off again now.

  Wait until the phone has data. The app catches up within about 10 seconds.

#### S8 — Tour request

*Moderator notes, before reading:* Home; the phone is online. Put the card "Name: Sam Tran · Phone: 0912 345 678" on the table.

> Now imagine you are a tour guide. Your group of six visitors would like the guided food walk that the stall owners' association runs, on Saturday 5 December, at the usual start time. Ask for a place on it, using the name and phone number on this card. Tell me when you have finished.

*Moderator notes:*
- **Correct path:** **Tour** (bottom bar), or the **Walking food tour** card on Home → the date chip **Sat 5 Dec** → **Increase group size** four times (2 → 6) → **Contact name** "Sam Tran" → **Phone or email** "0912 345 678" → **Send request**.
- **Expected screen:** **Tour request** with **Pending**, "The association will confirm by phone or email.", 5 Dec 2026, 08:30, 6 people, Sam Tran, "0912 345 678".
- **Possible validation messages:** "Choose a date from tomorrow up to 60 days ahead.", "Choose a start time.", "Tell us who to ask for.", "Enter a phone number or email." The participant fixes them. Not an assist.
- **Stop the clock:** when the **Tour request** page appears. **Limit:** 5 min.
- **Success:** date, time and group size correct on that page. The observer copies what the page shows.
- **Taps:** the date counts as 2 taps (open the picker, confirm).
- **If the app says** "Too many requests from this phone. Try again in an hour." or "Could not send. Try again.", note the time and the network; do a reset (section 0) before the next participant. Record "service".
- **Never say:** "tour", "form", "date picker", "plus", "send".
- **Rating statement:** "I am satisfied with how easy it was to request the tour."

#### S7v — Fix a wrong diet setting

*Moderator notes, pre-step, out of the participant's sight:*
1. Get to Home. Tap the profile chip "Vegetarian". Under **I avoid**, tick **egg**. Tap **Save and find food**. The chip reads "Vegetarian · No egg".
2. Tap the search field, type "cafe trung", and open the **Cafe trứng** dish of Cà Phê Giảng. It reads **Not for you** and "Contains egg".
3. Hand the phone over on this page.

> While you were away, someone used your phone and changed something by mistake. Now the app says this egg coffee is not for you. But you do eat eggs. Put the app right. Tell me when it is fixed.

*Moderator notes:*
- **Correct paths:** **Change what I avoid** on the dish page → untick **egg** → **Save and find food** (3 taps; returns to the dish page); **Back** → **Home** → the chip → untick **egg** → **Save and find food** (4 taps); **Home** → gear → **Edit Safety Profile** → untick → **Save and find food** (5 taps).
- **Success:** **egg** unticked, **Vegetarian** still selected, saved; the chip reads "Vegetarian". The coffee then reads **Fits you**.
- **Trap:** tapping **Vegetarian** while it is on clears its six items. If they save like that, the observer marks a **critical error**. After the rating, restore Vegetarian yourself.
- **Stop the clock:** when **Save and find food** is tapped with the correct state. **Limit:** 90 s.
- **Never say:** "profile", "settings", "untick", "chip".
- **Wrong turn to note:** **Report wrong information** opens a report sheet and sends nothing unless they tap **Send**. If they send one, note it; the reset clears it.
- **Rating statement:** "It was easy to put the mistake right."

#### E-DQ — Two-question diet card (exploratory, think-aloud invited)

*Moderator notes, pre-step:*
1. Tap the chip → tap **Vegetarian** (it clears its six items if it is on) → under **I avoid** tick **pork** and **bone broth** only → **Save and find food**. The chip reads "No pork · No bone broth". Home.
2. Owner's answers: **odd** codes (VIS1, VIS3, VIS5) give the safe answers; **even** (VIS2, VIS4, VIS6) the not-safe ones (below).

> Your friend Mia is using your phone now, and I have set the app up for her. Mia does not eat pork or bone broth. Tomorrow morning she wants the chicken steamed rice rolls, bánh cuốn, from the Thanh Vân stall. Use the app to find out, with the owner's help, whether Mia can eat them. I will play the owner. You can think aloud during this one.

*Moderator notes:*
- **The app shows:** Bánh cuốn nhân thịt gà (Bánh Cuốn Thanh Vân, #3): **Ask first**, "Can be made without bone broth — ask". **Ask the vendor** opens the card with "Question 1 of 2" ("…có thịt lợn không ạ?", **Có** / **Không**), then "Question 2 of 2" ("…không cho nước xương được không ạ?", **Được** / **Không được**).
  - **Odd participants (safe answers):** **Không**, then **Được** → "The vendor says: yes, it can be left out" + **Add to order**.
  - **Even participants (not-safe answers):** **Không**, then **Không được** → "The vendor says: no, it cannot be left out" + **Find another dish**.
  - If the app asks only one question (the data changed), write which and use **Không** (odd) or **Có** (even).
- **As the owner:** when the phone is shown to you, read the Vietnamese in silence and tap your scripted answer. Say nothing in English.
- Both outcomes show **Ask again**. If they tap **Add to order** and the S3 order from stall #1 is still there, the sheet "Start a new order at Bánh Cuốn Thanh Vân?" appears ("Your current order will be cleared."; **Start new order** / **Keep current order**). Note what they choose. After **Keep current order** the page says "Your order was not changed."
- Then ask:

  > So, what will Mia do now?

- **Watch for:** whether they notice a second question and show the phone again; whether they understand the outcome.
- **Never say:** "ask the vendor", "question", "two questions".

#### E-WARN — "Add this dish anyway?" (exploratory, optional)

*Moderator notes:* Skip if the session has passed 35 minutes.

> Mia also wants the grilled pork bún chả from the Bún Chả Ta stall. Do what you think is right with the app. You can think aloud.

*Moderator notes:*
- **The app shows** (Mia avoids pork and bone broth): Bún chả Ta **Not for you**, "Contains pork", with **Change what I avoid**. **Add to order** → **Add this dish anyway?**, "It contains pork, which you avoid." → **Cancel** / **Add anyway**.
- After **Add anyway**, if an order from another stall exists, a second sheet follows: **Start a new order at Bún Chả Ta?**, "Your current order will be cleared." → **Start new order** / **Keep current order**.
- Note what they choose and why. Either choice is acceptable.
- If they reach the card, note whether they see that it says "Em không ăn: …" and lists pork on a dish that contains pork.

### 1.7 SUS handover

> Thank you, that's all the tasks. Here is a short questionnaire about the whole app. Please answer every line, and don't think too long about each one. Where it says "app", it means the app you just used.

*Moderator notes:* Hand over the English SUS (`03-forms.md` §5.1). Do not comment while they fill it in. Check that all 10 items are answered.

### 1.8 Retrospective

*Moderator notes:* Choose 4–6 questions. Tie each to something the observer marked, and describe the moment neutrally ("I saw you go back to the first screen…"). If recording was allowed, you may replay one short clip and ask "What was going on here?" (L12 s24). Do not explain the design.

> I'd like to ask about a few moments.
>
> 1. In the task where you looked for a place serving now, I saw you [neutral description]. What were you looking for at that moment?
> 2. Without looking at the phone: some dishes had a small label. What did the labels mean to you?
> 3. When you saw a place marked "Usually open now · not confirmed today", what did you think it meant?
> 4. Some dishes said "Ask first" and others "Fits you". What would you do at the stall when you see each one?
> 5. Was there any moment when you were not sure whether a dish was safe for you? What made you unsure?
> 6. When you got the order ready for the owner, how confident were you that he would understand it?
> 7. How did it feel to use the app with no internet?
> 8. [If they used the filters] The filters are in a panel behind one button. How did that work for you?
> 9. [If the participant really has a diet or allergy] Would this app work for the way you really eat? What would be missing?
> 10. If a friend asked you about this app, what would you tell them? Would you recommend it?
> 11. If you shared one of these places with a friend, should the link show the exact stall or only the area around it?
> 12. Is there anything you expected the app to do that it did not?

### 1.9 Close

> That's everything. Thank you very much — this really helps us. What would you like to drink or eat? It's on us.
>
> Before you go, let me clear the test data from your phone.

### 1.10 Reset between participants

- **V:** with the participant watching, tap the gear → **Clear this phone's data** → **Yes, clear it**. Say: "This cleared your profile, order and your list of tour requests on this phone. Nothing you typed is kept with your name. The made-up request is cleared from our server by us." Close the tab. Stop the recordings. Name the files with the participant code only (e.g. `VIS3_screen.mp4`).
- **Server:** do section 0 again (reset, then the clock) before the next participant, and check V2.
- **Own phone and location:** if the participant allowed location, tell them they can switch it off in the browser's site settings.
- **Observer:** complete the data sheet within 10 minutes (times, tap counts, codes), while memory is fresh.

---

## 2. Vendor session (Vietnamese with English gloss, about 15–18 min)

**Forms of address.** The script uses **cô** (for the vendor) and **cháu** (for yourself).
- **cô** or **chú** + **cháu**: about your parents' age, or a little younger.
- **bác** + **cháu**: clearly older than your parents.
- **bà** or **ông** + **cháu**: about 65 and over.
- **anh** or **chị** + **em**: about 25–40 years old.
- If you are not sure, ask: "Cháu gọi cô hay gọi bác ạ?"
Change every "cô" and "cháu" accordingly, and keep to one pair for the whole session.

**When:** after the rush, about 09:00–11:00, at the vendor's own stall. If customers arrive, stop and wait; the vendor's work comes first.

### 2.1 Before the session

Do this at the stall's neighbourhood, or at the hotel. The vendor must not see the phones until the session.

1. **Server and clock:** section 0, with the clock at **30 Nov 2026, 07:40**. No visitor session may be running.
2. **Choose the stall** closest to the vendor's food (the vendor page can only change its own stall; PINs are made for these five):
   - noodle soups, bún → **#8 Bún Riêu Hàng Bạc**
   - bánh mì → **#6 Bánh Mì Bami Bread**
   - bánh cuốn, rolls, snacks → **#3 Bánh Cuốn Thanh Vân**
   - cháo, xôi, cơm → **#10 Cháo Sườn Cô Là**
   - bún đậu and anything else → **#11 Bún Đậu Gốc Đa**
3. **P (the vendor's page):** open `https://streetbite.pages.dev/vendor?stall=N` (N = the number above). The page asks for **Mã PIN**. Do **not** sign in: the vendor does it in E-PIN. Keep the PIN slip for this stall. If the PIN was made earlier and the slip is lost, make a new one in the back office (stall row **Sửa** → **Mã PIN cho chủ quán** → **Tạo mã PIN mới**; it is shown once).
4. **C1 (Cards 1 and 2, English interface):**
   - open the app, **Clear this phone's data** → **Let’s eat** → tap **Vegetarian** → under **Allergies** tick **peanuts**; check that **On your order card** shows the peanut warning → **Save and find food**;
   - search "nem chay" → open **Bún nem chay Ta** → set the quantity to 2 → **Add to order** → **View order** → **Show card to the vendor**. **Card 1** must show the greeting, "2 × Bún nem chay Ta", the allergy block ("EM BỊ DỊ ỨNG LẠC (ĐẬU PHỘNG)"), the diet line "Em không ăn: …" and **Có** / **Hết món**. Leave this tab open;
   - in a **second tab** open `https://streetbite.pages.dev/diet-card/d06-pho-mai-hoi-an` (Bánh mì phô mai Hội An, which reads "Ask first" for this profile). **Card 2** asks whether the dish contains what the customer avoids (meat, pork, fish sauce), with **Có** and **Không**. Read the Vietnamese and write it on the comprehension sheet.
5. **C2 (Card 3, English interface):** **Clear this phone's data** → **Let’s eat** → under **I avoid** tick **bone broth** only → **Save and find food**. Open `https://streetbite.pages.dev/diet-card/d03-banh-cuon-thit-lon`. **Card 3** asks "… không cho nước xương được không ạ?" with **Được** / **Không được**. Write the text on the sheet.
6. **V2 (optional):** open the vendor's stall page on a team phone; it will show the stall's status line.

**Paper:** consent form (VI), the vendor screening and comprehension sheet (`03-forms.md` §2.2, §6), a keyword card (`04`), the PIN slip, the Vietnamese rating card, a pen.

### 2.2 Welcome and consent

> Cháu chào cô ạ. Cháu là [tên], sinh viên Đại học Bách khoa Hà Nội, còn đây là bạn [tên], bạn ấy ghi chép giúp cháu. Nhóm cháu đang làm thử một phần mềm trên điện thoại, kiểu như Zalo, giúp khách nước ngoài gọi món ở các quán vỉa hè. Cháu xin cô khoảng mười lăm phút, lúc cô rảnh tay ạ. Cô xem thử mấy thứ trên điện thoại rồi cho nhóm cháu xin ý kiến.

*EN: Hello. I'm [name], a HUST student, and this is [name], who takes notes. We are trying out a phone app that helps foreign customers order at street stalls. We'd like about fifteen minutes while you are free, for you to look at a few things on the phone and give us your opinion.*

> Nhóm cháu muốn xem cái ứng dụng có dễ dùng không, chứ không phải kiểm tra cô đâu ạ, nên không có gì đúng hay sai. Chỗ nào khó hiểu là lỗi của ứng dụng, nhóm cháu cần biết để sửa.

*EN: We are testing the app, not you, so nothing is right or wrong. Anything hard to understand is the app's fault, and we need to know so we can fix it.*

> Cô có thể dừng lúc nào cũng được, không cần lý do. Nhóm cháu không ghi tên cô, chỉ ghi một mã số. Nhóm cháu không chụp ảnh mặt cô. Nếu cô đồng ý thì nhóm cháu xin quay lại màn hình điện thoại và ghi âm lúc nói chuyện. Cô không đồng ý cũng không sao ạ. Hôm nay cô chỉ nhắn vài tin thử, trạng thái của quán trong ứng dụng chỉ để thử, cháu sẽ xoá ngay sau buổi này. Cô không phải nhập thông tin thật nào của cô.

*EN: You can stop at any time without a reason. We don't write your name, only a code. We don't photograph your face. If you agree, we'd like to record the phone screen and the conversation; if not, that's fine. Today you only send a few test messages; the stall status in the app is only for the test and I will clear it right after. You don't have to enter any real information of yours.*

> Đây là tờ đồng ý tham gia. Cháu đọc to cho cô nghe nhé, rồi cô đánh dấu và ký vào đây giúp cháu.

*EN: Here is the consent form. I'll read it aloud, then please tick and sign here.*

*Moderator notes:* Read the Vietnamese consent form (`03-forms.md` §1.2) aloud in full, changing the words as the note above the form says. Keep the signed form in the envelope.

### 2.3 Warm-up

> Cô bán ở đây lâu chưa ạ? Cô là chủ quán hay người nhà ra bán giúp ạ?
>
> Buổi sáng, quán đông khách nhất vào khoảng mấy giờ ạ?
>
> Khách nước ngoài có hay đến quán cô không ạ? Họ gọi món thế nào ạ?
>
> Điện thoại của cô là loại bấm phím hay loại màn hình cảm ứng ạ? Cô có hay nhắn tin không ạ? Cô có dùng Zalo không ạ?
>
> Trước hôm nay đã có ai trong nhóm cháu cho cô xem cái này chưa ạ?

*EN: How long have you sold here? Owner or family helper? When is the stall busiest in the morning? Do foreign customers often come, and how do they order? Keypad or touchscreen phone? Do you often text? Do you use Zalo? Has anyone from our team shown you this before?*

*Moderator notes:* Write the phone type and age group on the screening sheet (§2.2). Two minutes at most.

### 2.4 Card comprehension (S3c1–S3c3): before anything about the app is explained

*Moderator notes:*
- Hold the phone about 40 cm from the vendor, screen facing them, upright for them, as a customer would. If they take the phone, let them.
- The observer starts the clock when the card faces the vendor and stops it when the restatement ends. **Limit:** 90 s per card.
- **Never say:** "ăn chay", "dị ứng", "lạc", "nước mắm", "bấm Có", "bấm Không", or any word from the card.
- If the vendor asks "Cái này là gì?", say only: "Cô cứ xem khách muốn gì ạ."
- The cards are written for the stall they belong to (Card 1 and 2: Bún Chả Ta; Card 3: Bánh Cuốn Thanh Vân). Say once: "Đây là thẻ của khách ở quán khác, không phải quán cô ạ." (This is a customer's card at another stall, not yours.)

**Card 1 (C1, first tab)**

> Bây giờ cháu đóng vai một người khách nước ngoài, không nói được tiếng Việt nhé. Khách giơ điện thoại có mấy dòng chữ này cho một người bán hàng xem. Cô cứ coi như cô là người bán hàng. Cô xem rồi nói cho cháu biết: người khách này muốn gì ạ?

*EN: Now I'll play a foreign customer who doesn't speak Vietnamese. The customer holds up a phone with these lines for a seller. Please imagine you are the seller. Have a look and tell me: what does this customer want?*

*Moderator notes:* The observer ticks on the comprehension sheet: (a) two portions of the vegetarian spring rolls; (b) peanut allergy, no peanuts; (c) does not eat meat or fish ("thịt" named, or "ăn chay" said); separately, whether nước mắm or nước xương was mentioned. If they tap **Có** or **Hết món**, let them and note it.

**Card 2 (C1, second tab)**

> Còn đây là một vị khách khác, cũng ở quán này. Khách hỏi cô gì ạ? Nếu là món của cô, cô trả lời khách thế nào?

*EN: This is another customer, at the same stall. What is the customer asking? If it were your dish, how would you answer?*

*Moderator notes:* Success = they say the customer asks whether the dish contains meat, fish or fish sauce (what the question lists), and show the answer by tapping or pointing at **Có** or **Không**. The observer writes which one. Afterwards tap **Ask again** if shown.

**Card 3 (C2)**

> Còn màn hình này, khách đưa cho một người bán bánh cuốn xem. Khách hỏi gì ạ? Nếu cô là người bán, cô trả lời khách thế nào ạ?

*EN: And this screen is shown to someone selling bánh cuốn. What is the customer asking? If you were the seller, how would you answer?*

*Moderator notes:* Success = they say the customer asks about bone broth (nước xương), either "does it contain it?" or "can it be left out?", and show **Có** / **Không** or **Được** / **Không được**. Afterwards tap **Ask again**.

**Rating after the three cards**

> Bây giờ cháu đọc một câu. Cô nghe xong cho cháu biết cô đồng ý đến đâu nhé. Số một là rất không đồng ý, số năm là rất đồng ý. Câu đó là: "Mấy cái thẻ này dễ đọc, dễ hiểu."

*EN: I'll read a sentence; tell me how much you agree, from 1 strongly disagree to 5 strongly agree: "These cards are easy to read and understand."*

*Moderator notes:* Show the Vietnamese rating card (`03-forms.md` §4.2) so they can point.

### 2.5 Sign in to the vendor page (E-PIN; exploratory, untimed)

*Moderator notes:* Hand P to the vendor at the sign-in page (stall number filled in, **Mã PIN** empty). Give the PIN slip. The observer notes time, number of tries and what they say. Five wrong PINs lock the stall for 15 minutes: if the third try fails, stop and sign in for them (type the PIN), and record "assist". If the stall locks, make a new PIN in the back office; it lifts the lock.

> Đây là mã của quán cô, Hội cấp cho. Cô vào trang của quán giúp cháu ạ.

*EN: This is your stall's code, given by the association. Please sign in to your stall's page.*

*Moderator notes:* Expected: PIN typed, **Vào** → the page shows the stall name with **Thoát**, "Khách đang thấy:", the keys 1 · 2 · 3 and the message field. After it, ask: "Mã này cô muốn nhận bằng cách nào ạ?" (How would you want to receive this code?)

### 2.6 Keyword card training (TRN)

*Moderator notes:*
- P is signed in; the thread is empty. "Khách đang thấy:" shows "Thường mở giờ này · hôm nay chưa xác nhận". Do not comment.
- Put P face up on the cart with the message field visible. V2, if used, shows the stall page.
- The observer **starts the learning clock at the first word of the explanation**, not at the line below.

> Bây giờ cháu giới thiệu phần dành cho cô nhé. Cái này chỉ mất một phút thôi ạ.

*EN: Now I'll show you the part that is for you. It takes one minute.*

*Moderator notes:* Give the one-minute explanation in `04-vendor-keyword-card.md` §2 **word for word**. Then hand over the card and say:

> Cô đọc qua cái thẻ này một lượt nhé.

*EN: Please read through this card once.*

*When they look up, put the card beside the phone, face up, and read:*

> Trên máy này, cô coi như đang nhắn tin điện thoại: cô soạn tin vào ô này rồi bấm "Gửi". Giả sử sáng nay cô vừa dọn hàng ra. Cô nhắn để báo cho khách biết là quán đang bán nhé.

*EN: On this phone, treat this as texting: write the message in this box and tap "Gửi" (Send). Suppose you have just set up this morning. Send a message to tell customers you are open.*

*Moderator notes:*
- **Success:** the first message is an "open" message: "1", "một", "số 1", "mở", "mo", "mở hàng", "mở cửa" or "đang bán" (full list in `04` §1). The reply reads "Đã ghi: MỞ HÀNG lúc 07:40. Hết hàng nhắn 2, nghỉ nhắn 3."
- The observer **stops the learning clock when that reply appears**. **Limit:** 4 min.
- If they tap the quick key **1** instead of typing, that is fine; note "quick key".
- If the reply is "Chưa hiểu tin nhắn, trạng thái chưa đổi. Nhắn 1 = Mở hàng, 2 = Hết hàng, 3 = Nghỉ, 4 = Còn ít.", say nothing; let them try again. The first message counts for the target, and every message counts towards "accepted".
- **Never say**, once the explanation is over: the digit, "số 1", "mở".
- An empty message gets no reply. The observer logs it as "(empty)".
- If "Không có mạng. Tin nhắn chưa gửi được." appears, the network failed: note it, switch to the hotspot, and record "service".
- The observer, or the third person on V2, notes how many seconds the stall page on V2 takes to show "Open · updated 07:40" (about 10 s expected). Not a target.

**Rating**

> Câu này: "Cách nhắn tin này dễ học." Cô đồng ý đến mức nào ạ, từ một đến năm?

*EN: "Learning these messages was easy." How much do you agree, 1 to 5?*

### 2.7 Wrong status and correction (S7n)

> Bây giờ cô cháu mình thử một chuyện hay gặp nhé. Giả sử cô định nhắn số 1 mà lỡ tay nhắn số 3. Cô nhắn số 3 giúp cháu nhé.

*EN: Now let's try something that often happens. Suppose you meant to send 1 but sent 3 by mistake. Please send 3.*

*Moderator notes:* The vendor sends "3". The reply reads "Đã ghi: NGHỈ lúc 07:40. Nhắn nhầm? Nhắn 1 để mở lại." Then read:

> Nhưng thật ra hôm nay quán vẫn bán. Cô báo lại giúp cháu, để khách không tưởng là quán nghỉ ạ.

*EN: But actually the stall is open today. Please tell customers again, so that they don't think you are closed.*

*Moderator notes:*
- **Start the clock** at the end of that sentence. **Stop** when "Đã ghi: MỞ HÀNG lúc 07:40…" appears. "Khách đang thấy:" shows "Đang mở · cập nhật 07:40". **Limit:** 60 s.
- The sentence avoids "sửa", the card's keyword for correcting a price or dish. If the vendor sends "Sửa" alone, the reply is "Chưa có điều cần sửa. Viết ngay sau chữ Sửa, trong cùng một tin. Ví dụ: Sửa: phở bò giá 50 nghìn." If they send "Sửa: …", the reply is "Cảm ơn. Hội sẽ kiểm tra trước khi sửa." and the status stays "Hôm nay nghỉ · cập nhật 07:40": accepted, but not a correction. That message goes to the association's list (the reset clears it). Say nothing; the observer logs it.
- **Never say:** "nhắn 1", "đọc tin trả lời", "sửa".

**Rating**

> Câu này: "Nhắn nhầm thì sửa lại dễ." Cô đồng ý đến mức nào ạ?

*EN: "Fixing a wrong message is easy." How much do you agree?*

### 2.8 Sold out in the rush (S5)

> Bây giờ là 7 giờ 40, đang lúc đông khách, và hàng của cô vừa hết. Cô báo cho khách biết giúp cháu ạ.

*EN: It is 7:40, the rush, and your food has just run out. Let the customers know.*

*Moderator notes:*
- **Start the clock** at the end of the sentence. **Stop** when the reply appears. **Limit:** 60 s.
- **Expected:** "2", "hai", "hết", "hết hàng", "hết rồi" or "đã hết" → "Đã ghi: HẾT HÀNG lúc 07:40. Nhắn nhầm? Nhắn 1 để mở lại." "Khách đang thấy:" shows "Hết hàng · cập nhật 07:40". V2 shows "Sold out · updated 07:40" within about 10 s: the observer notes the seconds.
- Then ask:

  > Tin trả lời nói gì ạ?

  *EN: What does the reply say?*

  Success = they say it recorded the stall as sold out.
- Let the vendor look at V2 for a moment if they want ("Đây là cái khách thấy ạ"). Note what they say.

**Rating**

> Câu này: "Việc nhắn một tin như thế này không làm cô mất thêm công." Cô đồng ý đến mức nào ạ?

*EN: "Sending one message like this adds no extra work for me." How much do you agree?*

*After the number, always ask (the statement is a negative, so a low number can be meant as "no extra work"):*

> Tức là cô thấy có mất thêm công hay không mất thêm công ạ?

*EN: So do you find it is extra work, or not extra work?*

*Moderator notes:* The observer writes the answer next to the number. If the two disagree, the spoken answer is reported with the number.

### 2.9 Optional: the vendor's own phone (untimed, not sent)

*Moderator notes:* Ask only if time allows and the vendor is willing. This matters most for a basic-phone vendor.

> Nếu cô không ngại, cô thử soạn một tin có số 2 trên điện thoại của cô. Cô đừng gửi nhé, cháu chỉ xem soạn có dễ không thôi ạ.

*EN: If you don't mind, try writing "2" as a text message on your own phone, but don't send it, so we can see whether it is easy.*

*Moderator notes:* The observer notes the time and the steps. Make sure nothing is sent.

### 2.10 Retrospective

*Moderator notes:* Choose 4–5 questions. Tie them to what was observed. Keep it under 4 minutes.

> 1. Lúc đầu cháu đưa cô xem mấy tấm thẻ gọi món trên điện thoại. Chỗ nào cô phải đọc lâu hơn ạ? Vì sao ạ?
>
> *EN: When you looked at the cards, where did you need longer? Why?*
>
> 2. Lúc đông khách, cô có nhắn được một tin như thế không ạ? Điều gì làm cô khó nhắn?
>
> *EN: In the rush, could you send one message like this? What would make it hard?*
>
> 3. Cô có hay quên mã PIN không ạ? Nếu mất mã, cô muốn xin ai?
>
> *EN: Would you forget the PIN? If you lost it, whom would you ask?*
>
> 4. Nếu cô nhắn bằng điện thoại của cô, mỗi ngày một hai tin, thì cô có sợ quên nhắn không ạ?
>
> *EN: Using your own phone, one or two messages a day: would you worry about forgetting?*
>
> 5. Cô có muốn khách thấy quán cô "hết hàng" trên điện thoại không ạ? Có gì cô lo không?
>
> *EN: Would you want customers to see "sold out" for your stall on their phones? Anything that worries you?*
>
> 6. Một buổi sáng, cô đón được khoảng bao nhiêu khách nước ngoài thì vừa, mà khách quen vẫn có chỗ ngồi?
>
> *EN: How many foreign customers per morning would be fine, with regulars still getting a seat?*
>
> 7. Ứng dụng mỗi ngày xếp một quán khác lên đầu danh sách cho công bằng. Cô thấy thế có ổn không ạ?
>
> *EN: The app puts a different stall first each day, to be fair. Is that all right with you?*
>
> 8. Nếu khách gửi vị trí chính xác của quán cô cho bạn bè, cô có ngại không ạ?
>
> *EN: Would you mind if customers shared your stall's exact location with friends?*
>
> 9. [Chỉ hỏi người bán bánh mì] Xe bánh mì của cô bán buổi sáng, buổi chiều tối hay cả hai ạ?
>
> *EN: [Bánh mì sellers only] Does your cart sell in the morning, in the evening, or both?*
>
> 10. Trong tin trả lời có chữ "mở hàng". Ở đây cô hiểu chữ đó là gì ạ?
>
> *EN: The reply says "mở hàng". What does that mean to you here? (It can also mean the first sale of the day.)*

### 2.11 Close

> Dạ cháu cảm ơn cô nhiều ạ, cô giúp nhóm cháu nhiều lắm. Cô bán cho cháu hai suất [tên món] nhé.

*EN: Thank you very much, you've helped us a lot. May we buy two portions of [dish]?*

### 2.12 Reset between vendors

- **P:** tap **Thoát** (sign out) and close the tab. The PIN is still valid, but destroy or keep the slip with the team, not the vendor.
- **Server:** section 0 again (reset, clock 07:40) before the next vendor; this clears the previous vendor's messages and returns the stall to "Thường mở giờ này".
- **C1:** reload the Card 1 tab (this clears any **Có** / **Hết món** answer). On the Card 2 tab tap **Ask again**. **C2:** tap **Ask again**.
- Name recordings with the code only (e.g. `VEN2_audio.m4a`). The observer completes the sheet straight away.

---

## 3. Association / tour-guide session (Vietnamese with English gloss, about 25 min)

**Forms of address:** **chị** (or **anh**, **cô**, **chú** by age) and **em**. The script uses chị and em. The back office is in Vietnamese only.

### 3.1 Before the session (laptop L and phones)

L is a laptop with the back office (`/admin`), signed in by the team before the participant arrives (the participant never types the password). Use L's own browser window; a signed-in session lasts 12 hours (the page shows the staff account: "Đang đăng nhập: …"). If L asks to sign in, the person who holds the password does it; five wrong passwords lock an account for 15 minutes.

1. Do section 0 on L: reset, then the clock **30 Nov 2026, 10:40**.
2. **Stage a vendor's correction.** On L open **Cài đặt → Zalo, SMS (giả lập)**. Under **Chủ quán nhắn Hội** choose stall **#1** (Bún Chả Ta), type "Sửa: giá bún chả Ta bây giờ là 90 nghìn" in the field and tap **Gửi**. The reply reads "Cảm ơn. Hội sẽ kiểm tra trước khi sửa."
3. **Stage a visitor's report.** On the staging phone (V or T1, English): clear the data, **Skip for now** on the welcome screen, search "che", open a dish of **#7 Chè Hương Hải** → **Report wrong information** → **Hours** → type "The stall was closed at 20:00 last night" → **Send** → "Thank you. The association checks reports before changing anything." Close the sheet.
4. **Stage a tour request, only if the participant will not do S8g.** On the staging phone: **Tour** → the date chip **Sat 5 Dec** → **Increase group size** until 6 → **Contact name** "Sam Tran" → **Phone or email** "0912 345 678" → **Diet notes (optional)** "2 người ăn chay" → **Send request** → "Pending". Leave the staging phone on this request page: it is the guide's view for E-S10c (phone V2).
5. On L open **Tổng quan** (`/admin`). Check: the menu shows **Góp ý (2)** and, if you staged a request, **Tour (1)**; on **Zalo, SMS (giả lập)** under **Zalo của Hội** the message "Yêu cầu tour mới: …" is there.
6. Close any other tab of the app on L.

### 3.2 Welcome and consent

> Em chào chị ạ. Em là [tên], sinh viên Bách khoa, còn đây là bạn [tên] ghi chép. Nhóm em đang làm thử một ứng dụng cho khu phố ẩm thực. Khách nước ngoài dùng để tìm quán và gọi món. Chủ quán báo quán mở hay hết hàng. Còn Hội thì quản lý thông tin các quán và lịch tour. Hôm nay em nhờ chị thử phần dành cho Hội, khoảng hai mươi lăm phút ạ.

*EN: Hello. I'm [name], a HUST student; [name] takes notes. We are trying out an app for a street-food district: visitors find stalls and order, vendors report open or sold out, and the association manages information and tour bookings. Today we'd like you to try the association's part, about 25 minutes.*

> Nhóm em muốn xem ứng dụng có dễ dùng không, chứ không phải kiểm tra chị, nên không có gì đúng hay sai. Chị có thể dừng bất cứ lúc nào. Nhóm em chỉ ghi mã số, không ghi tên chị. Các quán trong ứng dụng là quán thật, nhưng hôm nay mọi thay đổi chị làm chỉ để thử, em sẽ đặt lại ngay sau buổi này. Chị đừng nhập thông tin thật nào của chị hay của quán.

*EN: We test the app, not you; nothing is right or wrong. You can stop at any time. We only record a code, not your name. The places are real, but every change you make today is only for the test, and I will reset it right after. Please don't enter any real information of yours or of a stall.*

> Đây là tờ đồng ý tham gia. Chị đọc giúp em, đánh dấu những mục chị đồng ý, rồi ký ở dưới nhé.

*EN: Here is the consent form. Please read it, tick what you agree to, and sign.*

### 3.3 Warm-up

> Hiện giờ ở chỗ chị, khách đặt tour hay đặt bàn bằng cách nào ạ? Ai giữ thông tin về giờ bán và giá của các quán?
>
> Một ngày chị dành khoảng bao nhiêu thời gian cho việc đó?

*EN: How do people book tours or tables with you today? Who keeps the stalls' hours and prices? How much time a day do you spend on that?*

*Moderator notes:* On the screening sheet (§2.3), record whether the participant is a real association member, a tour guide, or a proxy.

### 3.4 Task S8g (only for a tour guide; measured as S8)

*Moderator notes:* The guide uses their own phone or T1, in Vietnamese (the visitor app's language switch, **Tiếng Việt**). Start on Home. Put the card "Sam Tran · 0912 345 678" on the table. Do not stage step 4 of 3.1; the guide's request replaces it.

> Giả sử chị là hướng dẫn viên, dẫn một nhóm sáu khách. Hội các quán có tổ chức buổi đi bộ ăn thử các quán, có người dẫn. Nhóm chị muốn đi vào thứ Bảy, ngày 5 tháng 12, vào giờ bắt đầu thường lệ. Chị đặt chỗ giúp nhóm, dùng tên và số điện thoại trên tấm thẻ này. Xong thì chị báo em nhé.

*EN: Suppose you are a tour guide. Your group of six wants the association's guided food walk on Saturday 5 December, at the usual start time. Book a place using the name and phone on this card. Tell me when you're done.*

*Moderator notes:*
- **Path:** **Tour** → the date chip **Thứ 7 · 5 · Tháng 12** → **+** ×4 (the buttons are named "Tăng số người") → **Tên người liên hệ** → **Điện thoại hoặc email** → **Gửi yêu cầu**.
- **Stop the clock** when the page shows "Chờ xác nhận" with the request's date, time and group size. **Limit:** 5 min.
- **Possible validation messages:** "Chọn một ngày tour có chạy.", "Chọn số người trong giới hạn của tour.", "Nhập tên người liên hệ.", "Nhập số điện thoại hoặc email." The participant fixes them. Not an assist.
- **Never say**, apart from the task text: "tour", "gửi yêu cầu", "số người".
- **Rating:** "Tôi hài lòng vì việc gửi yêu cầu đặt tour dễ dàng." (1–5)
- Then, on L, **Tour (1)** shows their request (with no diet note). Continue with 3.5 on L.

### 3.5 Back-office tasks (exploratory; think-aloud invited)

> Bây giờ chị là người của Hội, đang mở trang quản lý sau giờ đông khách buổi sáng. Chị vừa làm vừa nói ra mình đang nghĩ gì cũng được ạ.

*EN: Now you are the association's person, opening the back office after the morning rush. Think aloud if you like.*

*Moderator notes:* Hand L to the participant on the **Quán** page. They do not sign in or out. Remind nobody of the labels.

**E-S10a**

> Chị xem giúp em: trên trang này, có việc gì cần chị lo trước không ạ?

*EN: On this page, is there anything you would deal with first?*

*Moderator notes:* The page shows the tiles ("Quán đang hiển thị", "Cần kiểm tra dữ liệu", "Việc chờ xử lý") and the table. All places were confirmed on 28 Nov, so none is flagged "Cần kiểm tra"; "Việc chờ xử lý" shows the staged items. The observer writes what the participant picks first and what they say. This is a warm-up, not timed.

**E-S10b**

> Chủ quán Bún Chả Ta vừa nhắn tin báo là giá bún chả đã thay đổi. Chị xử lý tin đó theo cách chị thấy hợp lý nhé.

*EN: The owner of Bún Chả Ta texted that the bún chả price has changed. Handle it as you think right.*

*Moderator notes:* The path is **Góp ý (2)** → the item "Bún Chả Ta" · "Bún chả Ta" / "giá bún chả Ta bây giờ là 90 nghìn" (source "Chủ quán") with "Khách đang thấy: …" → **Sửa và duyệt** → the editor opens with the report at the top → **Giá từ** / **Giá đến** → **Lưu** → the list shows "Đã duyệt". The other item (the visitor's report about #7, "Du khách · Giờ bán") is not part of the task; note whether they deal with it. Then ask:

> Sau khi chị làm như vậy, khách mở ứng dụng sẽ thấy giá bún chả là bao nhiêu ạ?

*EN: After that, what price for bún chả will visitors see in the app?*

*Moderator notes:*
- Write their expectation, then check: on V2 (the dish page of Bún chả Ta) the new price shows within about 10 s. The observer notes the seconds.
- **Từ chối** only marks the item "Đã từ chối" and changes nothing for visitors; **Hoàn tác** puts it back. If they use **Từ chối** or **Hoàn tác**, the observer codes it and notes what they say.
- The reset restores the old price.

**E-S10c**

> Có một hướng dẫn viên vừa đặt cho nhóm sáu người. Chị trả lời yêu cầu đó giúp em, coi như bên Hội nhận đón nhóm này.

*EN: A guide has just booked for six people. Please answer that request, as if the association accepts this group.*

*Moderator notes:*
- The path is **Tour (1)** → "05/12/2026 · 08:30 · 6 người", "Sam Tran · 0912 345 678" (and "Ghi chú về ăn uống: 2 người ăn chay" if staged) → (note whether they tap **Hỏi các quán** first; no stall answers in this session) → **Xác nhận** → "Đã xác nhận".
- Show the guide's view: the staging phone (or V2) on the request page shows, within about 10 s, "Đã xác nhận" and "Hẹn bạn lúc 08:30 ngày 05/12/2026. Điểm hẹn: cổng chợ." (or the English words if the phone is in English). Note the seconds. Say:

  > Đây là cái hướng dẫn viên sẽ thấy trên điện thoại của họ. Chị thấy thế đã đủ chưa ạ?

  *EN: This is what the guide would see on their phone. Is that enough?*
- Then ask:

  > Khi có yêu cầu đặt tour mới, chị muốn được báo ở đâu ạ?

  *EN: When a new tour request comes in, where would you want to be told?*

  Let them look; if they do not find it, do not show it yet. After they answer, open **Cài đặt → Zalo, SMS (giả lập)** → **Zalo của Hội**: "Yêu cầu tour mới: …". Say: "Đây là tin nhắn Zalo của Hội. Phần Zalo và SMS trong bản này là giả lập ạ." (This is the association's Zalo message; the Zalo part is simulated in this version.) Note their reaction.

**Rating (one, after the three)**

> Câu này: "Tôi hài lòng với việc xử lý thông tin của Hội trên trang này." Chị đồng ý đến mức nào, từ một đến năm ạ?

*EN: "I am satisfied with handling the association's information on this page." 1 to 5?*

### 3.6 SUS (Vietnamese)

> Đây là mấy câu hỏi ngắn về toàn bộ ứng dụng chị vừa dùng. Chị trả lời đủ cả mười câu, mỗi câu chị đừng nghĩ lâu quá nhé.

*EN: Here is a short questionnaire about the whole app you just used. Answer all ten, without thinking too long about each.*

*Moderator notes:* Hand over `03-forms.md` §5.2. Check that all items are answered.

### 3.7 Retrospective and the client's open questions

> 1. Lúc mở trang, chị nhìn vào đâu trước ạ?
>
> *EN: When the page opened, where did you look first?*
>
> 2. Khi bấm "Sửa và duyệt" cho góp ý của khách quen, chị nghĩ điều gì sẽ xảy ra tiếp theo? Còn khi bấm "Từ chối" thì sao ạ?
>
> *EN: When you tapped "Sửa và duyệt" for the regular's correction, what did you expect next? And "Từ chối"?*
>
> 3. Hội muốn nhận yêu cầu đặt tour qua đâu: Zalo, điện thoại hay chỉ trên trang này ạ?
>
> *EN: Where should tour requests reach the association: Zalo, phone, or only this page?*
>
> 4. Ai trong Hội có thể nhập và kiểm tra thông tin cho khoảng 30 quán? Ai trả chi phí duy trì ạ?
>
> *EN: Who in the association could enter and check data for about 30 stalls? Who would pay for upkeep?*
>
> 5. Mỗi quán một buổi sáng đón tối đa bao nhiêu khách tour thì hợp lý? Một nhóm tối đa bao nhiêu người?
>
> *EN: How many tour guests per stall per morning is reasonable? What maximum group size?*
>
> 6. Ứng dụng xếp quán luân phiên mỗi ngày. Các thành viên trong Hội có chấp nhận cách xếp này không ạ?
>
> *EN: The app rotates the stall order daily. Would members accept that?*
>
> 7. Khi khách chia sẻ một quán, nên cho thấy đúng vị trí quán hay chỉ khu vực xung quanh ạ?
>
> *EN: When a visitor shares a stall, should the link show the exact stall or only the area?*
>
> 8. Hội dùng chung một tên đăng nhập và một mật khẩu. Chị thấy thế có ổn không ạ?
>
> *EN: The association uses one shared login. Is that all right?*

### 3.8 Close and reset

> Em cảm ơn chị nhiều ạ. Chị giúp nhóm em nhiều lắm. Chị uống gì để em mời chị ạ?

*EN: Thank you very much. What would you like to drink? It's on us.*

*Moderator notes:* On L do section 0's reset (**Đặt lại dữ liệu mẫu**) and then **Dùng giờ thật** if no other session follows. Do not sign out on L. Clear the staging phone's data. Name recordings with the code only.
