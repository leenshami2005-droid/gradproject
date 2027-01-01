# RIFQ pet health verification

Use disposable pets and test accounts. These are manual checks, with no automated deployment.

## Setup

1. Open the project's Firebase Console → Firestore Database → Rules. Save a copy of the published rules and compare them with [firestore.rules](firestore.rules). Preserve any Console-only changes. The local file includes the existing Helper Reliability work. To publish only the health additions, copy the block beginning at `function healthOwner()` through the closing brace of `match /appointments/{id}` inside the existing `match /pets/{petId}`, immediately after its update rule. Keep the surrounding parent braces.
2. Review the diff and click Publish. No seed documents, migrations, composite indexes, functions or billing changes are required. Use the updated app for deletions.
3. In the project root run `npx expo start`. Open the QR code in an SDK 58 compatible Expo Go on the same network. Sign in, open My Pets from the account area and select an existing pet.

## Device and data checks

- Confirm the existing photo, details and edit action work. Check the three Arabic empty states on a pet with no records. Edit the pet and return.
- Add a vaccination dated last week without a next dose. Check its details and the empty upcoming list. Edit to add a dose tomorrow and confirm one غداً item. Move the dose to another day and verify the old reminder disappears. Cancel deletion, then confirm deletion and verify both entries disappear.
- Add two vaccinations with different dates and one next dose yesterday. Check newest first in history. Verify متأخر remains after reopening. Complete the overdue task, enter today's dose and choose a future date. Verify both doses remain, with only the new reminder active. Edit the old notes without reopening the reminder.
- Add a medical record with symptoms, treatment and a follow-up today. Check اليوم and the full details. Edit status and move the review date. Complete it by saving a new review with a new status and optional follow-up. Check both records, newest first. Clear a next date, then test deletion of a record with a pending review.
- Add manual appointments with and without time. Enter time as 24-hour HH:mm. Check clinic and notes, edit one, delete another and complete one. Confirm completed documents stay in Firestore with completed status and leave the list. Check nearest day first across types and earlier times first on the same day. Confirm only manual items appear in the appointments collection.
- Try blank names, missing dates, future diagnoses or doses, same-day next dose, follow-up before diagnosis, missing status, an elapsed manual slot and invalid time. Verify Arabic errors. Tap save twice quickly and confirm one write. Test long Arabic text, keyboard, cancel, calendar month/year changes and scrolling on a small Android and iOS screen.
- Restart the app and check saved dates and reminders. Switch pets and verify isolation. In Firestore Database → Rules → Rules Playground, simulate get on each existing child document path as the owner, another authenticated UID and signed out. Only the owner should succeed. Simulate delete as another UID and expect denial. Try an invalid status or extra field as owner and expect write denial. Use the simulator for authorization checks because Console data editing bypasses client rules.
- Delete a disposable pet with all three kinds of data from the edit screen. Verify the parent and all three subcollections disappear and other pets are unchanged. If cleanup stops, retry deletion. It uses a parent flag and batches of 200, so previously deleted records cannot be restored.

## Storage and test notes

The three collections live under pets/{petId}. Each record also carries ownerId to protect orphaned data if a legacy client deletes and later reuses a parent ID. Queries filter on ownerId and rules verify parent ownership. Calendar dates are UTC midnight timestamps decoded as calendar components. Local time determines today and elapsed appointment slots. Server timestamps track writes. Record transactions require a connection. Each open details screen listens to all three collections, so reads scale with history size.

Run `node --test tests/*.test.mjs`, `npx expo lint` and `npx tsc --noEmit` from the project root.
