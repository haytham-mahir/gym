# UNIT — usability fixes (11 Dec 2026)

Every item from the usability test report, by its ID, plus private messaging between friends. Files changed: `index.html`, `sw.js`, `server/functions/index.js`; added `database.rules.json` (a copy of the live rules) and `tests/chat.test.mjs`.

## How to put it live

1. On GitHub, open the `gym` repo → **Add file → Upload files**, drop in `index.html` and `sw.js` (replace the old ones), commit to `main`. GitHub Pages redeploys in about a minute. The service worker cache is bumped (`unit-v4`), so phones pick up the new version on their next open.
2. Upload `server/functions/index.js` into `server/functions/` the same way, then on your computer run `firebase deploy --only functions` from the `server` folder. This adds message notifications (`chatPush`) and the training-invite text. Chats work without it, just without lock-screen alerts.
3. The database rules for chats are **already published** (11 Dec). `database.rules.json` is the same text, kept in the repo so it's never lost.
4. `gym.patch` is the same change as a git patch, if you prefer `git am gym.patch`.

## Fixed

### Data and sync
| ID | Fix |
|---|---|
| S1 | Saves now send only the items that changed (e.g. `ws/Fri|0|1`, `wtr/Fri`), not the whole account. A phone coming back online no longer wipes another device's changes. Tested: offline tab added water while the other ticked breakfast — both survived. |
| S2 | Changes from another device are merged with this device's unsent changes, including when they arrive with our own save. Both test tabs ended up showing the same data. |
| S3 | While the connection is down, a clear "No connection — saved on this phone" notice stays up (retries no longer hide it), then "Back online — everything is synced". |
| — | Closing the app mid-save also sends only the changes (PATCH instead of PUT). |

### Workout screen
| ID | Fix |
|---|---|
| C1, R1 | Ticks from an earlier week no longer count as today: progress, header, bar and timer show 0 until today's sets are ticked. The card now reads "Friday, Dec 4 wasn't saved · 16 sets…" with **Save it** / **Discard**. Ticking or typing on that day first asks to save or discard the old sets, so the two weeks can't mix. Save and Discard touch only the old sets. |
| C2 | Session length counts time between ticks, with any break over 20 minutes counted as 20 (Dec 4 now shows 57 min instead of hours). The live timer disappears after 3 quiet hours. Past sessions already saved keep their old numbers. |
| C3 | After the last set, the rest timer shows a **Finish workout** button. Leftover days are caught the next time the day is opened (C1). |
| R2 | Only today's sets can be ticked; other days explain why and point to Finish workout for logging a missed day. |
| R4 | Negative weights, weights over 1,500 lb / 700 kg and reps over 150 (or fractional reps) are refused with a message. |
| H6 | A bodyweight lift that has topped out now says "Make it harder: add a little weight if this exercise takes it, or slow each rep right down" instead of "add 5 lb (belt or dumbbell)". |
| H7 | Set rows have column headings (Set · Weight · lb · Reps · Done); empty boxes show "–" instead of "wt"; each box and tick has a spoken label. |
| R11 | The Workout card counts sets only (e.g. 0/21), matching "21 sets". |
| New | Removing an exercise used to wipe every tick and number on that day; now only that exercise's sets go and the rest move up. |

### Dialogs, navigation, keyboard
| ID | Fix |
|---|---|
| H8 | All 15 browser confirm boxes and 3 alerts are replaced by an in-app dialog (red button for destructive actions). |
| H9 | Escape closes dialogs, sheets, the photo viewer, the rest timer and profiles. |
| R5 | The phone's Back button / back swipe closes the top dialog, sheet or profile, then goes to the previous tab, instead of leaving the app. |
| R10, M5 | Every tappable box gets a button role and a Tab stop; Enter/Space activate it. Fields are linked to their labels. The app behind the sign-in screen is hidden from screen readers. |
| M6 | A visible orange focus ring everywhere. |
| S8 | "End session" in the session sheet now asks first, like "Leave" on the strip. |

