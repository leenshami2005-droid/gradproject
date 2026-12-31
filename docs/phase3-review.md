# Phase 3 release and device review

Work started from local branch `phase3-base` at `34a5d40`. No production records were inspected. No rules, indexes, application updates or account changes were published.

## Release order

1. Use the local demo emulator for regression work. Before any production rollout, verify the project alias independently and stage the app and rules together. The configured rules file is `docs/firestore.rules`. After separate authorization, the rules-only command is `firebase deploy --only firestore:rules --project <approved-project-id>`. No new indexes are required beyond the existing `firestore.indexes.json`. Check that its user search, verification, and report indexes already exist in the target.
2. Coordinate a client upgrade. Older clients cannot submit license-only requests, send a rescuer request without experience, grant an empty specialty set or write sensitive clinic fields directly under the new rules. Until the rules are deployed, the new request shapes, correction action, management membership checks, and new post author role can fail against the previous rules. Local presentation, map search, carousel, support and booking chip changes ship with the client.
3. Populate only official channels in `src/config/support.js` and rebuild the client. Blank channels are hidden. No new native packages, keys or billing setup are needed.

## Why verification changed

Registration stores minimal professional data. Previously, vet approval validated license numbers while the separate listing projection also needed a valid schedule, services and WhatsApp. A verified rescuer could have an empty approved list because the admin UI and rules allowed that decision. Both the client discovery query and the rules checked that list. Signing in again could not fix it.

The owner submits a private request. Pending edits advance its version. The admin reviews the current snapshot, including both vet licenses and clinic details or the rescuer's contact, experience and requested specialties. Supporting rescuer evidence is optional. The transaction checks the versions and records an immutable decision. Approval publishes eligible clinic fields or grants only the explicitly selected specialties. Sensitive vet changes suspend publication and verification during review. Hours, services and photos remain operational edits. Rejection allows correction. Revocation requires admin review to restore. Restrictions remain independent. Timed restrictions can leave a clinic unpublished until its next verified session sync. An explicit lift synchronizes the listing immediately.

## Read-only compatibility review

Use the management filters for a dry run. For a formal inventory, use an authorized offline export, join by UID and report counts only. Do not copy evidence or phone numbers into logs.

- Compare professional `users` with `verificationRequests`. Flag missing requests, mismatched roles or statuses, incomplete pending records, incomplete clinics and verified rescuers whose approved list is empty or outside requested specialties. Inspect legacy rescuer evidence separately from the new experience description. Previously reviewed historical requests may lack that description. Existing valid grants remain effective.
- For pending requests missing new information, ask the owner to edit or reject with a reason. For incomplete verified clinics use the clinic update form. For verified rescuers with an empty grant, open إدارة المنقذين, review the private request, select only justified specialties and confirm تصحيح تخصصات المنقذ. Missing requests or malformed grants need a separate manual review. Never infer grants from a requested list.
- Compare `publicClinics` and `badgeBlocks` with reviewed profiles and `restrictions`. Flag stale listings, especially historical restricted accounts. Rule deployment does not remove old projections. Resolve through reviewed actions or separately authorize a version-checked cleanup after backup and review of a proposed diff. Preserve `moderationAudit`. No bulk migration is required to read old posts. Without a role snapshot or public clinic they show a generic member label.
- Personal and rescuer accounts support restrictions. Clinic disablement is separate. Stores have one publication flag. No account-wide disablement or new store state is implied.

## iPhone acceptance checklist

Launch from the experiment with `npx expo start --go --clear`. Use an isolated authorized test environment for writes.

- Verify RTL layout, safe areas, keyboard, scrolling and all four admin tabs on small and large displays.
- Open each incomplete banner. Check prefills, invalid evidence, optional rescuer evidence, corrected pending requests and stale review rejection. Review a clinic location externally. Confirm live directory changes after approval, restriction, lift and revocation.
- Confirm specialty selection, historical correction, empty results, matching-only reports, assignment races and private details before and after acceptance.
- Check management search, filters, paging, store links and the single history entry with fallback names.
- Swipe mixed portrait, landscape and square images. Open and dismiss the author sheet both ways. Check WhatsApp opt-out, missing ratings, real helper ratings and the blank support configuration.
- Search الجبيهة and Irbid. Confirm camera movement, keyboard dismissal, manual pin adjustment, GPS denial and offline fallback across reporting, clinic, store and Lost and Found forms. Lost and Found saves only area text. Native search uses Expo Location with explicit submission, Jordan bias, bounded memory cache and sequential reverse lookups. Android requires foreground permission. Results vary by OS. Web retains its current-location fallback.
- Alternate vertical Home scrolling, wheel swipes, indicator taps and drags, interruption, list refresh and reduced motion. Verify the floating paw menu and header avatar.
- Book without a pet, toggle a named chip twice, and check the calendar and simultaneous slot requests.

## Local verification

- ESLint and TypeScript passed. All 148 Node tests and 85 Firestore emulator tests passed.
- Isolated React Native Web checks ran 18 cases at each of 320, 375 and 430 pixels. They checked RTL tab order, body overflow, incomplete warnings, the empty support sheet, the author card without consent or ratings, and tap and drag changes on the indicator. Navigation, data, maps and native graphics were isolated. This does not validate iPhone gesture arbitration, native geocoding or real external apps.
- Metro exported iOS, Android and web. Expo Doctor passed 19 of 20 checks. Its existing version check flagged Expo, React Native, react-native-screens, expo-blur and expo-status-bar. No dependency changes were made.
