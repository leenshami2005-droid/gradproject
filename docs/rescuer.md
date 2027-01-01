# RIFQ animal rescue and dangerous reports

## Scope and recovery

This change extends the existing professional specialty `rescuer`. It uses the installed React Navigation tabs and stacks, Firebase Auth, Firestore and the existing unsigned Cloudinary photo uploader. It adds no dependency, backend, storage bucket, scheduled job or dashboard. All work remains local on `helper-reliability`.

The pre-change archive is `.local-backups/pre-rescuer-20261226-215605.tar.gz`. It contains tracked and non-ignored untracked project files, including the previous uncommitted Admin, Community and booking work. Ignored secrets, dependencies and Git metadata stay outside the archive. To compare or recover files, extract into a new empty directory, then inspect the differences before copying individual files.

```sh
recovery=$(mktemp -d)
tar -xzf .local-backups/pre-rescuer-20261226-215605.tar.gz -C "$recovery"
echo "$recovery"
```

## Registration and review

1. Choose a professional account and منقذ حيوانات. Complete the existing Auth registration. The Home and Account action استكمال التسجيل المهني opens the private second step. Members can still access ordinary SOS and Community before verification.
2. Provide full name, WhatsApp, experience in whole years, one or more specialties and a qualification reference. Organization is optional. Use an issuing body and reference number. No supporting document is uploaded or saved in the registration draft.
3. Submission combines the private request, profile status and badge block. Unverified, rejected and verified applicants can submit. A verified edit immediately resets all approved categories. Pending applications cannot be overwritten, and revoked accounts require an administrator.
4. An active administrator opens التوثيق or the member review, checks the evidence manually with its issuer, and selects only supported categories. Approval starts with no permissions selected. An empty selection grants professional verification alone. Rejection and revocation require a reason. Restoration requires a fresh explicit selection. The application, profile, badge state and audit entry change together.
5. Professional name and experience come from the reviewed application. The original identity name remains the Community display name. Community contact preferences are separate from case contact consent.

## Navigation and case lifecycle

- Rescuers have الرئيسية، المجتمع، حسابي. Home shows confirmed SOS assists, current assignments, reported safe outcomes and existing reliability. Switch between SOS and dangerous cases. حالاتـي includes ongoing tasks, completed outcomes, releases and SOS confirmation receipts. The legacy baseline contributes to totals but has no individual receipt details.
- Personal Home → الإبلاغ عن حيوان خطر includes safety guidance, the existing picker with manual map selection, optional photo, general neighborhood, description, precise address and WhatsApp. The dial action uses Jordan's [Public Security Directorate emergency number 911](https://www.psd.gov.jo/media/m0zb4o2g/operations-and-control-directorate-brochure-1.pdf#page=2). RIFQ cannot guarantee an emergency response.
- حسابي → بلاغاتي separates SOS and dangerous reports. Owners can cancel active cases, follow an assignment, contact the current professional and see the outcome as reported by that rescuer.
- Active → in_progress uses a transaction and one new assignment. Losing clients lose access to the active listing. Open حالاتي to view exact details, WhatsApp and maps. Release requires a reason, closes the assignment and returns the report to active. The first acceptance time survives every release. Cancellation and resolution are final.
- Revocation, pending re-review, restriction and hiding cut off private access and completion. A former eligible assignee can release using their assignment record without reading the private case. Administrators can release a stalled case for another eligible rescuer to accept. Hiding and restoring preserve operational status. Admin Home and Reports both link to البلاغات الخطرة with report details and assignment history.

## Firestore and privacy

[Combined rules](firestore.rules) validate keys, server times, field limits, identity, state transitions, consented contact snapshots and reciprocal writes. Administrators use the existing protected membership and audit system. The legacy vet reviewer claim cannot read rescuer evidence.

| Path | Contents and access |
| --- | --- |
| users/{uid} | Existing account type, specialty and paired verification status. |
| verificationRequests/{uid} | Applicant and administrators only for rescuers. Evidence, years, organization, professional phone, requested specialties and the approved subset. |
| badgeBlocks/{uid} | Community badge suppression during review or withdrawal. Applicants cannot unblock themselves. |
| dangerReports/{id} | Owner UID, category, general area, text, coarse grid cells, hidden, status, timestamps and assignment pointers. Owner and admins can read. Eligible unrestricted rescuers see visible matching active reports and their own current matching cases. |
| dangerReports/{id}/private/details | Immutable precise coordinates, address, reporter phone and optional image reference. Only owner, admins and the current eligible assignee while visible and in progress. |
| dangerAssignments/{id} | One record per acceptance with reportId, category, rescuerId, reviewed name, phone, years and organization. Readable by that rescuer and admins. The owner can get only the current or final linked record. Release removes the link. Terminal records are immutable. |
| moderationAudit/{id} | Protected existing review and restriction actions plus hideDanger, restoreDanger and releaseDanger. |
| helperStats/{uid}/results/{key} | Existing SOS receipts, read only from this feature. Dangerous cases create no rating or helper statistics writes. |

