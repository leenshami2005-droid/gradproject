# RIFQ veterinary booking · Phase 2

## Before testing

The app uses the project configured in `src/config/firebase.js`. Starting Expo does **not** redirect Firebase to the emulator. The test suites use a separate local demo project. No cloud changes are made by the automated checks.

### Local checks

From the existing project root, run these commands. The Firestore suite needs a running demo emulator. With the Firebase CLI and a compatible Java runtime available, use one terminal for the emulator and another for the tests.

```sh
firebase emulators:start --only firestore --project demo-rifq
```

```sh
FIRESTORE_EMULATOR_HOST=127.0.0.1:8080 node --test tests/*.emulator.mjs
node --test tests/*.test.mjs
npx expo lint
npx tsc --noEmit
npx expo export --platform android --output-dir /tmp/rifq-android
npx expo export --platform ios --output-dir /tmp/rifq-ios
```

The emulator tests seed arbitrary **demo** accounts and use local privileged writes to simulate verification and elapsed time. They refuse non-loopback emulator hosts. Restart the emulator after changing rules. Do not point tests at production.

### Firebase Console setup for manual testing

1. Use an isolated Spark test Firebase project you control with synthetic data. Confirm the project ID against the app's Firebase web config. If the checked-out config points at live data, use the test project's web app configuration locally for testing only. Find it under Project settings → General → Your apps → Web app → SDK setup and configuration → Config. Keep the existing Auth initialization. Never put a service account key into Expo.
2. In [Firebase Console](https://console.firebase.google.com/), open Build → Authentication → Sign-in method and enable Email/Password if needed. Under Build → Firestore Database use the default database. For a fresh test project create a Standard database in production mode. Keep access restricted.
3. In the **test project only**, open Firestore Database → Rules. Save a copy of the current rules, compare them with the [complete rules file](firestore.rules) and reconcile any other local policies. Paste the complete reviewed file, check the diff and publish to that isolated project when ready. Confirm the active revision. Do not publish to the live project before accepting the manual checks. Old rules will reject the new operations.
4. Leave default single-field indexing enabled. No new composite index or firestore.indexes.json change is required. Queries use ownerId or veterinarianId, dateKey per clinic, and ownerId + petId + status equality for pet tasks. Multiple equality clauses can use [index merging](https://firebase.google.com/docs/firestore/query-data/index-overview#index_merging). Search, distance, sorting and date grouping run locally. No new functions, buckets, payment plan, background jobs, seeded listings or manual slot documents are needed.
5. From the root run `npx expo start --clear`. Use an SDK 58 compatible Expo Go on devices on the same network. Scan the QR code with Expo Go on Android or Camera on iOS. Test on separate sessions for real concurrency. One device with sign-out and sign-in works for sequential checks. Existing image uploads still use the project's existing image settings.

### Preparing the test veterinarian

Use one veterinarian V and personal accounts A and B. Register using the app so Auth and private profiles agree. Use fake license numbers only in the test project. Do not grant any of these accounts administrator privileges.

**Full verification path.** In Authentication → Users copy V's UID. Confirm the same UID, email, professional account type and veterinarian specialty in Firestore → Data → users → V. Submit both numbers from V. Inspect verificationRequests → V privately. Use the [independent reviewer transaction](verification.md#future-review) with an existing authorized reviewer for rejection and approval. Both documents must change in the same transaction. Console edits to individual documents cannot perform this paired review. If there is no reviewer, use the emulator tests for this path and the following shortcut for manual booking tests.

**Test fixture shortcut, only before submitting any request.** In an isolated disposable test project, verify V's UID again, confirm verificationStatus is unverified and verify there is no verificationRequests/V document. In Firestore Database → Data → users → V edit only the string verificationStatus to verified and save. This privileged Console operation bypasses rules and simulates an already verified test account. Never use it for a pending, rejected, real or uncertain account. Do not edit a pending request and its profile separately. The shortcut cannot demonstrate the review workflow.

Return to V, sign in again or foreground the app with a network connection. Save complete clinic information. Check publicClinics/V in Console. It must contain only the directory fields listed below. If missing, check the project ID, active rules, verification state, clinic fields and connection. Never paste a private profile into the directory.

## Combined acceptance checklist

### Phase 1 and 1.5

- [ ] V registers as a veterinarian, lands on the approved veterinarian Home, and can open Account, edit the name and clinic, sign out and sign in. Check the Arabic greeting, clinic name, right-aligned headers, existing bottom navigation and nearby emergencies.
- [ ] A and B register as personal users. Confirm personal Home and Account, pet management, adoption, Lost & Found and SOS routes. Create and edit test listings and a report. Confirm users cannot modify each other's private records.
- [ ] As V save a clinic without services. As A check that it is hidden. Configure a location, address, optional description and image, working days including tomorrow, 10:00–12:00 hours, a service and a valid test WhatsApp number. Unverified, pending and rejected profiles must still be hidden.
- [ ] For the full review path try missing license numbers, submit both, double-tap, restart, check one private pending request and no upload controls. Reject with a reason, check unchanged resubmission fails, correct a number and approve. V cannot approve, submit again or downgrade the approved profile. If using the shortcut, run the automated verification tests instead of submitting from V.
- [ ] Have A post an SOS and V assist. A confirms assistance without a star or comment field. V has no Helper Reliability section. On a separate report confirm B's personal assistance with a rating and check B's history. Rescuer rating coverage is in the emulator suite.

### Phase 2

- [ ] As A open الرئيسية → العيادات البيطرية. Test with and without location permission. Search by veterinarian and clinic, filter by service and check empty results. Verify the badge, image fallback, hours, address, map preview, external maps and WhatsApp. Check that a currently closed clinic still offers future appointments. Use a second eligible clinic only if available for manual distance ordering.
- [ ] Give A a pet and create a manual appointment, vaccine reminder and follow-up. Leave B without pets. In حجز موعد select then clear A's pet. Check that neither account needs animal information. Try invalid WhatsApp numbers, a blank custom reason and incomplete date/time. Test Arabic digits and a local mobile number. Check keyboard, RTL, scroll and safe areas on both platforms.
- [ ] Pick a full future working day. Expect 10:00, 10:30, 11:00 and 11:30 Amman time. Check past times, closed days, full days and the rolling 30-day cutoff. Change the device timezone and verify the same Jordanian date and times.
- [ ] A and B select 10:00 at the same clinic. Submit together. Exactly one pending appointment and one slot should exist. The other client should see “عذراً، تم حجز هذا الموعد، يرجى اختيار وقت آخر.” and refreshed availability. Check double taps, offline submission and retry. Open حجوزاتي from success and from Account. B must also be able to book a different slot without pets.
- [ ] V checks pending count, request preview, calendar and categories. Reject a request after confirmation. Rebook the freed slot. Cancel a pending request as its owner, first dismissing the confirmation. Confirm the slot is released and cancelledBy identifies the owner. A cannot see B's appointments or vice versa.
- [ ] Book with A's pet. Verify no pending clinic task. V accepts. Confirm the same reservation survives, both lists update, and exactly one موعد عيادة appears at the right time among existing reminders. Open details from the task. A has no completion control. Verify the clinic and owner WhatsApp targets, notes and directions. V sees only the selected pet summary. B's booking never appears on A's pet.
- [ ] Cancel accepted bookings separately as V and A. Check task removal, retained history, actor, live statuses and free future slots. Delete a selected pet and verify the booking snapshot survives. Ensure manual reminders and medical records on other pets are unchanged.
- [ ] With active bookings change opening time to 10:10. New slots start at 10:30 or later, excluding reservations. Remove a working day and then all services. Existing bookings remain manageable, the incomplete clinic disappears and cannot receive new requests. Restore complete data, edit V's name and confirm the public listing follows.
- [ ] For a same-day accepted booking check today's count. Before start completion must fail. After start, check مضى وقتها and let V complete it. Check completed count, task removal, history and no reopening. Let a separate pending request pass its start. It must disappear from pending counts, remain unresolved and offer no acceptance. Use emulator tests for immediate time-boundary checks instead of changing live documents.

## Data and operating limits

- **publicClinics/{uid}** is readable by signed-in users. It contains veterinarianId, veterinarianName, clinicName, description, imageUrl, location, address, workingDays, openingTime, closingTime, services, whatsappNumber and updatedAt. Rules require a matching eligible private profile on publication. Only V can publish V's data. Clinic and name edits update or remove the projection atomically. New approvals become discoverable when the verified client syncs on session entry, status change, foreground or save. No always-on publisher runs on Spark.
- **veterinaryAppointments/{autoId}** is readable only by the owner and assigned veterinarian. It retains names, clinic image, phone and location, customer contact, reason, notes, optional pet ID and snapshot (name, species, imageUrl), appointmentDateTime, dateKey, timeKey, slotId, status and server audit timestamps. The assigned vet gets no read grant for pets or medical history. Details retain the contact and location at booking time.
- **clinicSlots/{vetUid}/slots/{YYYYMMDD_minutes}** contains only appointmentId, dateKey, timeKey and createdAt. For example 10:30 uses minute 630. A pending request and its reservation must be created together. Rules check both sides with getAfter, clinic eligibility, working hours, calendar, owner, optional pet and server time. Cancellation or rejection must release the matching reservation in the same commit. Accepted and completed appointments retain their locks. There is no expiration job. Future starts must be within 30 × 24 hours, on a half-hour boundary, and finish by closing. Amman uses UTC+03 year-round. Update both scheduling code and rules if Jordan changes its offset.
- Public reads depend on the integrity of this sanitized collection. Privileged Console and Admin SDK writes bypass rules. Future privileged deactivation or deletion must remove the listing in the same trusted transaction. An out-of-band status change alone can leave a stale listing, although new bookings still require an eligible private profile. Do not use the Console to manage production verification or clinic publication.
- Listeners run while their screens have focus. The directory and participant history currently load matching documents for local sorting, counts and search. Monitor reads as history grows. No new package, paid service or destructive migration was introduced.

## Phase 2 file inventory

New files under `src/features/appointments/` include `components/{AppointmentCard,ClinicCard,Controls}.js`, `screens/{AppointmentDetailsScreen,AppointmentsScreen,BookAppointmentScreen,ClinicDetailsScreen}.js`, `services/{bookings,directory,useAppointments}.js` and `utils/schedule.js`. Other additions are `tests/appointments.test.mjs` and this guide.

Integration changes under `src/features/` cover `services/screens/ClinicsScreen.js`, `home/components/Services.js`, `account/screens/AccountScreen.js`, `auth/context/AuthContext.js`, `pets/components/PetHealth.js`, `veterinarian/screens/{AppointmentsScreen,ClinicManagementScreen,VeterinarianHomeScreen}.js`, `veterinarian/services/clinicService.js` and `veterinarian/utils/clinic.js`. Routing uses `src/navigation/{AppNavigator,VeterinarianNavigator}.js`. Security and tests use `docs/firestore.rules` and `tests/veterinarian.emulator.mjs`. Some integration files were already uncommitted before Phase 2.