### Layout and readability
| ID | Fix |
|---|---|
| H1, R7 | The floating + button is gone; its Quick log is now a **+ Log** button in the Train title (Fuel has + Food, Progress has Weigh in). Nothing is covered at any width. |
| H2 | The duplicate Food tile on Fuel is removed. |
| M1 | Pinch-to-zoom is allowed again; fields are 16px so iPhone doesn't jump-zoom. |
| M2 | All 88 text sizes under 12px raised to 12px. |
| M3 | Bigger targets: checkboxes 30px (with a wider tap area), Hub tabs 44px, meal item remove 40px, Forgot password link padded. |
| M4 | Dark text on orange buttons; stronger greys for secondary text. |
| M7 | Floppy-disk icon replaced by a cloud (sync status), with a plain-language explanation when tapped. |
| L1 | Names and meal titles wrap instead of being cut off; range tabs fit on 320px; header gives the name room on small phones. |
| L2 | "Create account" stays on one line. |
| L7 | On tablets and laptops the app stays 640px wide and centred. |
| R6 | The rest timer fits short screens and scrolls; the top is never cut off. |

### Sign in and sign up
| ID | Fix |
|---|---|
| H3 | A line under the logo says what UNIT does; a phone that has never signed in opens on **Create account**. |
| H4 | Specific messages ("That doesn't look like an email address", "Enter your password") and the empty field is outlined and focused. |
| H5 | Sign-up asks for first name, email and password only. A username is made automatically (e.g. `haytham4821`, checked for clashes) and can be changed later. Show/Hide buttons on password fields; bigger agree checkbox. |
| L3 | A phone with no saved theme follows its own light/dark setting. |
| L4 | Already worked: an email typed on sign-in carries into Forgot password. |

### Fuel
| ID | Fix |
|---|---|
| R3 | Each meal item shows what ticking it adds ("≈133 kcal"). Tap it to enter the item's real calories and macros; items without numbers share what's left of the meal. |
| R8 | Messages now appear above sheets (they were hidden behind them), so "Add the calories first" shows; the empty field is outlined. Recent foods were already one tap away. |
| R12 | Removing a meal item shows **Undo** for 5 seconds. |
| L6 | "Finish the day" in Quick log is styled as the main action; adding water shows **Undo**. |

### Hub and sessions
| ID | Fix |
|---|---|
| S4 | Session sheet has **Copy code** and **Share…** (phone share sheet), plus **Invite a friend from your list**. Friend profiles have **Train together**, which starts a session and sends an invite notification with the code; tapping it opens Join with the code filled in. |
| S5 | A second phone/window still showing an ended session closes it automatically. |
| S6 | Messages no longer mention database rules or the Firebase console; they say what the user can do. |
| S7 | A session whose host hasn't been seen for 6 hours can't be joined. |
| S11, R15 | Feed has an **Everyone / Friends** switch and a caption saying what's shown. |
| R9 | Exercise search forgives typos ("bnch" → bench, "sqaut" → squat) and labels results "Matches from the full library". |
| R13 | Friend profile is centred, with Train together as the main button and larger Report/Block. |
| R14 | Only one clear (×) button in the Hub search. |
| L5 | The strength chart opens on the most recently logged exercise. |
| L8 | Terms include a Subscription section ($2/month, cancel any time, 7-day retry, refunds). Check the wording before payments launch. |

## New: Messages (private chat between friends)

- **Where:** Hub → **Chats** tab (with an unread count), **Message** on every friend in the Friends list, and on friend profiles. **New message** picks a friend.
- **Who can read:** only the two friends. The database refuses everyone else, refuses anyone pretending to be the sender, and refuses messages from people who aren't friends, blocked you, or are banned. Encrypted in transit and at rest by Google (not end-to-end).
- **Reliable sending:** each message gets its id on the phone and waits in an on-phone outbox until the server confirms it. No signal → "Waiting for connection", sent automatically later, even if the app was closed. Retries never create duplicates. Refused messages show "Not sent · Tap to retry".
- **Read and typing:** "Sent" / "Seen" under your last message, "typing…" in the header, day separators, links open safely, up to 1,000 characters.
- **Control:** tap a message to copy it, delete your own for both of you, or report the other person. The chat menu has View profile, Report and Block. Ex-friends can read old messages but not send.
- **Notifications:** "Name: message" on the lock screen, one per chat (newer replaces older), at most one buzz every 8 seconds per chat, none while you're looking at the chat. A new **Messages** switch in notification settings turns them off.
- **Back button / Escape** close the chat. **Deleting your account** removes the messages you sent and your chat list.