Discovery uses equality on status and hidden, plus category IN the approved list. There is no broad rescuer feed read. Owner and assignment history queries constrain ownerId, rescuerId or reportId respectively. The nearest-first sort uses Haversine distance to the center of a 0.02 degree grid cell. Without location permission, newest comes first. Queries use automatic field indexes and equality index merging. The existing verification status and updatedAt index remains in [the index file](../firestore.indexes.json). No new composite index was added. The emulator tests query authorization but cannot validate hosted index availability. See [Firestore indexing](https://firebase.google.com/docs/firestore/query-data/index-overview).

## Future measurements

Count reports once by document ID. Keep hidden as a separate moderation dimension. Use createdAt and non-null firstAcceptedAt for the share receiving a response and the mean wait among answered reports. Acceptance does not establish arrival. Count distinct rescuerId values across assignments for participation. Each assignment has acceptedAt. A release records endedAt and reason. The final linked resolved assignment records endedAt, outcome, notes, successful and referred. Only safe sets successful. Only referred sets referred. Missing, gone, unable, falseReport and other are unsuccessful. No independent confirmation is implied. Track cancelledAt separately, and active and in_progress as unresolved. There is no administrative success shortcut.

## Isolated Expo Go test

Use Node 24, a compatible Java runtime and Firebase CLI. The default app configuration targets the existing hosted project. Always opt into local mode for these checks.

```sh
cd /Users/altibbi/Desktop/gradproject
firebase emulators:start --only auth,firestore --project demo-rifq
```

Create the local administrator using [Admin setup step 2](admin.md#start-safely-with-local-firebase). Use a second terminal in the project directory.

```sh
EXPO_PUBLIC_RIFQ_LOCAL=1 npx expo start --go --clear
```

Open SDK 58 Expo Go in the iOS simulator. For an Android emulator or USB device, run both commands below before opening the app. Use separate sessions for races.

```sh
adb reverse tcp:9099 tcp:9099
adb reverse tcp:8080 tcp:8080
```

Use fake contact data. Local mode isolates Firebase only. Skip uploading during isolated tests. Cloudinary uses a real public preset. Do not call emergency services during testing. Maps and WhatsApp open external apps.

### Manual acceptance checklist

- [ ] Register a personal owner, two rescuers and a third rescuer with an unrelated specialty. Check all tabs, RTL wrapping, keyboard, scrolling, back navigation, logout and account switching on both platforms.
- [ ] Try blank fields, Arabic digits, malformed phone, multiple specialties, duplicate submission, rejection with feedback, correction and approval of a subset. Confirm a verified applicant without approved categories sees no dangerous cases.
- [ ] Edit verified qualifications. Check pending status, badge suppression, loss of discovery and fresh admin approval. Revoke and restore with a different subset.
- [ ] Submit without a photo with GPS denied, select the map manually and enter the address. Check safety text and 911 label without dialing. Separately test a harmless image only with a permitted test preset. Verify image failure fallback.
- [ ] Check My Reports, distance ordering with GPS, unrelated specialty exclusion and absence from public SOS and Community. Cancel an unassigned case.
- [ ] Race two matching verified rescuers. Verify one winner, owner professional details and private maps and contact only during the appropriate assignment. Test reason-required release, new acceptance and original firstAcceptedAt.
- [ ] Restrict or revoke during assignment. Check privacy, release, audit history and a fresh acceptance. Hide an assigned case, release as admin, verify it stays hidden until restored.
- [ ] Try missing outcome, safe resolution, referral and false report on separate cases. Compare assignment history, counts and reporter text. Confirm no duplicate completion or extra SOS stars.
- [ ] Smoke-test SOS offers and confirmations, Community contact privacy and moderation, vet verification, clinic booking races and appointment management, Adoption, Lost & Found, pets and health records.

## Automated verification and limitations

Run against disposable emulator data only. Use separate fresh instances for repeated full runs.

```sh
node --test tests/*.test.mjs
FIRESTORE_EMULATOR_HOST=127.0.0.1:8080 node --test tests/*.emulator.mjs
npx expo lint
npx tsc --noEmit
npx expo export --platform android --output-dir /tmp/rifq-check-android
npx expo export --platform ios --output-dir /tmp/rifq-check-ios
git diff --check
```

The app uses live collection reads while screens are focused. Growth in report volume will increase Spark reads and memory use. No background dispatcher automatically releases assignments. Private Firestore checks cannot recall information already seen, protect a shared Cloudinary URL or detect every personal detail typed into free text. The general area and description reject digits. Avoid names, landmarks identifying a home and personal data. Hardware, external actions, live uploads and hosted deployment remain untested.

## Inventory relative to the pre-rescuer backup

### Created

- `docs/rescuer.md`
- `src/features/rescuer/Controls.js`
- `src/features/rescuer/Danger.js`
- `src/features/rescuer/Profile.js`
- `src/features/rescuer/Screens.js`
- `src/features/rescuer/cases.js`
- `src/navigation/RescuerNavigator.js`
- `tests/rescuer.emulator.mjs`
- `tests/rescuer.test.mjs`

### Modified

- `docs/firestore.rules`
- `src/features/account/screens/AccountScreen.js`
- `src/features/admin/screens/AdminDetails.js`
- `src/features/admin/screens/AdminLists.js`
- `src/features/admin/services/moderation.js`
- `src/features/admin/services/queries.js`
- `src/features/auth/screens/SignupScreen.js`
- `src/features/home/components/Services.js`
- `src/features/services/screens/AnimalReportScreen.js`
- `src/features/sos/screens/MyReportsScreen.js`
- `src/features/veterinarian/components/NearbyEmergencies.js`
- `src/navigation/AdminNavigator.js`
- `src/navigation/AppNavigator.js`
