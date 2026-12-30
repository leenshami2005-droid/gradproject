# RIFQ in-app administration

## Scope and recovery

The existing login opens a dedicated Arabic admin navigator for authorized accounts. Its tabs from physical right to left are الرئيسية، الإحصائيات، التوثيق، حسابي. Home opens الشكاوى for post and SOS moderation, plus a separate dangerous animal service, user management, pet stores, clinics, activity history and a future assistant placeholder. There is no public administrator signup, account deletion, password access or Auth suspension feature.

Before integration the main working tree was archived at `.local-backups/pre-admin-20261226-212618.tar.gz`. The older Community backup remains in that directory. The archive includes tracked and non-ignored untracked work, including veterinary booking, Community, rules and tests. It excludes ignored environment credentials and Git metadata. Inspect with `tar -tzf .local-backups/pre-admin-20261226-212618.tar.gz`. Extract into an empty temporary directory and compare individual files if recovery is needed. Never extract over current work. The Community worktree and preview remain separate.

The implementation is local. No real administrator, production data changes, published rules, cloud indexes or releases were created.

## Start safely with local Firebase

The default app still uses its existing Firebase project. The new Admin client needs the combined rules to read membership. Without them it shows a permissions error and retry/sign-out. Use local mode first. The emulator endpoints are loopback only. Keep them private and use synthetic data.

1. Use the existing Node 24 environment, a compatible Java runtime and Firebase CLI. In a terminal start disposable Auth and Firestore emulators. The project ID must be demo-rifq. The CLI reads firebase.json, [the full combined rules](firestore.rules) and [index definitions](../firestore.indexes.json).

```sh
cd /Users/altibbi/Desktop/gradproject
firebase emulators:start --only auth,firestore --project demo-rifq
```

2. For a local-only administrator, create an Auth emulator identity, then write its membership using the **emulator-only** owner credential. The following commands use literal loopback addresses. Do not substitute a hosted URL. Use a fresh emulator or reuse the previously returned local UID.

```sh
admin_uid=$(curl -fsS -H 'Content-Type: application/json' \
  --data '{"email":"rifq-admin@example.com","password":"Local-demo-only-493!","returnSecureToken":true}' \
  'http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:signUp?key=demo-rifq-only' \
  | node -pe 'JSON.parse(require("fs").readFileSync(0,"utf8")).localId')
test -n "$admin_uid" && test "$admin_uid" != undefined && \
curl -fsS -X PATCH -H 'Authorization: Bearer owner' -H 'Content-Type: application/json' \
  --data '{"fields":{"active":{"booleanValue":true}}}' \
  "http://127.0.0.1:8080/v1/projects/demo-rifq/databases/(default)/documents/administrators/$admin_uid"
```

3. In a separate terminal launch the existing mobile app. This opt-in uses a separate named Firebase app and Auth persistence key. No default Firebase credentials are used for the local Firebase app.

```sh
cd /Users/altibbi/Desktop/gradproject
EXPO_PUBLIC_RIFQ_LOCAL=1 npx expo start --go --clear
```

4. Use SDK 58 compatible Expo Go. On the same Mac's iOS simulator press `i`. For an Android emulator or USB-connected Android device with USB debugging enabled, run the following before opening the app. For multiple devices add `-s DEVICE_SERIAL` immediately after adb for each device.

```sh
adb reverse tcp:8080 tcp:8080
adb reverse tcp:9099 tcp:9099
```

Scan the Metro QR code in Expo Go or press `a`. A physical iPhone cannot reach the Mac via 127.0.0.1. Use an isolated, approved Firebase test project with the reviewed rules and indexes for physical iOS testing. Do not expose the unauthenticated emulator administration endpoints on a LAN. Local mode only redirects Firebase Auth and Firestore. Cloudinary, external maps and WhatsApp remain external. Use a test upload preset and non-sensitive assets or skip uploads. A different Cloudinary cloud needs matching URL validation in the test app and test rules.