### How it was tested
- 10 automated logic tests (`node tests/chat.test.mjs`): chat ids, HTML/script injection, outbox de-duplication, delivery, retry after a message already landed, refused vs offline handling, flushing on reconnect, no double send, unread counting.
- 16 database rule checks in the Firebase Rules playground against your real friendships: friends can send both ways; strangers can't read or write; spoofed sender, 1,001-character text, extra fields, fake timestamps, writing the other person's read marker or "by" field, and reading someone else's chat list are all refused.
- The Chats tab and conversation screen were opened in your account (no message sent), and the back button closes the menu and then the chat. No script errors.
- **Not yet tested end to end:** two accounts actually exchanging messages, and the lock-screen notification (needs the function deployed).

## Not done here (needs you)

- **S9** — Firebase database rules aren't in the repo. Check them in the Firebase console so the server enforces the post cooldown, friend limit and who can write to other people's `notif`/`freq` lists.
- **S10** — Moving Hub photos to Cloud Storage needs Storage turned on in your Firebase project plus rules; it's a separate change.
- Payments (Stripe) — not built yet; the Terms text is ready for it.
- Past sessions with inflated lengths (e.g. 4h 54m on Dec 3) keep their saved numbers; edit or delete them from Progress if you want.
- Testing on a real iPhone and Android phone, VoiceOver/TalkBack, and two separate accounts.

## Launch checks (Dec 11)

- **Profile photos:** only real images (PNG, JPEG, WebP, GIF) are shown. Anything else is replaced by initials, so a doctored photo can't inject styling into other people's screens.
- **Chat list:** the friend's name and button in your chat list now come from the chat's own ID, never from text a friend wrote. `database.rules.json` also enforces this (`inbox/.../w` must be the other person). **Publish the new rules** (Firebase console → Realtime Database → Rules, paste the file, Publish).
- **Privacy policy:** now covers private messages (who can read them, that they're not end-to-end encrypted, what deleting your account removes), lock-screen notifications and payments.
- **Tests:** `node tests/chat.test.mjs` (11), `node tests/security.test.mjs` (3), `node tests/push.test.cjs` (7 — the message notification function with a fake database).
- **server/functions/package.json** added so `firebase deploy --only functions` works from `server/`.

## Two-account messaging test (Dec 11) — found and fixed

- **"Sent" shown too early:** with no signal, a message showed "Sent" although it hadn't left the phone. It now shows "🕓 Waiting for connection" until the server confirms it, then "Sent".
- **Deleted text left in the preview:** deleting your newest message removed it from the chat but left its text as the preview line in both chat lists. The preview now changes to "Message deleted".
- Passed live between two accounts: delivery both ways (~40 ms), Seen, typing…, unread badge and chat list, offline send then app closed and reopened (delivered exactly once), delete for both, HTML shown as plain text, 1000-character limit, fake sender refused, editing or deleting the other person's messages refused, reading other people's chats refused, blocking stops messages and friend requests.

## Chat bubble (Dec 11)

- **A floating chat bubble on every screen** (once you have a friend or a chat). It shows the number of unread chats and gives a little bounce when a new message arrives.
- **Drag it anywhere.** Let go and it glides to the nearest side, exactly at the height you dropped it; a quick flick throws it to the other side. It never covers the tab bar or the status bar, stays inside the app column on tablets and computers, and remembers its spot.
- **Tap it** and the chat unfolds out of the bubble — straight back into the conversation you were in, or your list of chats. **Minimise (–)**, the phone's Back gesture or Escape folds it back into the bubble. The ‹ arrow goes from a conversation to your list of chats.
- **Drag it onto the × at the bottom** to hide it (Undo right away, or Hub › Chats › "Show the chat bubble again").
- On computers the chat opens as a 400 px window next to the bubble; on phones as a card over the screen. Sheets and full-screen views cover the bubble, and it hides while the chat is open.
- Also fixed: "Load earlier messages" showed even when there was nothing older; the chat-list preview used the small code font; the chat subtitle wrapped onto two lines on narrow phones.
