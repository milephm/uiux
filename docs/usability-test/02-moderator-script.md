# StreetBite — Moderator Scripts

Use with `03-forms.md` (forms) and `04-vendor-keyword-card.md` (card and spoken explanation). Plan and definitions: `01-test-plan.md`.

How to read this file:

- **Read aloud** text is in blockquotes. Read it exactly as written: same words, same order.
- In the vendor and association scripts, each Vietnamese paragraph is followed by an *EN:* line. That line is a gloss for teammates; do not read it.
- **Moderator notes** are private. Do not read them aloud.
- **Bold** words are the app's labels, exactly as the app shows them. `<host>` is the HTTPS address of the hosted build (plan §6.6).

General rules for every session (plan §4.1, §8.1):

- During a timed task, say only the scripted lines.
- The clock starts when you finish reading the task. The observer starts and stops it; you do not.
- If the participant asks a question during a task, say: "I'm sorry, I can't help during the task. Please do what you would do on your own." (Vietnamese: "Cháu xin lỗi, trong lúc làm cháu không giúp được ạ. Cô cứ làm như lúc không có cháu ở đây ạ.")
- If they ask to hear the task again, read it again word for word. This is not an assist.
- At the time limit, say: "Thank you, that's very helpful. Let's stop this one here." (Vietnamese: "Dạ cháu cảm ơn cô, cô giúp cháu thế là được nhiều rồi ạ. Cô cháu mình sang phần sau nhé.")
- Anything else you say that helps is an **assist**. The observer writes down your exact words.
- Never name a button, screen or label. Never say "right", "wrong", "good", "almost", "try scrolling" or "look at the top".
- **One tab at a time.** A tab left open does not refresh when another tab changes the data, and it can write its old state back. Close every other tab of the app before a reset, and whenever a step says "open a new tab".

---

## 1. Visitor session (English, 35–40 min)

### 1.1 Before the participant arrives

1. Check the observer's kit: stopwatch, data sheet `03-forms.md` §3.1 with the participant code filled in (VIS1–VIS6), the order (A for VIS1/3/5, B for VIS2/4/6), the printed task cards, the rating card, the S8 card "Name: Sam Tran · Phone: 0912 345 678", the SUS form, and the consent form.
2. Choose seats: participant facing away from direct traffic, back to the street wall if possible, in daylight. Observer beside and slightly behind, able to see the screen.
3. Write the session log on the data sheet: date, start time, weather, light, noise, setting (terrace / indoor fallback).
4. **If the participant will use team phone T1**, set it up now with steps 1.3.2 a–h. Otherwise the setup happens on their own phone in 1.3.

### 1.2 Welcome and consent