5. Sign in with the local-only credentials above. Register two personal accounts and one veterinarian through the normal app flow on separate sessions. Never reuse a real password. For a normal configured test-project launch, after confirming the target project and rollout, use `npx expo start --go --clear` without the local flag. Do not use that command for writes to production during acceptance testing.

## First administrator through Firebase Console

These are manual instructions for an authorized project owner. Use an isolated test project first. No Console changes were performed.

1. Open [Firebase Console](https://console.firebase.google.com/). Verify the project ID against the intended test configuration. Use the default Firestore database on Spark. Under Build → Authentication → Sign-in method enable Email/Password if needed.
2. Before any authorized rollout compare current rules with [docs/firestore.rules](firestore.rules). Back up live rules and existing indexes. Reconcile any Console-only protections. Create all required indexes and wait for Enabled. Only after explicit approval, Firestore Database → Rules → review the entire combined file → Publish. Never publish an Admin-only fragment. The app depends on the new membership rules and the updated client must accompany the rules.
3. Under Build → Authentication → Users → Add user, create a **dedicated** staff identity with a controlled email and unique strong password. Use a secure invitation or password reset process. Copy its exact Authentication UID from the user row. Verify email and UID together. Do not use one of the applicants, personal owners or veterinarians under review.
4. Open Firestore Database → Data → Start collection. Enter `administrators` exactly. If it exists, select it and choose Add document. Set Document ID to the copied UID, not an auto-ID. Add exactly one field named `active` of type **boolean** with value **true**. Save. Never put a password, API credential, custom role or license number here. No users document is required for a dedicated staff identity.
5. Sign in on the existing RIFQ login screen. Confirm the four admin tabs appear. Check a separate ordinary account still receives its normal navigation. An admin cannot create another membership from the mobile client.
6. To remove access, an authorized Console operator sets active to boolean false or deletes only the membership document. Rules check membership on requests. The client watches its own document and exits the admin navigator on a server-confirmed change. A previously viewed screen may remain visible offline until reconnect. Sign out and secure the device when transferring staff duties. Protect Firebase project IAM access and administrator credentials separately.
7. Only active membership permits administrative decisions or protects an account from new restrictions. A legacy verification claim grants no review access. Never install service keys in the application.

## Storage and security

| Path | Data and authorization |
| --- | --- |
| administrators/{uid} | Trusted membership. Individual self-read only. No client writes, even by admins. |
| users/{uid} | Existing user profile and verificationStatus. Admin reads for management. Vet-only clinicDisabled and auditId are protected against self-editing. Only existing constrained user profile changes remain available. |
| verificationRequests/{uid} | Existing private license pair and decision fields. The owner sees their own request. Staff review the same document. The app rechecks profile updatedAt and request submittedAt in the transaction to reject stale reviews. |
| restrictions/{uid} | Owner-readable current restriction, admin-only writes. Includes uid, adminId, reason, startedAt, days, expiresAt, status and auditId. Owner cannot change or remove it. |
| moderationAudit/{id} | Create-only for authorized staff, admin-only reads. adminId, subjectId, targetId, action, reason and server at timestamp, plus duration and expiry for restrictions. Account history filters by subjectId. Report targets identify the parent and reporter. New report reviews include kind (communityPosts or sos). Every new entry must link to a matching operation in the same commit. Standalone entries are denied. |
| communityPosts/{id}/reports/{uid} and sos/{id}/flags/{uid} | Existing reporter records. Review changes only status, reviewedAt and auditId. Collection-group reads are admin-only. Keep the collection names reports and flags reserved for moderation. The original creator protections remain. |
| communityEvidence/{id}/items/{uid} | A report in the updated app also atomically saves an exact post snapshot. Creation is bound to the new report and actual post. Only administrators can get it. The reporter cannot read it back or modify it. Older reports may lack snapshots. |
| hiddenCommunity/{id} and postRestores/{id} | Admin-only archive and restoration receipt. Hiding atomically moves the post out of the public collection. Direct gets return no public document, child reads are blocked and the ID cannot be reused. Restoration returns exactly the archived document and preserves existing likes and comments. |
| sos/{id} | A hidden case keeps its ID, priorStatus, owner, evidence and offers. Public discovery only queries active/in_progress. The owner can still resolve or soft-delete a hidden case. A restored resolved case remains resolved. Offers, helper results and private comments are never rewritten by moderation. |
| badgeBlocks/{uid} | Authenticated get of a boolean only. Existing verified Community badges are suppressed on revocation or clinic disablement. |
| publicClinics/{uid}, veterinaryAppointments and clinicSlots | Existing public projection, participant-only booking data and deterministic locks. Admin eligibility changes update the directory in the same transaction. No admin read grant for customer bookings, pets, medical records or private contact settings. |

### Decision behavior

- Statistics refreshes on focus or manual refresh with six server count aggregations. Total users counts users documents, not Auth-only accounts. No continuous admin collection listeners. Management lists use ten-row server cursor pages plus one look-ahead row. Name searches use case-sensitive prefix matching. Clinic availability and searched restriction status are checked per page. A sparse page can be empty with a next page. Use the unsearched restricted filter to page directly by expiry.
- Approve/reject applies to pending requests. Rejection, revocation, restriction, disablement and hiding require nonblank reasons of at most 500 characters. Corrected resubmission follows the existing license workflow. Previous decisions remain in account history. Revocation introduces revoked on the existing status fields. A revoked veterinarian keeps professional navigation, cannot self-resubmit as a shortcut and can be restored by staff.
- Disabling a clinic controls publication and new bookings separately from legal verification. A disabled verified professional retains verified status but the clinic disappears and applicable badges are suppressed. Restoring verification does not re-enable a separately disabled clinic. Re-enabling still requires a verified complete clinic. An admin may manage an older verified account without inventing license numbers.
- Firestore validates appointment creation with the private after-state of the veterinarian, public projection and corresponding slot. Concurrent booking may commit just before disablement. That appointment is valid and stays in history. Once the disablement commits no new booking can succeed. Existing accepted appointments can be completed or cancelled. A revoked vet cannot accept pending requests but can reject them. Owners can cancel and see history.
- The restriction guard checks before publishing and shows an Arabic reason and end time. Rules independently enforce access using request.time. Fixed periods use 1, 7 or 30 days. Server time stamps the start. Rules limit client expiry skew to two minutes. Indefinite uses days 0 and a 9999-12-31 UTC sentinel for one indexed active-range query. Lifting records a server end time. No job is needed. Past restrictions can still have stored status active until replaced, but rules, dashboard and UI check the deadline. Keep device clocks automatic for accurate display.
- Restrictions block creating or editing posts/comments, adding likes, new SOS cases and offers, new adoption listings/applications including resubmission, new Lost & Found cases and both abuse report types. They do not prevent login, reads, pets, health tasks, booking, prior case management, withdrawal, cancellation or deletion of owned Community content. Reports never apply a penalty automatically.
- Review a report and moderate the content separately. The queue displays the parent ID to link related reports. Inspect the report, decide whether to hide or restore, optionally open the owner for restriction, then dismiss or resolve the report. Reviewed reports remain accessible. Every in-app decision writes a fresh audit document in the same transaction. Admin actions require a matching audit where state changes. Staff cannot edit or delete audit records. This is not a cryptographic log against a compromised administrator or Console operator.
- Public Cloudinary URLs already downloaded or shared cannot be recalled by hiding a Firestore post. Snapshots preserve image references, not a separate copy of image bytes. Private evidence and audit records consume Spark storage. Decide retention with the project owner. Existing content and decisions from before integration are not backfilled.

## Indexes

Use [firestore.indexes.json](../firestore.indexes.json) as the exact source. It declares 12 composites and two single-field overrides. For manual setup select Firestore Database → Indexes → Composite → Create index and enter each pair or triple in the specified order. Unless noted, use Collection scope and ascending order.

- users uses specialty, specialty + verificationStatus, or specialty + clinicDisabled followed by name or clinic.name. Two more use verificationStatus or accountType followed by name.
- verificationRequests uses status then updatedAt descending.
- moderationAudit uses subjectId then at descending.
- reports and flags each use **Collection group** scope with status then createdAt descending.
- Under Single field, enable ascending collection-group indexing for status in reports and flags. Retain existing collection indexing. This supports the dashboard's count queries. Keep default single-field indexes enabled. The emulator does not guarantee deployed index availability. Compare with any independently managed indexes before rollout.

## Automated verification

Run in the project root, with a clean local emulator. Do not run the tests against non-demo services.

```sh
node --test tests/*.test.mjs
FIRESTORE_EMULATOR_HOST=127.0.0.1:8080 node --test tests/*.emulator.mjs
npx expo lint
npx tsc --noEmit
npx expo export --platform android --output-dir /tmp/rifq-admin-android
npx expo export --platform ios --output-dir /tmp/rifq-admin-ios
```

The Admin tests load the same complete rules into a unique localhost demo project namespace to prevent fixture posts interfering with concurrent Community cursor tests. Other suites use demo-rifq. Tests use synthetic profiles, mock Auth tokens and local privileged fixtures. No cloud access is needed. The actual verification run used the local standalone Firestore emulator on port 18087. The device Auth emulator workflow and real Cloudinary uploads still need manual testing.

## Manual acceptance checklist

Use four separate test sessions when possible. M is a dedicated staff member, V a registered veterinarian and A and B two personal accounts. Use invented licenses, test locations, fake numbers and non-sensitive images. Repeat key screens on iOS and Android.

### Login and administration

- [ ] Create M by trusted provisioning. Log in through the regular screen. Confirm only the four Admin tabs appear, no admin registration exists, and Account signs out. Remove and restore membership from the trusted environment. Verify an open client loses access. Check fresh login, restart and switching identities.
- [ ] A and B land on personal Home. V lands on the approved veterinarian Home, including while unverified or revoked. Confirm ordinary users cannot access moderation records. Check Arabic RTL placement, safe areas, small displays, scrolling, keyboard dismissal, back navigation, loading, retries and offline errors.
- [ ] Compare the six dashboard counts with test data. Test shortcuts and refresh. Populate more than ten test accounts and requests. Check first/next/previous pages, empty search and prefix search, personal/professional/verified/restricted filters, clinic and doctor search, disabled/available/unavailable filters and user history.
- [ ] V completes clinic management and submits both license numbers. Reject blank and duplicate submissions. M rejects with a required reason. Check the reason on V. Correct one number and resubmit. Try approving a stale screen, refresh and approve the current request. Verify V's badge, eligible directory entry, and retained decisions. Check incomplete V remains unpublished.
- [ ] M applies each duration to A. Try blank reasons, manual early lift and a second decision from a stale screen. Check immutable history, administrator identity, reason and time. In an isolated emulator simulate past expiry using a trusted fixture or run the expiry test. Check access resumes without altering the active field. Never adjust live data to simulate time.
- [ ] While restricted A can sign in and browse but receives an Arabic reason and expiry for publishing, commenting, editing, liking, offering help, applying, new cases and abuse reporting. Remove a prior like, delete an owned post/comment, withdraw a prior offer, cancel an adoption application and close existing cases. Verify B remains unaffected.

### Community and SOS

- [ ] Create text-only, photo-only and mixed posts, edit retained images, remove one, reorder by reselection and swipe through five images. Test cancelled selection, errors, loading, retry and more than twelve posts. Compare likes, edits, comment ownership, duplicates and deletions on both sessions.
- [ ] Enable and disable optional Community WhatsApp sharing. Confirm the button updates for B, hidden numbers remain private and disabled contact cannot be opened through stale UI. Test verified and unverified badges.
- [ ] B reports A's post twice. No automatic hiding or account penalty. Edit the post and compare its current and reported versions as M. Hide it and confirm it vanishes from both feeds and cannot be recreated under the same ID. Restore and confirm comments and likes. Check dismissal, resolution and repeated reports from different accounts using the same target ID. Test a deleted post with retained evidence.
- [ ] A submits an SOS. B offers assistance and flags it. Check false, misleading, incorrect-location, abuse and other reasons on separate fixtures. M reviews the original case and dismisses a flag. Check no automatic ratings change. Hide an open case, verify removal from discovery and nearby emergencies, then close as A with an existing helper. Restore and check the case stays resolved.
- [ ] On separate reports verify helper withdrawal, owner closure, confirmation-only veterinarian assistance, personal helper ratings/comments, and existing rescuer reliability behavior. Verify no veterinarian star input or Helper Reliability section returns.

### Veterinary appointments and regressions

- [ ] Test V's working days, services, map, WhatsApp, photo, clinic search, location denial and a closed clinic offering future times. Confirm the half-hour grid, Amman date boundaries and the rolling 30-day window.
- [ ] A selects a pet. B books without one. Race for one slot. Verify one pending booking, one lock, an Arabic conflict message and refreshed availability. Reject and rebook, cancel by both roles, then accept a separate booking and check Home statistics, management calendar and personal history.
- [ ] M disables V's clinic during another booking attempt. Confirm the directory and new requests stop, existing history survives and edits by V cannot republish it. Re-enable, revoke, restore and test independent disablement. Review all audit events. Confirm previous accepted visits can be completed after start and expired requests cannot be accepted.
- [ ] A remains able to book while restricted. Verify one accepted pet task, no task for pending or petless visits, removal on cancellation/completion and preserved snapshots after pet deletion. Check vaccinations, medical follow-ups, manual appointments, pet edits and deletion. Confirm M and V cannot open A's private medical records.
- [ ] Recheck account creation, name edits, logout, registration recovery, password reset in a test environment, adoption listing edits, owner approval, cancellation, Lost & Found search and closure, and existing image handling. Use the [veterinary checklist](veterinary-booking.md) and [Community checklist](community.md) for additional cases.

## File inventory

Added `src/navigation/AdminNavigator.js`, `src/features/admin/components/{Membership,AdminUI}.js`, `src/features/admin/screens/{AdminLists,AdminDetails}.js`, `src/features/admin/services/{moderation,queries,checkPublishing}.js`, `tests/admin.test.mjs`, `tests/admin.emulator.mjs`, `firestore.indexes.json` and this guide.

Updated `docs/firestore.rules`, `firebase.json`, `src/config/firebase.js` and `src/navigation/AppNavigator.js`. Changes under `src/features/` are limited to the following files.

- `auth/utils/registration.js`, `verification/services/useRejectionReason.js`, `verification/utils/verification.js`
- `veterinarian/components/VeterinarianAccountView.js`, `veterinarian/screens/{ClinicManagementScreen,VerificationScreen}.js`, `veterinarian/utils/clinic.js`
- `appointments/components/AppointmentCard.js`, `appointments/services/useAppointments.js`
- `community/components/AuthorName.js`, `community/services/{communityService,communityWrites}.js`
- `sos/context/SOSContext.js`, `sos/components/ReportActions.js`, `lostFound/context/LostFoundContext.js`, `adoption/context/AdoptionContext.js`

## References

[Firebase Auth user management](https://firebase.google.com/docs/auth/web/manage-users), [local Auth emulator](https://firebase.google.com/docs/emulator-suite/connect_auth), [local Firestore emulator](https://firebase.google.com/docs/emulator-suite/connect_firestore), [atomic rules checks](https://firebase.google.com/docs/firestore/manage-data/transactions#data_validation_for_atomic_operations), [query permissions](https://firebase.google.com/docs/firestore/security/rules-query), [aggregation queries](https://firebase.google.com/docs/firestore/query-data/aggregation-queries) and [Firestore indexing](https://firebase.google.com/docs/firestore/query-data/indexing).
