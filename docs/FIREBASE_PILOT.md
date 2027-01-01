# RIFQ Firebase pilot

This is a separate simulated community. Use Node 24. The pilot shows رفق · بيئة اختبار ببيانات محاكاة. The normal publisher and JSON demo are separate. No Cloud Functions, scheduler in Google Cloud, or billing upgrade is required. A trusted external process is required to aggregate private evidence. Never ship Admin credentials in Expo.

## Data and ownership

[scripts/pilot/data.mjs](../scripts/pilot/data.mjs) anchors about 120 days of activity to first seed. The hosted seed creates 189 source documents plus private state and derived snapshots. The local seed adds a dedicated administrator. The hosted operator already exists in Auth and administrators, outside the 20 user profiles.

| Records | Seed |
| --- | --- |
| users | 14 personal, 3 veterinarians, 3 rescuers |
| verificationRequests | one verified, pending and rejected per profession |
| publicClinics, badgeBlocks, moderationAudit | 1 clinic, 4 blocks, 4 decisions |
| pets, vaccinations, medicalRecords | 8 pets, 3 vaccinations, 2 records |
| sos | 15 reports, 8 successful, 3 closed without rescue, 2 unknown, 2 open |
| offers, closure receipts, sosClosures, helper results, flags | 16 offers, 9 receipt and closure pairs, 12 results, 1 pending flag |
| lostFoundReports | 2 active, 4 closed including a linked pair and another reunion |
| adoptionListings, internal inboxes, adoptionRequests | 3 adopted, 1 reserved, 3 available, 6 inboxes, 4 accepted requests, 1 pending, 1 rejected |
| veterinaryAppointments, clinic slots | 7 completed, 2 accepted, 1 each pending, rejected and cancelled, 10 slots |
| communityPosts, likes, comments, reports | 7 posts, 18 likes, 6 comments, 1 pending complaint |

The private file at `~/.rifq-pilot/<project>/credentials.json` contains name, email, password, UID, profession, verification, activity paths and demonstration scenario. Protect this directory. Never share it or add it to the repository. Local review.json bootstraps the first publication. Once published, pilotState/review in Firestore is authoritative.

## Local rehearsal

Use an empty disposable emulator and the Java environment in SOCIAL_IMPACT_MEASUREMENT.md. In one terminal run

```sh
npx --yes firebase-tools@16.0.1 emulators:start --only auth,firestore --project demo-rifq-pilot
```

In another terminal run

```sh
export FIREBASE_AUTH_EMULATOR_HOST=127.0.0.1:9099 FIRESTORE_EMULATOR_HOST=127.0.0.1:8080
sh scripts/pilot/operator.sh local demo-rifq-pilot seed
sh scripts/pilot/operator.sh local demo-rifq-pilot verify
sh scripts/pilot/operator.sh local demo-rifq-pilot watch
```

Use `exercise --disposable` instead of watch for the automated mutating scenario. Stop the disposable emulators afterward. For an untouched seed, stop publishers and sign out users before running `sh scripts/pilot/operator.sh local demo-rifq-pilot cleanup --remove=RUN_ID`. Use the run value from credentials.json. Cleanup checks identity claims, manifest, document versions and unexpected paths. It refuses edited data. Firestore and Auth deletions cannot be atomic across services. Retain the manifest for recovery. Reusing it preserves the original dates and credentials.

Use `EXPO_PUBLIC_RIFQ_PILOT=local EXPO_PUBLIC_RIFQ_LOCAL=1 npx expo start --go --clear` for a loopback simulator. Use hosted mode for the iPhone.

## Hosted setup after explicit approval only

1. Create an isolated Spark project named rifq-pilot-... with Email/Password Auth, a web app and Firestore Standard in native mode. Deploy the repository rules and indexes only to that project with `npx firebase-tools@16.0.1 deploy --only firestore:rules,firestore:indexes --project "$PROJECT"`. Wait for indexes. Create a dedicated operator in Auth and administrators/UID with active set to true. Leave all other collections empty.
2. In a clean terminal set PROJECT, RIFQ_PILOT_ADMIN_UID and GOOGLE_APPLICATION_CREDENTIALS pointing to the pilot-only provisioning key outside the checkout. Unset emulator hosts and FIREBASE_CONFIG. After approval run