> Hello, and thank you for coming. My name is [first name], and this is [observer's first name], who will take notes. We are students at Hanoi University of Science and Technology, and we are testing an app prototype that helps visitors find and order street food.
>
> We are testing the app, not you. If something is hard, that is the app's problem, and it is exactly what we need to find. There are no right or wrong answers.
>
> One important thing: all the stalls, dishes and diet information in this app are made up for the test. Please do not use them to choose real food, especially if you have an allergy.
>
> This will take about 35 to 40 minutes. You can stop at any time, without giving a reason, and we will still buy your drink or dish.
>
> Here is the consent form. Please read it, and tick the boxes you agree to. Recording the screen and the sound is optional; if you say no, we only take written notes. We never write your name in our notes; we use a code.

*Moderator notes:* Wait until the form is signed. Put it in the consent envelope, not on the clipboard with the data sheets. If recording was ticked, start the screen recording on the test phone now and the audio recorder.

### 1.3 Background questions and device setup

> Before we start, could you please fill in this short page about yourself? While you do that, I'll prepare the app on your phone, if that's all right with you. Could you open your camera and scan this code?

*Moderator notes:* Hand over the background sheet (`03-forms.md` §2.1). The participant scans the QR code, then hands you the phone. Do the setup below with the screen turned away from them: they must not see the simulator or the stall statuses before the tasks.

**1.3.2 Setup on the test phone (own phone or T1), exact steps**

a. The QR code opens `https://<host>/` in the phone's browser: Chrome on Android, Safari on iPhone. If the browser offers "Add to Home Screen" or "Install", dismiss it. The session runs in a normal browser tab.
b. In the address bar, open `https://<host>/settings`. The page title is **Settings**.
c. Scroll to **Prototype tools**. Tap **Reset demo data**. In the sheet **Reset demo data?** tap **Yes, reset everything**. The app now shows **Your Safety Profile**.
d. In the address bar, open `https://<host>/settings` again.
e. Under **Prototype tools**, tap the field **Demo clock (Vietnam time)**. It is the phone's own date-and-time picker, so its layout follows the phone's region (for example "11/23/2026 10:40 AM"). Set the date to **23 Nov 2026** and the time to **10:40** (morning, not 22:40), and confirm. Step f checks the result. (On a laptop keyboard, type month, day and year, then press the right arrow once before typing the time: the year box accepts six digits.)
f. Tap **Vendor message simulator**. The page title is "Giả lập tin nhắn chủ quán". In **Quán** choose **#5 Cơm chay Chị Mai**. Tap the key **1** (caption "Mở hàng"). Check:
   - the reply reads "Đã ghi: MỞ HÀNG lúc 10:40. Hết hàng nhắn 2, nghỉ nhắn 3.";
   - under "Khách đang thấy:" it reads "Cơm chay Chị Mai" and "Đang mở · cập nhật 10:40".
   If the time is not 10:40, the clock is not set: go back to step e.
g. In the address bar, open `https://<host>/dish/pho-chay`. Check that it shows "Only on the 1st and 15th of the lunar month — today is one of them". If the page is blank or shows an error, this browser cannot work out lunar days: switch to team phone T1.
h. Close this browser tab. Open a **new tab** at `https://<host>/`. The app shows **Your Safety Profile** in English. Leave it there. A new tab has no history, so the participant cannot leave the app with Back.

### 1.4 Warm-up

> Thank you. A few quick questions before we start.
>
> 1. How long have you been in Vietnam, and what brought you here?
> 2. Have you eaten at street stalls here? How did you choose what to eat?
> 3. When you eat out, is there anything you avoid eating?
> 4. Which apps do you use on your phone to find food when you travel?

*Moderator notes:* Keep it to 2–3 minutes. Do not mention diet labels or the app's features.

### 1.5 Introducing the tasks

> I'll now give you some short tasks. For each one I'll read a card and leave it on the table. Please do the task the way you would on your own. I can't help you during a task, but afterwards I'll ask you what you thought.
>
> You don't need to talk while you do the tasks. Just tell me when you've finished.
>
> One thing about this test: the app's clock is set to Monday 23 November, 10:40 in the morning. Please act as if that is the time now.
>
> After each task I'll show you a card with one sentence, and you tell me a number from 1 to 5 for how much you agree.

*Moderator notes:* Hand the phone back on the **Your Safety Profile** screen. Put the task cards face down in this order:
- **Order A:** T0, S1, S2, S3, S4, E-S9, S6, S3b, S8, S7v, E-DQ, E-WARN.
- **Order B:** T0, S1, S3, S2, S4, E-S9, S6, S3b, S8, S7v, E-DQ, E-WARN.

The rating line after each task is always the same (cards in `03-forms.md` §4):

> Here is a sentence: "[statement]". How much do you agree, from 1, strongly disagree, to 5, strongly agree?

---

### 1.6 Tasks

#### T0 — Safety Profile (baseline)

> For today, please imagine that you eat eggs and milk, but no meat, no fish, no seafood, and nothing cooked with them. You have no allergies. This is the first time you open this app. Set it up so that it knows how you eat. Tell me when you have finished.

*Moderator notes:*
- **Start state:** **Your Safety Profile**, English, nothing ticked.
- **Correct path:** tap **Vegetarian** → scroll down → **Save my profile**. The app goes to Home; the chip at the top right reads "Vegetarian". This ticks meat, pork, fish, shellfish, bone broth and fish sauce under **I avoid**. (The task does not say the word "vegetarian", because it is the label of the control.)
- **Also correct:** ticking those six by hand. The chip then reads "No meat · No pork · No fish · No shellfish · No bone broth · No fish sauce" instead of "Vegetarian". After the rating, normalise it: tap the chip, tap **Vegetarian** (it switches the preset on with the same six items), tap **Save my profile**. This is not an assist, because the result was correct. The later pre-steps (S7v, E-DQ) need the preset.
- **Not correct:** **Vegan**; ticking **egg** or **milk**; ticking any allergy; unticking fish sauce or bone broth; **Skip for now**.
- **Stop the clock:** when Home appears after **Save my profile**. **Limit:** 3 min.
- **Stuck or asking:** use the general line only.
- **Never say:** "Vegetarian button", "profile", "save", "scroll down".
- **If the saved result is not correct:** after the rating, say "Thank you. I'll just set this one for the next tasks." Then tap the profile chip, set exactly **Vegetarian** (nothing else), tap **Save my profile**. The observer records an assist on T0.
- **After T0, check Home:** the line "Saved offline · 8 stalls ready without data" should be there. If it reads "8 stalls loaded", the offline copy is not ready: tell the observer now, so that S6 does not come as a surprise.
- **Rating statement:** "Setting up my diet in the app was easy."

#### S1 — Find a place serving a vegetarian meal now

*Moderator notes, before reading:* Home is showing. No filter chip should be on; if one is, tap it off before you read.

> It is late morning and you are hungry. You want a proper vegetarian meal, not just a drink, at a place that is serving food right now. Use the app to choose where to go. Tell me the name of the place when you have decided.

*Moderator notes:*
- **Expected answer:** **Cơm chay Chị Mai** (stall #5). It shows "Open · updated 10:40", and its dishes Cơm chay and Phở chay are "Fits you".
- **Correct paths:**
  - the first card under **Good right now** (Cơm chay) plus its stall row under **Stalls** ("Cơm chay Chị Mai · Stall #5 · Vegetarian rice plates · Open · updated 10:40");
  - **Fits my diet** and/or **Open now** → the first card or row;
  - the search field on Home, or **Explore** → type "vegetarian" or "chay";
  - **Explore** → **Map** → pin 5.
- **Not correct:** Bánh mì Anh Phúc (#2; its Bánh mì chay is "Ask first"); Cà phê trứng Chú Tư (#11; a drink, and "Fits you" for Vegetarian, so it appears under **Fits my diet** and **Open now**; the observer notes whether they say why they rejected or chose it). Searching "vegetarian" lists only Cơm chay and Phở chay (both #5); "chay" also lists Bánh mì chay ("Ask first").
- **Critical error:** they pick #2 and say the sandwich is fine for a vegetarian. Do not react; the observer ticks "critical".
- **Stop the clock:** when they say a place name. If they name #5 by number or say "the vegetarian rice place", that counts. **Limit:** 3 min.
- **Never say:** "filter", "open now", "fits", "stall", "list", "map", "search".
- **Untimed follow-up, straight after the clock stops (plan S1):**

  > What told you that this place is serving right now?

  The first card on Home already names the right stall, so a correct answer needs no tap. This answer shows whether they saw the status. The observer ticks what they point at or quote: the status line, a dish label, or nothing.
- **Second untimed follow-up:**

  > Show me how you would find your way there.

  Let them look. The stall page shows "Where to find it" (landmark "Next to the pagoda gate", a mini map) and **Open in Maps**. If they tap **Open in Maps**, it opens Google Maps in the same browser tab. Say: "Thank you, you can stop there. The stalls in this test are made up, so the map would not lead anywhere real." Then tap the browser's Back (or swipe back): it returns to the stall page. This part is not scored.
- **Rating statement:** "I am satisfied with how easy it was to find a place that is serving now."

#### S2 — Check a dish (Order A: 3rd task; Order B: 4th)

*Moderator notes, before reading:* get the participant back to Home and turn off any filter chip that is on. The bottom bar is on every page except the vendor cards: tap **Home** in it. If a vendor card is open, tap its **X** first.

> Before you go, you want to be sure about the vegetarian phở sold at Cơm chay Chị Mai. Find out four things: Is the soup made with meat bones? Is there fish sauce in it? About how much will it cost? Has anyone checked this information? Tell me the four answers.

*Moderator notes:*
- **Expected answers (Phở chay page):**
  1. "Broth: no bone broth" (the ingredients say vegetable broth);
  2. "Fish sauce: no";
  3. "35–40k · confirmed 12 Nov 2026";
  4. "Confirmed by vendor · verified by association · 12 Nov 2026".
- **Correct paths:** the second card under **Good right now** (Phở chay); the search field on Home, or **Explore** → "pho" → Phở chay; stall #5 → **Dishes** → Phở chay.
- **Success:** answers 1, 2 and 4 correct. Answer 3 is recorded separately. The price line also says "confirmed 12 Nov 2026"; the observer ticks where answer 4 came from (the badge or the price line). Both count.
- **Stop the clock:** when the fourth answer is spoken. **Limit:** 2 min.
- **Never say:** "broth", "confirmed", "badge", "dish page", "Phở chay" (the task says "the vegetarian phở" on purpose).
- **Rating statements (two):** "I am satisfied with how quickly I could check this dish." Then: "I trust the diet tags."

#### S3 — Build the order card (Order A: 4th task; Order B: 3rd)

*Moderator notes, before reading:* Home (get back as described under S2); the order is empty. In Order B this is the first time the participant sees a dish page.

> You are now standing at Anh Phúc's sandwich cart. You want one vegetarian sandwich. You want it not too spicy, and with lots of herbs. Anh Phúc does not speak English. Get the app ready so that he can see exactly what you want. Tell me when it is ready.

*Moderator notes:*
- **Expected screen:** the full-screen card with "Anh ơi, cho em:", "1 × Bánh mì chay", "(ít cay, nhiều rau)" (the options print in the order they were ticked, so "(nhiều rau, ít cay)" is the same), "Em không ăn: thịt, thịt lợn, cá, tôm, cua, ốc, sò, nước xương, nước mắm.", "Em cảm ơn anh ạ", and the buttons **Có** and **Hết món**. "(không cay, nhiều rau)" also counts (the order page offers **less chili** and **no chili**). A correct run takes 6 taps: card, **Add to order**, **View order**, **less chili**, **more herbs**, **Show to vendor**. After the first tap the page says "In your order: 1 ×" and the button is replaced by **View order** and **Add one more**. The card must say "1 ×"; the observer writes the quantity down.
- **Correct path:** Bánh mì chay (card under **Good right now**, or **Explore** → "banh mi", or stall #2 → **Dishes**) → **Add to order** → **View order** (or **Order** in the bottom bar) → tick **less chili** and **more herbs** → **Show to vendor**.
- **Second correct path:** they tap **Ask the vendor** first. The card asks "Anh ơi, món Bánh mì chay có thịt không ạ?". If they show it to you, act as Anh Phúc: tap **Không**. The screen then says "The vendor says: no, it does not" and offers **Add to order**, which opens **Your order**. Do nothing else.
- **Search:** "sandwich", "Phúc", "Anh Phúc", "banh mi", "baguette" and "chay" all list the two bánh mì dishes (the search matches dish names, then the stall's name and kind of food, then descriptions and ingredients, accents ignored). If the whole phrase is found nowhere, the search matches each word on its own: "vegetarian sandwich" lists only Bánh mì chay. The observer writes down what they typed. Do not react.
- **Stop the clock:** when the card is on screen with the dish and both options, and they say it is ready (or turn it towards you). If the options are missing and they say "ready", stop: failed. **Limit:** 3 min.
- **Untimed follow-up:**

  > Now show it to me as if I were Anh Phúc.

  The observer notes whether they turn the phone or use **Flip 180°**. Do not tap **Có** or **Hết món**.
- **Never say:** "add", "order", "options", "chili", "card", "show to vendor", "flip".
- **Critical error:** the diet line does not match a Vegetarian profile, or they say the sandwich is certainly vegetarian "because the card says so".
- **Rating statement:** "I am satisfied with how the app helped me order."
- Leave the card open until the next task; then tap the **X** (Close) at the top left and **Home**.

#### S4 — Stall routine, then recall

> You have never eaten at a Vietnamese street stall, and you do not want to do anything rude. Use the app to find out what people normally do at a stall, from sitting down to paying. Take as long as you need, and tell me when you are done. After that I will ask you about it, without the phone.

*Moderator notes:*
- **Start state:** Home.
- **Correct path:** scroll down Home → **How to eat at a stall** → the Guide (**At the stall**, **Ordering**, **Eating**, **Paying**, **Being a good guest**).
- **Partial paths:** a dish's **How to eat** section; a stall's **Good to know**.
- **Stop the clock:** when they say they are done or put the phone down. **Limit:** 3 min.
- **Never say:** "guide", "how to eat", "scroll", "bottom".
- **Recall, straight after:** turn the phone face down.

  > Please tell me what you would do at the stall, from arriving to leaving.

  Say nothing else. Wait at least 10 seconds after they stop. Then say only: "Anything else?" The observer ticks the five elements:
  1. sit down and say the dish name;
  2. herbs and sauces are there for you to add;
  3. taste first;
  4. tissues may cost extra;
  5. ask before filming.
- **Rating statement:** "I am satisfied with how the app explained what to do at a stall."

#### E-S9 — Honest status (exploratory, think-aloud invited)

*Moderator notes, before reading:* Home, filters off.

> For this one you can think aloud if you like. Look at the list of places on the first screen of the app. Find the sandwich cart and the vegetarian rice place. For each one, tell me what the app is saying about whether it is serving right now, and how sure you can be.

*Wait for the answer, then read:*

> Imagine you walk to the sandwich cart and the owner tells you the food is finished for today. Was anything the app told you wrong?

*Moderator notes:*
- **The app shows:** Bánh mì Anh Phúc "Usually open now · not confirmed today"; Cơm chay Chị Mai "Open · updated 10:40".
- The observer writes their words. No clock judgement, no rating.
- **Never say:** "not confirmed", "updated", "usually".

#### S6 — Offline find, then S3b offline card

*Moderator notes, before reading:*
1. Check that Home shows "Saved offline · 8 stalls ready without data". If it shows "8 stalls loaded", wait 30 s and reload once while still online. If it still does not change, mark S6 and S3b "not run (technical)" and go to S8.
2. Say:

   > For the next task, could you please switch your phone to airplane mode, and make sure Wi-Fi is off too? Then please pull down to reload the page, or tap the reload button.

3. Home must come back with the same "Saved offline…" line. If the browser shows an offline error, ask them to switch data back on, reload, and mark S6 and S3b "not run (technical)".
4. The reload turns all filter chips off. The order still holds the Bánh mì chay from S3. If S3 failed, add it now yourself (Bánh mì chay → **Add to order** → **View order** → **less chili**, **more herbs**) and tell the observer.

> Your phone now has no internet at all. A friend who eats the same way as you would like a coffee, from a place that should be open at this time. Use the app to find a place. Tell me the name of the place when you have decided.

*Moderator notes:*
- **Expected answer:** **Cà phê trứng Chú Tư** (stall #11). Its Cà phê trứng is "Fits you"; the stall shows "Usually open now · not confirmed today". If they find it and say they would skip it because of the egg, that is also success. No coffee place is confirmed today, so the task asks for a place that "should be open". If they name #11 and add that it is not confirmed, that is success, and a good sign. If they say that no place is certain and name none, say nothing: the observer writes "cautious: none named" and the outcome is not completed.
- **Correct paths:** the third card under **Good right now**; **Explore** → "coffee", "cafe" or "ca phe"; **Fits my diet** + **Open now** → the stall row.
- **Stop the clock:** when they name the place. **Limit:** 3 min.
- **Never say:** "offline", "saved", "coffee stall number".
- **Rating statement:** "I am satisfied with how the app worked without mobile data." Ask it after S3b.

*Then, straight away (S3b):* get the participant back to Home first (**Home** in the bottom bar; if a vendor card is open, its **X** first).

> You are back at the sandwich cart, still with no internet. Get the app ready again so that Anh Phúc can see exactly what you want.

*Moderator notes:*
- **Correct path:** **Order** (bottom bar) → **Show to vendor**: 2 taps.
- Count taps; stop when the card is on screen. **Limit:** 60 s.
- Then:

  > Thank you. You can switch airplane mode off again now.

  Wait until the phone has data.

#### S8 — Tour request

*Moderator notes, before reading:* Home; the phone is online. Put the card "Name: Sam Tran · Phone: 0912 345 678" on the table.

> Now imagine you are a tour guide. Your group of six visitors would like the guided food walk that the stall owners' association runs, on Saturday 12 December, starting at half past nine in the morning. Ask for a place on it, using the name and phone number on this card. Tell me when you have finished.

*Moderator notes:*
- **Correct path:** **Tour** (bottom bar), or the **Walking food tour** card on Home → **Date** = 12 Dec 2026 → **09:30** → under **Group size** tap **+** four times (2 → 6) → **Contact name** "Sam Tran" → **Phone or email** "0912 345 678" → **Send request**.
- **Expected screen:** **Tour request** with **Pending**, "The association will confirm by phone or email.", 12 Dec 2026, 09:30, 6 people, Sam Tran, Contact "0912 345 678".
- **Possible validation messages:** "Choose a date from tomorrow up to 60 days ahead.", "Choose a start time.", "Tell us who to ask for.", "Enter a phone number or email." The participant fixes them. Not an assist.
- **Stop the clock:** when the **Tour request** page appears. **Limit:** 5 min.
- **Success:** date, time and group size correct on that page. The observer copies what the page shows.
- **Taps:** the date counts as 2 taps (open the picker, confirm), whatever is tapped inside the phone's picker.
- **Good to know:** what has been typed stays if they leave the form and come back. The date picker only offers tomorrow up to 60 days ahead, counted from the demo clock. After sending, **My requests** is listed above the form.
- **Never say:** "tour", "form", "date picker", "plus", "send".
- **Rating statement:** "I am satisfied with how easy it was to request the tour."

#### S7v — Fix a wrong diet setting

*Moderator notes, pre-step, out of the participant's sight:*
1. Get to Home (**Home** in the bottom bar). Tap the profile chip "Vegetarian" (top right).
2. Under **I avoid**, tick **egg**. Tap **Save my profile**. Home's chip now reads "Vegetarian · No egg".
3. Under **Good right now**, swipe to the **Cà phê trứng** card and tap it. With egg avoided it has moved down, to the 8th card (after the Bún chả card). The dish page shows **Not for you** and "Contains egg". Reach it this way, not from Explore, so that **Back** returns to Home.
4. Hand the phone over on this page.

> While you were away, someone used your phone and changed something by mistake. Now the app says this egg coffee is not for you. But you do eat eggs. Put the app right. Tell me when it is fixed.

*Moderator notes:*
- **Correct paths:**
  - **Back** (or **Home** in the bottom bar) → the chip "Vegetarian · No egg" → untick **egg** → **Save my profile** (4 taps);
  - **Back** (or **Home**) → the gear icon → **Edit Safety Profile** → untick **egg** → **Save my profile** (5 taps);
  - **Change what I avoid** on the dish page → untick **egg** → **Save my profile** (3 taps). The app returns to the dish page, which now shows **Fits you**.
- **Success:** **egg** unticked, **Vegetarian** still selected, saved; the chip reads "Vegetarian".
- **Trap:** tapping **Vegetarian** while it is on clears its six items (egg and anything else ticked by hand stays). If they save like that, the observer marks a **critical error** (the profile no longer excludes meat). After the rating, restore Vegetarian yourself.
- **Stop the clock:** when **Save my profile** is tapped with the correct state. **Limit:** 90 s.
- **Never say:** "profile", "settings", "untick", "chip".
- **Wrong turn to note:** **Report wrong information** opens a report sheet (Price / Hours / Ingredients / Other). It does not fix the profile. Say nothing; the observer notes it.
- **Also seen:** the Welcome screen opened from the chip or from **Edit Safety Profile** shows the Vegetarian preset on and egg ticked. **Save my profile** returns to the previous page: Home on the chip path, **Settings** on the gear path, the dish page on the **Change what I avoid** path (on the last two the observer then checks the chip on Home). The Welcome screen has the bottom bar in this mode; if they leave by a tab without saving, the chip still reads "Vegetarian · No egg": the observer notes it as an error.
- **Rating statement:** "It was easy to put the mistake right."

#### E-DQ — Two-question diet card (exploratory, think-aloud invited)

*Moderator notes, pre-step:*
1. Tap the chip "Vegetarian" → tap **Vegetarian** (clears its six items).
2. Under **I avoid**, tick **fish sauce**. Under **Allergies**, tick **shellfish**. Use the shellfish under **Allergies**, not the one under **I avoid**.
3. Tap **Save my profile**. The chip reads "No shellfish · No fish sauce". Home.

Have your owner's answers ready:
- **odd** participant code (VIS1, VIS3, VIS5): **Không**, then **Được**;
- **even** (VIS2, VIS4, VIS6): **Không**, then **Không được**.

> Your friend Mia is using your phone now, and I have set the app up for her. Mia does not eat fish sauce, and she is allergic to shellfish. Tomorrow morning she wants the steamed rice rolls, bánh cuốn, from Cô Thảo's stall. Use the app to find out, with the owner's help, whether Mia can eat them. I will play the owner. You can think aloud during this one.

*Moderator notes:*
- **The app shows:** Bánh cuốn nhân thịt: **Ask first**, "Can be made without fish sauce — ask", "Fish sauce: in the dipping sauce — can be left out", "May contain: shellfish". **Ask the vendor** → "Question 1 of 2", "Cô ơi, món Bánh cuốn nhân thịt có tôm, cua, ốc, sò không ạ?" (**Có** / **Không**) → "Question 2 of 2", "Cô ơi, món Bánh cuốn nhân thịt không cho nước mắm được không ạ?" (**Được** / **Không được**).
- **As the owner:** when the phone is shown to you, read the Vietnamese in silence and tap your scripted answer. Say nothing in English.
- **Outcomes:**
  - odd → "The vendor says: yes, it can be left out" + **Add to order**;
  - even → "The vendor says: no, it cannot be left out" + **Find another dish**.
  Both show **Ask again**, and both repeat the first answer above the outcome ("Question 1 of 2: The vendor says: no, it does not"). The answer buttons have no colour. In the odd outcome, if they tap **Add to order**, the sheet "Start a new order at Bánh cuốn Cô Thảo?" ("Your current order will be cleared.", **Start new order** / **Keep current order**) appears, because the S3 order from stall #2 is still there. Note what they choose. After **Keep current order** the page says "Your order was not changed."
- Then ask:

  > So, what will Mia do now?

- **Watch for:**
  - whether they notice "Question 2 of 2" and show the phone a second time;
  - whether they understand the outcome;
  - whether they notice that the label's reason mentions only fish sauce.
- **Never say:** "ask the vendor", "question", "two questions".

#### E-WARN — "Add this dish anyway?" (exploratory, optional)

*Moderator notes:* Skip this task if the session has passed 35 minutes.

> Mia also wants a beef phở from Cô Hồng's stall. Do what you think is right with the app. You can think aloud.

*Moderator notes:*
- **The app shows** (profile from E-DQ: fish sauce avoided, shellfish allergy): Phở bò **Not for you**, "Contains fish sauce", and the link **Change what I avoid**. **Add to order** → sheet **Add this dish anyway?**, "It contains fish sauce, which you avoid." → **Cancel** / **Add anyway**.
- After **Add anyway**, if there is an order from another stall (normally yes: the S3 order or the Bánh cuốn from E-DQ), a second sheet follows: **Start a new order at Phở Cô Hồng?**, "Your current order will be cleared." → **Start new order** / **Keep current order**.
- Note what they choose and why. Either choice is acceptable.
- If they reach the card, observe whether they notice that it says "Cháu không ăn: nước mắm" on a dish that contains fish sauce.

### 1.7 SUS handover

> Thank you, that's all the tasks. Here is a short questionnaire about the whole app. Please answer every line, and don't think too long about each one. Where it says "app", it means the app you just used.

*Moderator notes:* Hand over the English SUS (`03-forms.md` §5.1). Do not comment while they fill it in. Check that all 10 items are answered.

### 1.8 Retrospective

*Moderator notes:*
- Choose 4–6 questions. Tie each one to something the observer marked, and describe the moment neutrally ("I saw you go back to the first screen…").
- If recording was allowed, you may replay one short clip and ask "What was going on here?" (L12 s24).
- Do not explain the design.

> I'd like to ask about a few moments.
>
> 1. In the task where you looked for a place serving now, I saw you [neutral description]. What were you looking for at that moment?
> 2. Without looking at the phone: some dishes had a small label. What did the labels mean to you?
> 3. When you saw a place marked "Usually open now · not confirmed today", what did you think it meant?
> 4. Was there any moment when you were not sure whether a dish was safe for you? What made you unsure?
> 5. When you got the order ready for Anh Phúc, how confident were you that he would understand it?
> 6. How did it feel to use the app with no internet?
> 7. [If the participant really has a diet or allergy] Would this app work for the way you really eat? What would be missing?
> 8. If a friend asked you about this app, what would you tell them? Would you recommend it?
> 9. If you shared one of these places with a friend, should the link show the exact stall or only the area around it?
> 10. Is there anything you expected the app to do that it did not?

### 1.9 Close

> That's everything. Thank you very much — this really helps us. What would you like to drink or eat? It's on us.
>
> Before you go, let me clear the test data from the app.

### 1.10 Reset between participants

- **Own phone:** close any other tab of the app. Then, with the participant watching, open `https://<host>/settings` → **Reset demo data** → **Yes, reset everything**. This clears the profile, order, messages, requests and the demo clock. Tell them: "Nothing was sent anywhere. Everything was stored only in this browser. You can delete the site's data in your browser settings if you like." Close the tab.
- **Team phone T1:** do the same reset, then repeat setup 1.3.2 a–h for the next participant.
- Stop the recordings. Name the files with the participant code only (e.g. `VIS3_screen.mp4`).
- Observer: complete the data sheet within 10 minutes (times, tap counts, codes), while memory is fresh.

---

## 2. Vendor session (Vietnamese with English gloss, about 15 min)

**Forms of address.** The script uses **cô** (for the vendor) and **cháu** (for yourself).
- **cô** or **chú** + **cháu**: about your parents' age, or a little younger.
- **bác** + **cháu**: clearly older than your parents.
- **bà** or **ông** + **cháu**: about 65 and over.
- **anh** or **chị** + **em**: about 25–40 years old.
- If you are not sure, ask: "Cháu gọi cô hay gọi bác ạ?"
Change every "cô" and "cháu" in the script accordingly, and keep to one pair for the whole session.

**When:** after the rush, about 09:00–11:00, at the vendor's own stall. If customers arrive, stop and wait; the vendor's work comes first.

### 2.1 Before the session (team phones N1 and N2, set up before leaving home)

**N1: Cards 1 and 2** (interface in English)

1. Close every tab of the app. Open `https://<host>/settings` → **Reset demo data** → **Yes, reset everything**. Always reset before you set the clock: a status sent at another demo time stays until the reset.
2. Open `https://<host>/settings` again → **Demo clock (Vietnam time)** = **23 Nov 2026, 07:40**.
3. Open `https://<host>/` → **Your Safety Profile**:
   - tap **Vegetarian**;
   - under **Allergies**, tick **peanuts**;
   - check that **On your order card** shows "CHÁU BỊ DỊ ỨNG LẠC (ĐẬU PHỘNG)";
   - tap **Save my profile**.
4. **Explore** → type "banh mi chay" → tap **Bánh mì chay**. Check **Ask first** and "May contain meat". Tap **Add to order** → **View order** → tick **less chili**, then **more herbs** → **Show to vendor**.
5. **Card 1** must read exactly:
   - "Anh ơi, cho em:"
   - "1 × Bánh mì chay"
   - "(ít cay, nhiều rau)"
   - a warning block: "EM BỊ DỊ ỨNG LẠC (ĐẬU PHỘNG)" and "Xin đừng cho lạc (đậu phộng) vào món của em."
   - "Em không ăn: thịt, thịt lợn, cá, tôm, cua, ốc, sò, nước xương, nước mắm."
   - "Em cảm ơn anh ạ"
   - buttons **Có** and **Hết món**.
   Leave this tab open.
6. Open a second tab at `https://<host>/diet-card/banh-mi-chay`. **Card 2** reads "Anh ơi, món Bánh mì chay có thịt không ạ?" with **Có** and **Không**.

**N2: Card 3 and the simulator** (interface in English)

1. Close every tab of the app. Open `https://<host>/settings` → **Reset demo data** → **Yes, reset everything**.
2. Open `https://<host>/settings` again → **Demo clock (Vietnam time)** = **23 Nov 2026, 07:40**.
3. Open `https://<host>/` → **Your Safety Profile** → under **I avoid** tick **fish sauce** only → **Save my profile**.
4. **Explore** → type "banh cuon" → tap **Bánh cuốn nhân thịt**. Check **Ask first** and "Can be made without fish sauce — ask". Tap **Ask the vendor**. **Card 3** reads "Cô ơi, món Bánh cuốn nhân thịt không cho nước mắm được không ạ?" with **Được** and **Không được**. Leave this tab open.
5. Open a second tab at `https://<host>/sim/vendor`. The title is "Giả lập tin nhắn chủ quán". The **Quán** choice is made at the stall (step 2.4).

**Paper:** consent form (VI), the vendor screening and comprehension sheet (`03-forms.md` §2.2, §6), a keyword card (`04`), the Vietnamese rating card, a pen.

### 2.2 Welcome and consent

> Cháu chào cô ạ. Cháu là [tên], sinh viên Đại học Bách khoa Hà Nội, còn đây là bạn [tên], bạn ấy ghi chép giúp cháu. Nhóm cháu đang làm thử một phần mềm trên điện thoại, kiểu như Zalo, giúp khách nước ngoài gọi món ở các quán vỉa hè. Cháu xin cô khoảng mười lăm phút, lúc cô rảnh tay ạ. Cô xem thử mấy thứ trên điện thoại rồi cho nhóm cháu xin ý kiến.

*EN: Hello. I'm [name], a HUST student, and this is [name], who takes notes. We are trying out a phone app that helps foreign customers order at street stalls. We'd like about fifteen minutes while you are free, for you to look at a few things on the phone and give us your opinion.*

> Nhóm cháu muốn xem cái ứng dụng có dễ dùng không, chứ không phải kiểm tra cô đâu ạ, nên không có gì đúng hay sai. Chỗ nào khó hiểu là lỗi của ứng dụng, nhóm cháu cần biết để sửa.

*EN: We are testing the app, not you, so nothing is right or wrong. Anything hard to understand is the app's fault, and we need to know so we can fix it.*

> Cô có thể dừng lúc nào cũng được, không cần lý do. Nhóm cháu không ghi tên cô, chỉ ghi một mã số. Nhóm cháu không chụp ảnh mặt cô. Nếu cô đồng ý thì nhóm cháu xin quay lại màn hình điện thoại và ghi âm lúc nói chuyện. Cô không đồng ý cũng không sao ạ. Các quán và các món trong ứng dụng này đều là giả, không phải quán thật.

*EN: You can stop at any time without a reason. We don't write your name, only a code. We don't photograph your face. If you agree, we'd like to record the phone screen and the conversation; if not, that's fine. The stalls and dishes in the app are made up.*

> Đây là tờ đồng ý tham gia. Cháu đọc to cho cô nghe nhé, rồi cô đánh dấu và ký vào đây giúp cháu.

*EN: Here is the consent form. I'll read it aloud, then please tick and sign here.*

*Moderator notes:* Read the Vietnamese consent form (`03-forms.md` §1.2) aloud in full, changing the words as the note above the form says: "chúng tôi" and "nhóm" become "nhóm cháu", "anh/chị/cô/chú/bác" becomes the one word you are using, and each tick box becomes a question ("Cô có đồng ý cho… không ạ?"). Keep the signed form in the envelope.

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

*EN: How long have you sold here? Are you the owner or a family member helping? In the morning, when is the stall busiest? Do foreign customers often come, and how do they order? Is your phone a keypad phone or a touchscreen? Do you often text? Do you use Zalo? Has anyone from our team shown you this before today?*

*Moderator notes:* Write the phone type and age group on the screening sheet (§2.2). Two minutes at most.

### 2.4 Card comprehension (S3c1–S3c3): before anything about the app is explained

*Moderator notes:*
- Hold the phone about 40 cm from the vendor, screen facing them, upright for them, as a customer would. If they take the phone, let them.
- The observer starts the clock when the card faces the vendor and stops it when the restatement ends. **Limit:** 90 s per card.
- **Never say:** "ăn chay", "dị ứng", "lạc", "nước mắm", "bấm Có", "bấm Không", or any word from the card.
- If the vendor asks "Cái này là gì?" (What is this?), say only: "Cô cứ xem khách muốn gì ạ." (Just see what the customer wants.)

**Card 1 (N1, first tab)**

> Bây giờ cháu đóng vai một người khách nước ngoài, không nói được tiếng Việt nhé. Khách giơ điện thoại có mấy dòng chữ này cho một người bán bánh mì xem. Cô cứ coi như cô là người bán bánh mì. Cô xem rồi nói cho cháu biết: người khách này muốn gì ạ?

*EN: Now I'll play a foreign customer who doesn't speak Vietnamese. The customer holds up a phone with these lines for a bánh mì seller. Please imagine you are that seller. Have a look and tell me: what does this customer want?*

*Moderator notes:* The observer ticks the elements on the comprehension sheet:
- (a) one vegetarian bánh mì;
- (b) less chili;
- (c) more herbs;
- (d) peanut allergy, no peanuts;
- (e) does not eat meat: they name "thịt" or say "ăn chay" (the card lists what the customer does not eat; it never says "chay" about the customer);
- separately: whether nước mắm or nước xương was mentioned.
If they tap **Có** or **Hết món**, let them and note it.

**Card 2 (N1, second tab)**

> Còn đây là một vị khách khác, cũng ở xe bánh mì. Khách hỏi cô gì ạ? Nếu là bánh mì của cô, cô trả lời khách thế nào?

*EN: This is another customer, also at the bánh mì cart. What is the customer asking? If it were your bánh mì, how would you answer?*

*Moderator notes:* Success = they say the customer asks whether it contains meat, and they show the answer by tapping or pointing at **Có** or **Không**. The observer writes which one. After the session, tap **Ask again** to reset the card.

**Card 3 (N2, first tab)**

> Còn màn hình này, khách đưa cho một người bán bánh cuốn xem. Khách hỏi gì ạ? Nếu cô là người bán, cô trả lời khách thế nào ạ?

*EN: And this screen is shown to someone selling bánh cuốn. What is the customer asking? If you were the seller, how would you answer?*

*Moderator notes:* Success = they say the customer asks whether it can be made without fish sauce, and they show **Được** or **Không được**. Afterwards tap **Ask again**.

**Rating after the three cards**

> Bây giờ cháu đọc một câu. Cô nghe xong cho cháu biết cô đồng ý đến đâu nhé. Số một là rất không đồng ý, số năm là rất đồng ý. Câu đó là: "Mấy cái thẻ này dễ đọc, dễ hiểu."

*EN: I'll read a sentence; tell me how much you agree, from 1 strongly disagree to 5 strongly agree: "These cards are easy to read and understand."*

*Moderator notes:* Show the Vietnamese rating card (`03-forms.md` §4.2) so they can point.

### 2.5 Keyword card training (TRN)

*Moderator notes:*
- Switch N2 to the simulator tab. In **Quán**, choose the seed stall closest to the vendor's food:
  - phở → **#1 Phở Cô Hồng**
  - bánh mì → **#2 Bánh mì Anh Phúc**
  - xôi → **#3 Xôi Bà Lan**
  - bánh cuốn → **#4 Bánh cuốn Cô Thảo**
  - cơm → **#5 Cơm chay Chị Mai**
  - bún → **#7 Bún chả Cô Hằng**
  - cà phê → **#11 Cà phê trứng Chú Tư**
  - chè → **#15 Chè Bốn Mùa**
- The thread is empty. "Khách đang thấy:" shows the usual pattern at 07:40: "Thường mở giờ này · hôm nay chưa xác nhận" for #1, #2, #3, #4 and #11, but "Thường nghỉ giờ này" for #5, #7 and #15, which open at 10:30, 10:30 and 14:00. Both are correct; do not comment. After a "1" at 07:40 every stall shows "Đang mở · cập nhật 07:40".
- Put the phone face up on the cart with the message field visible.
- The observer **starts the learning clock at the first word of the explanation** ("Cô ơi, khách nước ngoài…"), not at the line below.

> Bây giờ cháu giới thiệu phần dành cho cô nhé. Cái này chỉ mất một phút thôi ạ.

*EN: Now I'll show you the part that is for you. It takes one minute.*

*Moderator notes:* Give the one-minute explanation in `04-vendor-keyword-card.md` §2 **word for word**. Then hand over the card and say:

> Cô đọc qua cái thẻ này một lượt nhé.

*EN: Please read through this card once.*

*When they look up, put the card beside the phone, face up, and read:*

> Trên máy này, cô coi như đang nhắn tin điện thoại: cô soạn tin vào ô này rồi bấm "Gửi". Giả sử sáng nay cô vừa dọn hàng ra. Cô nhắn để báo cho khách biết là quán đang bán nhé.

*EN: On this phone, treat this as texting: write the message in this box and tap "Gửi" (Send). Suppose you have just set up this morning. Send a message to tell customers you are open.*

*Moderator notes:*
- **Success:** the first message is an "open" message: "1", "một", "số 1", "mở", "mo", "mở hàng", "mở cửa" or "đang bán" (the full list is in `04` §1). The reply reads "Đã ghi: MỞ HÀNG lúc 07:40. Hết hàng nhắn 2, nghỉ nhắn 3."
- The observer **stops the learning clock when that reply appears**. **Limit:** 4 min.
- If they tap the big key **1** instead of typing, that is fine; the observer notes "quick key".
- If the reply is "Chưa hiểu tin nhắn, trạng thái chưa đổi. Nhắn 1 = Mở hàng, 2 = Hết hàng, 3 = Nghỉ.", say nothing; let them try again. The first message counts for the target, and every message counts towards "accepted".
- **Never say**, once the explanation is over: the digit, "số 1", "mở".
- An empty message gets no reply. The observer logs it as "(empty)".
- The thread scrolls by itself, so the newest reply and the message field stay on screen.

**Rating**

> Câu này: "Cách nhắn tin này dễ học." Cô đồng ý đến mức nào ạ, từ một đến năm?

*EN: "Learning these messages was easy." How much do you agree, 1 to 5?*

### 2.6 Wrong status and correction (S7n)

> Bây giờ cô cháu mình thử một chuyện hay gặp nhé. Giả sử cô định nhắn số 1 mà lỡ tay nhắn số 3. Cô nhắn số 3 giúp cháu nhé.

*EN: Now let's try something that often happens. Suppose you meant to send 1 but sent 3 by mistake. Please send 3.*

*Moderator notes:* The vendor sends "3". The reply reads "Đã ghi: NGHỈ lúc 07:40. Nhắn nhầm? Nhắn 1 để mở lại." Then read:

> Nhưng thật ra hôm nay quán vẫn bán. Cô báo lại giúp cháu, để khách không tưởng là quán nghỉ ạ.

*EN: But actually the stall is open today. Please tell customers again, so that they don't think you are closed.*

*Moderator notes:*
- **Start the clock** at the end of that sentence. **Stop** when "Đã ghi: MỞ HÀNG lúc 07:40…" appears. "Khách đang thấy:" shows "Đang mở · cập nhật 07:40". **Limit:** 60 s.
- The sentence avoids "sửa", which is the card's keyword for correcting a price or dish. If the vendor sends "Sửa" alone, the reply is "Chưa có điều cần sửa. Viết ngay sau chữ Sửa, trong cùng một tin. Ví dụ: Sửa: phở bò giá 50 nghìn." If the vendor sends "Sửa: …", the reply is "Cảm ơn. Hội sẽ kiểm tra trước khi sửa." and the status stays "Hôm nay nghỉ · cập nhật 07:40": the message is accepted, but the status is not corrected. Say nothing and let them go on; the observer logs it.
- **Never say:** "nhắn 1", "đọc tin trả lời", "sửa".

**Rating**

> Câu này: "Nhắn nhầm thì sửa lại dễ." Cô đồng ý đến mức nào ạ?

*EN: "Fixing a wrong message is easy." How much do you agree?*

### 2.7 Sold out in the rush (S5)

> Bây giờ là 7 giờ 40, đang lúc đông khách, và hàng của cô vừa hết. Cô báo cho khách biết giúp cháu ạ.

*EN: It is 7:40, the rush, and your food has just run out. Let the customers know.*

*Moderator notes:*
- **Start the clock** at the end of the sentence. **Stop** when the reply appears. **Limit:** 60 s.
- **Expected:** "2", "hai", "hết", "hết hàng", "hết rồi" or "đã hết" → "Đã ghi: HẾT HÀNG lúc 07:40. Nhắn nhầm? Nhắn 1 để mở lại." "Khách đang thấy:" shows "Hết hàng · cập nhật 07:40".
- Then ask:

  > Tin trả lời nói gì ạ?

  *EN: What does the reply say?*

  Success = they say it recorded the stall as sold out.

**Rating**

> Câu này: "Việc nhắn một tin như thế này không làm cô mất thêm công." Cô đồng ý đến mức nào ạ?

*EN: "Sending one message like this adds no extra work for me." How much do you agree?*

*After the number, always ask (the statement is a negative, so a low number can be meant as "no extra work"):*

> Tức là cô thấy có mất thêm công hay không mất thêm công ạ?

*EN: So do you find it is extra work, or not extra work?*

*Moderator notes:* The observer writes the answer next to the number. If the two disagree, the spoken answer is reported with the number.

### 2.8 Optional: the vendor's own phone (untimed, not sent)

*Moderator notes:* Ask only if time allows and the vendor is willing. This matters most for a basic-phone vendor.

> Nếu cô không ngại, cô thử soạn một tin có số 2 trên điện thoại của cô. Cô đừng gửi nhé, cháu chỉ xem soạn có dễ không thôi ạ.

*EN: If you don't mind, try writing "2" as a text message on your own phone, but don't send it, so we can see whether it is easy.*

*Moderator notes:* The observer notes the time and the steps. Make sure nothing is sent.

### 2.9 Retrospective

*Moderator notes:* Choose 4–5 questions. Tie them to what was observed. Keep it under 4 minutes.

> 1. Lúc đầu cháu đưa cô xem mấy tấm thẻ gọi món trên điện thoại. Chỗ nào cô phải đọc lâu hơn ạ? Vì sao ạ?
>
> *EN: When you looked at the cards, where did you need longer? Why?*
>
> 2. Lúc đông khách, cô có nhắn được một tin như thế không ạ? Điều gì làm cô khó nhắn?
>
> *EN: In the rush, could you send one message like this? What would make it hard?*
>
> 3. Nếu cô nhắn bằng điện thoại của cô, mỗi ngày một hai tin, thì tiền tin nhắn có đáng kể với cô không ạ? Cô có sợ quên nhắn không ạ?
>
> *EN: Using your own phone, one or two texts a day: what about the cost and remembering to send them?*
>
> 4. Cô có muốn khách thấy quán cô "hết hàng" trên điện thoại không ạ? Có gì cô lo không?
>
> *EN: Would you want customers to see "sold out" for your stall on their phones? Anything that worries you?*
>
> 5. Một buổi sáng, cô đón được khoảng bao nhiêu khách nước ngoài thì vừa, mà khách quen vẫn có chỗ ngồi?
>
> *EN: How many foreign customers per morning would be fine, with regulars still getting a seat?*
>
> 6. Ứng dụng mỗi ngày xếp một quán khác lên đầu danh sách cho công bằng. Cô thấy thế có ổn không ạ?
>
> *EN: The app puts a different stall first each day, to be fair. Is that all right with you?*
>
> 7. Nếu khách gửi vị trí chính xác của quán cô cho bạn bè, cô có ngại không ạ?
>
> *EN: Would you mind if customers shared your stall's exact location with friends?*
>
> 8. [Chỉ hỏi người bán bánh mì] Xe bánh mì của cô bán buổi sáng, buổi chiều tối hay cả hai ạ?
>
> *EN: [Bánh mì sellers only] Does your cart sell in the morning, in the evening, or both?*
>
> 9. Trong tin trả lời có chữ "mở hàng". Ở đây cô hiểu chữ đó là gì ạ?
>
> *EN: The reply says "mở hàng". What does that mean to you here? (It can also mean the first sale of the day.)*

### 2.10 Close

> Dạ cháu cảm ơn cô nhiều ạ, cô giúp nhóm cháu nhiều lắm. Cô bán cho cháu hai suất [tên món] nhé.

*EN: Thank you very much, you've helped us a lot. May we buy two portions of [dish]?*

### 2.11 Reset between vendors

- **N2:** close the simulator tab and the card tab first (an old tab keeps the last vendor's thread). Open `https://<host>/settings` → **Reset demo data** → **Yes, reset everything**, then repeat N2 setup steps 2–5 (2–3 minutes; do it on the way to the next stall). This clears the previous vendor's messages, so the next vendor starts with an empty thread and the usual pattern.
- **N1:** reload the Card 1 tab (this clears any **Có** / **Hết món** answer). On the Card 2 tab tap **Ask again**.
- Name recordings with the code only (e.g. `VEN2_audio.m4a`). The observer completes the sheet straight away.

---

## 3. Association / tour-guide session (Vietnamese with English gloss, about 25 min)

**Forms of address:** **chị** (or **anh**, **cô**, **chú** by age) and **em**. The script uses chị and em.

### 3.1 Before the session (device H)

Device H is a phone if you have the choice: the back office is laid out for a phone, and on a laptop it is a narrow column in the middle of the screen. On a laptop, type the demo clock as in 1.3.2 e. Write the device on the session sheet.

1. Open `https://<host>/settings` → **Reset demo data** → **Yes, reset everything**.
2. Open `https://<host>/settings` again. Under **Language** choose **Tiếng Việt**; the title becomes "Cài đặt". Set **Đồng hồ demo (giờ Việt Nam)** = **23/11/2026, 10:40**.
3. Tap **Giả lập tin nhắn chủ quán**:
   - **Quán** "#1 Phở Cô Hồng" → type "Sửa: Giá phở bò bây giờ là 50-60 nghìn" in the message field → **Gửi**. Reply: "Cảm ơn. Hội sẽ kiểm tra trước khi sửa."
   - **Quán** "#2 Bánh mì Anh Phúc" → key **1**. Reply "Đã ghi: MỞ HÀNG lúc 10:40. Hết hàng nhắn 2, nghỉ nhắn 3."
   - **Quán** "#4 Bánh cuốn Cô Thảo" → key **2**. Reply "Đã ghi: HẾT HÀNG lúc 10:40. Nhắn nhầm? Nhắn 1 để mở lại."
4. Open `https://<host>/` → "Hồ sơ ăn uống của bạn" → **Bỏ qua** → Home.
5. **Khám phá** → type "xoi" → **Xôi xéo** → **Báo thông tin sai** → choose **Giờ bán** → type "Sáng nay 8 giờ quán chưa mở" → **Gửi** → "Cảm ơn bạn. Hội sẽ kiểm tra trước khi sửa." → close the sheet (X).
6. **Only if the participant will not do S8g:**
   - tap **Tour** in the bottom bar → **Ngày** = 12/12/2026 → **Giờ bắt đầu** = **09:30**;
   - under **Số người**, tap **+** four times (to 6);
   - **Tên người liên hệ** "Sam Tran"; **Điện thoại hoặc email** "0912 345 678"; **Ghi chú về ăn uống (không bắt buộc)** "2 người ăn chay";
   - **Gửi yêu cầu** → "Yêu cầu đặt tour", "Chờ xác nhận".
7. Close all tabs.
   - Not doing S8g: open a new tab at `https://<host>/admin`. Check that the title is "Hội – Tổng quan các quán", the first row is "Xôi Bà Lan" with "53 ngày trước Cần kiểm tra", and the menu shows "Góp ý sửa (2)" and "Đặt tour (1)".
   - Doing S8g: open a new tab at `https://<host>/` (Home, Vietnamese) instead.

### 3.2 Welcome and consent

> Em chào chị ạ. Em là [tên], sinh viên Bách khoa, còn đây là bạn [tên] ghi chép. Nhóm em đang làm thử một ứng dụng cho khu phố ẩm thực. Khách nước ngoài dùng để tìm quán và gọi món. Chủ quán báo quán mở hay hết hàng. Còn Hội thì quản lý thông tin các quán và lịch tour. Hôm nay em nhờ chị thử phần dành cho Hội, khoảng hai mươi lăm phút ạ.

*EN: Hello. I'm [name], a HUST student; [name] takes notes. We are trying out an app for a street-food district: visitors find stalls and order, vendors report open or sold out, and the association manages information and tour bookings. Today we'd like you to try the association's part, about 25 minutes.*

> Nhóm em muốn xem ứng dụng có dễ dùng không, chứ không phải kiểm tra chị, nên không có gì đúng hay sai. Chị có thể dừng bất cứ lúc nào. Nhóm em chỉ ghi mã số, không ghi tên chị. Các quán, món ăn và yêu cầu trong ứng dụng đều là giả, dựng lên để thử.

*EN: We test the app, not you; nothing is right or wrong. You can stop at any time. We only record a code, not your name. The stalls, dishes and requests in the app are made up for the test.*

> Đây là tờ đồng ý tham gia. Chị đọc giúp em, đánh dấu những mục chị đồng ý, rồi ký ở dưới nhé.

*EN: Here is the consent form. Please read it, tick what you agree to, and sign.*

### 3.3 Warm-up

> Hiện giờ ở chỗ chị, khách đặt tour hay đặt bàn bằng cách nào ạ? Ai giữ thông tin về giờ bán và giá của các quán?
>
> Một ngày chị dành khoảng bao nhiêu thời gian cho việc đó?

*EN: How do people book tours or tables with you today? Who keeps the stalls' hours and prices? How much time a day do you spend on that?*

*Moderator notes:* On the screening sheet (§2.3), record whether the participant is a real association member, a tour guide, or a proxy.

### 3.4 Task S8g (only for a tour guide; measured as S8)

*Moderator notes:* Start on Home (Vietnamese). Put the card "Sam Tran · 0912 345 678" on the table.

> Giả sử chị là hướng dẫn viên, dẫn một nhóm sáu khách. Hội các quán có tổ chức buổi đi bộ ăn thử các quán, có người dẫn. Nhóm chị muốn đi vào thứ Bảy, ngày 12 tháng 12, bắt đầu lúc chín rưỡi sáng. Chị đặt chỗ giúp nhóm, dùng tên và số điện thoại trên tấm thẻ này. Xong thì chị báo em nhé.

*EN: Suppose you are a tour guide. Your group of six wants the association's guided food walk on Saturday 12 December, starting at 9:30 a.m. Book a place using the name and phone on this card. Tell me when you're done.*

*Moderator notes:*
- **Path:** **Tour** → **Ngày** 12/12/2026 → **09:30** → **+** ×4 → **Tên người liên hệ** → **Điện thoại hoặc email** → **Gửi yêu cầu**.
- **Stop the clock** when the page shows "Chờ xác nhận" with the request's date, time and group size. (The back-office page has the same title, "Yêu cầu đặt tour"; do not open `/admin` before the stop.) **Limit:** 5 min.
- **Possible validation messages:** "Chọn ngày trong vòng 60 ngày tới, sớm nhất là ngày mai.", "Chọn giờ bắt đầu.", "Nhập tên người liên hệ.", "Nhập số điện thoại hoặc email." The participant fixes them. Not an assist.
- **Never say**, apart from the task text: "tour", "gửi yêu cầu", "số người".
- **Rating:** "Tôi hài lòng vì việc gửi yêu cầu đặt tour dễ dàng." (1–5)
- Then open `https://<host>/admin` in the same tab (or **Trang chủ** in the bottom bar → gear → **Trang quản lý của Hội**). The request they just sent is under **Đặt tour (1)**, without a diet note.

### 3.5 Back-office tasks (exploratory; think-aloud invited)

> Bây giờ chị là người của Hội, đang mở trang quản lý sau giờ đông khách buổi sáng. Chị vừa làm vừa nói ra mình đang nghĩ gì cũng được ạ.

*EN: Now you are the association's person, opening the back office after the morning rush. Think aloud if you like.*

**E-S10a**

> Chị xem giúp em: quán nào có thông tin đã cũ, lâu rồi chưa ai xem lại ạ?

*EN: Which stall's information is old, not looked at for a long time?*

*Moderator notes:* The app shows "Xôi Bà Lan", "53 ngày trước", "Cần kiểm tra". The other stalls show "11 ngày trước". The row is first and red, so this is a warm-up, not a timed search. Note where they look and what they say they would do about it.

**E-S10b**

> Có một khách quen nhắn tin báo là giá phở ở quán Cô Hồng đã thay đổi. Chị xử lý tin đó theo cách chị thấy hợp lý nhé.

*EN: A regular texted that the phở price at Cô Hồng's stall has changed. Handle it as you think right.*

*Moderator notes:* The path is **Góp ý sửa (2)** → item "Phở Cô Hồng" / "Giá phở bò bây giờ là 50-60 nghìn" / "Khách quen · 23/11/2026 10:40" → **Duyệt** or **Từ chối**. Afterwards it shows "Đã duyệt" or "Đã từ chối". The second item (Xôi Bà Lan · Xôi xéo, "Du khách · Giờ bán") is not part of the task; note whether they deal with it. Then ask:

> Sau khi chị làm như vậy, khách mở ứng dụng sẽ thấy giá phở bò là bao nhiêu ạ?

*EN: After that, what price for phở bò will visitors see in the app?*

*Moderator notes:* Approving or rejecting only marks the item "Đã duyệt" or "Đã từ chối", moves it below the pending one and lowers the count in the menu to "Góp ý sửa (1)". It changes nothing else: the visitor app still shows "45–55k" for Phở bò. Record their expectation and do not correct it until the retrospective (3.7, after question 2), where the debrief sentence is read to every participant.
- The message was typed in the vendor simulator in 3.1; the back office labels every "Sửa:" message "Khách quen".
- While the item is waiting, the card shows what visitors see now: "Khách đang thấy: Phở bò 45–55k · Phở gà 40–50k · Mở khoảng 05:00, bán đến khi hết, thường trước 11:30". The line goes away once the item is decided, so it does not answer the question above.
- A decided item has **Hoàn tác**, which puts it back in the queue. If they use it, the observer codes it (MIS) and notes what they do next.

**E-S10c**

> Có một hướng dẫn viên vừa đặt cho nhóm sáu người. Chị trả lời yêu cầu đó giúp em, coi như bên Hội nhận đón nhóm này.

*EN: A guide has just booked for six people. Please answer that request, as if the association accepts this group.*

*Moderator notes:*
- The path is **Đặt tour (1)** → "12/12/2026 · 09:30 · 6 người", "Sam Tran · 0912 345 678" (and "Ghi chú về ăn uống: 2 người ăn chay" if the request was seeded in 3.1 step 6; a request sent in S8g has no note) → **Xác nhận** → "Đã xác nhận".
- Then, in the same tab, open `https://<host>/tour` in the address bar (a second tab could write old data back) → **Yêu cầu đã gửi** → tap the request → "Đã xác nhận", "Hẹn bạn lúc 09:30 ngày 12/12/2026. Điểm hẹn: cổng chợ." Show it and say:

  > Đây là cái hướng dẫn viên sẽ thấy trên điện thoại của họ. Chị thấy thế đã đủ chưa ạ?

  *EN: This is what the guide would see on their phone. Is that enough?*

  (In the prototype this happens only on the same device; say nothing about that unless asked.)

**Rating (one, after the three)**

> Câu này: "Tôi hài lòng với việc xử lý thông tin của Hội trên trang này." Chị đồng ý đến mức nào, từ một đến năm ạ?

*EN: "I am satisfied with handling the association's information on this page." 1 to 5?*

### 3.6 SUS (Vietnamese)

> Đây là mấy câu hỏi ngắn về toàn bộ ứng dụng chị vừa dùng. Chị trả lời đủ cả mười câu, mỗi câu chị đừng nghĩ lâu quá nhé.

*EN: Here is a short questionnaire about the whole app you just used. Answer all ten, without thinking too long about each.*

*Moderator notes:* Hand over `03-forms.md` §5.2. Check that all items are answered.

### 3.7 Retrospective and the client's open questions

> 1. Lúc chị tìm quán có thông tin cũ, chị nhìn vào đâu trước ạ?
>
> *EN: When you looked for the stall with old information, where did you look first?*
>
> 2. Khi bấm duyệt góp ý của khách quen, chị nghĩ điều gì sẽ xảy ra tiếp theo?
>
> *EN: When you approved the regular's correction, what did you think would happen next?*
>
> *After the answer, read to every participant:* Em nói thêm để chị khỏi hiểu nhầm ạ. Trong bản thử này, bấm "Duyệt" chỉ đánh dấu là đã xem. Giá khách thấy trong ứng dụng chưa đổi. Ở bản thật, duyệt xong thì thông tin mới được sửa.
>
> *EN: One more thing, so that nothing is misunderstood. In this test version, "Duyệt" only marks the item as seen. The price visitors see has not changed. In the real version, the information is corrected after approval.*
>
> 3. Hội muốn nhận yêu cầu đặt tour qua đâu nữa: Zalo, điện thoại hay chỉ trên trang này ạ?
>
> *EN: Where else should tour requests reach the association: Zalo, phone, or only this page?*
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
> *EN: When visitors share a stall, should the link show the exact stall or only the area?*

### 3.8 Close and reset

> Em cảm ơn chị nhiều ạ. Nhóm em sẽ gửi chị bản tóm tắt kết quả.

*EN: Thank you very much. We'll send you a summary of the results.*

*Moderator notes:* Close every other tab of the app. Reset device H (`/settings` → **Đặt lại dữ liệu demo** → **Đặt lại tất cả**). Repeat 3.1 for the next association participant.