```sh
export RIFQ_APPROVED_PILOT="$PROJECT"
sh scripts/pilot/operator.sh hosted "$PROJECT" seed
# Only for an untouched seed, after separate removal approval
# sh scripts/pilot/operator.sh hosted "$PROJECT" cleanup --remove=RUN_ID
```

3. Set EXPO_PUBLIC_RIFQ_PILOT=hosted and the web app values EXPO_PUBLIC_PILOT_PROJECT_ID, EXPO_PUBLIC_PILOT_API_KEY and EXPO_PUBLIC_PILOT_APP_ID in .env.local. Remove EXPO_PUBLIC_RIFQ_LOCAL, EXPO_PUBLIC_RIFQ_EMULATOR_HOST and EXPO_PUBLIC_IMPACT_DEMO. Run `npx expo start --go --lan --clear` and scan with a compatible Expo Go. Confirm the simulation banner before signing in. To return to the regular project remove all pilot and emulator variables and restart Metro. Only use EXPO_PUBLIC_IMPACT_DEMO=1 separately in development.
4. After approval to publish the workflow on the protected default branch, configure GitHub Actions with Google Workload Identity Federation restricted to that repository, workflow and branch. Allow the federated principal to impersonate a dedicated pilot-only service account with roles/datastore.user. It requires no Auth administration. Set repository variables PILOT_PROVIDER (full provider resource), PILOT_SERVICE_ACCOUNT (email), PILOT_PROJECT and PILOT_RUN (manifest run ID). Set PILOT_ENABLED=true last. Protect changes to all executable code. Check Actions minutes and spending limits first. Disable the variable after the pilot and cancel any running job.

## Automatic updates and demonstration

Pilot impact runs hourly at minute 17 UTC, subject to Actions scheduling delays. Run workflow manually once for a 45-minute live demonstration. No laptop publisher is needed. A transaction rebuilds from source documents and writes changed snapshots only. Live mode batches changes after 1.5 seconds of quiet. A full rebuild scans all relevant collections and previous snapshots. Monitor reads and writes, especially during repeated changes. Scheduled refresh catches time-based restriction expiry. A stopped publisher leaves the last published values visible. The displayed date is the last changed snapshot date.

1. Compare Admin all-time totals with أثرنا معاً. Expect 8 rescues, 7 completed appointments, 3 adoptions, 2 reunions, 6 distinct helpers and 12 contributions. 12 of 15 reports received offers, averaging 13 minutes 25 seconds to the first offer. Try shorter Jordan-calendar ranges. Operational counts stay global.
2. Sign in as Sara and create an SOS. Switch to Omar and offer help. Verify report and response counts. Sara closes it as rescued and confirms Omar. His rescue count stays at 3 until review.
3. An independent trusted operator checks the case and every listed helper against evidence. In the pilot Firestore console inspect pilotState/review.candidates. Set approve to a Firestore array of strings such as ["sos","REPORT_ID"]. Only approve when all listed helpers qualify. The worker consumes the field transactionally and resets it to null. Check Omar reaches 4, and public and admin rescues reach 9. App accounts including administrators cannot access this document. Invalid decisions fail closed. Clear a bad approve field and restart a failed live session.
4. Complete Sara and Yazan’s reserved adoption and approve ["adoption","LISTING_ID"]. Close Ali’s pepper report as reunited and approve ["reunion","pepper"]. Include any linked found ID in the same array to count one reunion. Confirm personal totals for the relevant parties.
5. As the verified vet complete Dana’s past accepted booking. Care increases automatically. Check a pending professional, posts, likes and the two moderation queues. Dangerous-animal reports never enter the impact calculation.

The shared compiler validates dates, distinct participants, accepted requests, helper results and reviewed outcomes. Private member credit is limited to assistance, successful rescue participation, adoption and reunion. Care is a community service count. The charts contain no growth arrows or previous-period percentage comparisons. The percentage measures response coverage. See [measurement details](SOCIAL_IMPACT_MEASUREMENT.md).
