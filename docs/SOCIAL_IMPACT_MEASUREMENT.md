# Social impact in RIFQ

For Firebase pilot mode, use the [pilot setup and demonstration guide](FIREBASE_PILOT.md). The regular publisher instructions below apply outside that mode.
## Graduation discussion

RIFQ separates app activity from evidence of change. A post may draw attention, an offer shows responsiveness, and a confirmed contribution records actual help. Rescue and reunion totals require evidence of the outcome. A completed veterinary booking indicates access to care. It cannot tell us whether the animal recovered. The same animal may benefit several times, so the trend counts events. RIFQ does not claim that the app caused every outcome.

## Screens and implementation

The React Navigation main tabs are الرئيسية, المنشورات and حسابي from physical right to left. The right-hand paw menu opens أثرنا معاً on the signed-in stack with a back action. SOS stays in Home. The personal panel remains in the regular account view. Administrators have Dashboard, Statistics, Review and AdminAccount. Statistics contains the six operational counts and social impact sections with subtle scroll fades. Operational counts remain independent of impact date filters. Home opens الشكاوى via the Reports stack route. Dangerous-animal reports are outside this measurement system.

For real community data, Snapshot reads one server document on focus, explicit retry or admin refresh. While Account is focused it listens to the signed-in user’s published document in both modes. Missing documents show insufficient data. Network and permissions failures offer retry. A published zero is a measured count. A dash indicates an undefined ratio or mean. ImpactScreen measures the available safe area after the back control and source label. Its four chapters scroll freely, with a 540-point minimum for short displays. Animated scroll offset blends background layers and fades each section. Chapters start once they occupy roughly a third of the viewport. Progress pauses offscreen and resumes on return. Leaving unmounts the story so reopening replays it. Counters and chart geometry share a 1.35-second clock per section. The line draws along its measured path. Admin sections use their own visibility thresholds and a paint-only fade. Motion preference changes and animation frame cleanup are handled on unmount. Reduced motion bypasses transitions. Scrolling, filtering and animation never query Firestore.

## Editing the graduation demonstration

Edit [src/features/impact/demoData.json](../src/features/impact/demoData.json). This is the only community demo dataset. It contains fictional records and no Firebase IDs. Keep real accounts, contact details and review decisions out of it.

Start Metro from the project root. Enable Fast Refresh in Expo Go. The flag is development-only. Changing the flag requires a new Metro session. Saving the JSON does not.

```sh
EXPO_PUBLIC_IMPACT_DEMO=1 npx expo start --go --lan --port 8081 --clear
```

Use your existing account. Admin Statistics and أثرنا معاً show بيانات تجريبية للعرض. The operational admin counts and أثري في رفق still use Firebase. Demo records never reach the publisher. To use real community statistics again, restart with `EXPO_PUBLIC_IMPACT_DEMO=0`.

### Record fields

| Field | Meaning |
|---|---|
| `referenceDate` | Last day of the sample calendar. Use ISO dates in YYYY-MM-DD format. All dates move together so this date appears as today in Amman. For example, a date five days earlier stays five days before today. |
| `id` | Stable, descriptive ID unique within its list. Give each new activity its own ID. Identical copies count once. Conflicting duplicates show a validation error. |
| `sos[].createdDate` | Day the emergency report was opened. Determines its response cohort. |
| `firstResponseMinutes` | Whole minutes to the first valid offer. Zero is immediate. Use JSON null for no offer. Unanswered reports stay in the rate denominator and are excluded from the average. |
| `confirmedHelperIds` | Approved volunteers for this closed case. Reuse the same fictional ID across cases. Repeated IDs within one case count once. Use an empty list for unanswered or open cases. An offer alone does not confirm help. |
| `closedDate` | ISO closure date on or after creation, or null while open. Drives the closure, rescue and participation filters. |
| `outcome` | One of `open`, `rescued`, `unsuccessful`. Only `rescued` represents verified success. The same field controls both the rescue total and the creation-cohort chart. |
| `adoptions` | One placement per record. Status is `adopted`, `pending` or `cancelled`. Only adopted counts. |
| `lostPets` | One pet incident per record, combining linked reports. Status is `reunited`, `missing` or `not_found`. Only reunited counts. |
| `appointments` | One booking per record. Status is `completed`, `scheduled` or `cancelled`. Only completed counts. |
| `date` | Day of the listed status in the last three lists. For a positive result use the actual completion day. |

Keep dates at or before `referenceDate`. When adding a later activity advance the reference date too. Preserve JSON commas, brackets and double quotes. A malformed file can trigger the Metro error overlay. Correct it and save. The converter rejects impossible timelines and inconsistent helper confirmations.

### Live example

1. In الإحصائيات select كل الوقت. Find `park-pigeon` in the JSON file.
2. Change just its `outcome` from `"unsuccessful"` to `"rescued"` and save. The confirmed rescue count and final cumulative value each rise by one. The report count, response percentage and helper count stay unchanged. Check the same total on أثرنا معاً. The report also falls in the last seven days.
3. Change its `firstResponseMinutes` from 10 to 16. The average rises by six minutes divided by the number of answered reports. Add `"demo-volunteer"` beside `"omar"` to add a distinct helper. Repeating that same volunteer on another case adds a contribution without adding another distinct helper.
4. Undo the edits and save. No app restart or data publication is required. Compare the public summary to the admin all-time range, since a shorter admin range intentionally limits the results.

`DemoSnapshot.js` imports the JSON at a React Fast Refresh boundary. `demo.js` translates the records to dated events. Both surfaces use `metrics.js` through `measure` and `publicSummary`. The emergency chart uses green for created reports, terracotta for reports with offers and gold for confirmed rescues. Each group follows the reports created within its displayed dates through the latest update. The completion chart instead uses the day of each outcome.

## Measurement contract

scripts/impact-source.mjs normalizes the trusted snapshot. src/features/impact/metrics.js computes both summaries. Dates use Asia/Amman, inclusive start and end days. Rolling windows include today and the preceding 6, 29 or 89 local dates. Custom dates require YYYY-MM-DD through today. The visible as-of date identifies the last publication. Later events are unavailable until another publication.

* **Rescue** counts one reviewed sos document with status resolved, outcome rescued and a valid resolvedAt at or after creation. Use resolvedAt. Owner selection alone grants no credit. The closure UI also offers resolved (ended without confirmed rescue), unnecessary (help no longer needed) and other. The admin closure breakdown separates confirmed success, ended without confirmed rescue and unknown (missing, other or awaiting rescue review). A lack of confirmation cannot establish that an animal died. Undated closures cannot enter the dated breakdown.
* **Adoption** counts one reviewed adopted adoptionListings document by terminal server updatedAt. Its acceptedRequestId must identify an accepted adoptionRequests document for that listing and owner with a distinct applicant and decision no later than completion. Only the reserved-to-adopted path has this evidence. Available-to-adopted, pending, cancelled, rejected and unmatched listings earn nothing. Both parties receive one personal credit.
* **Reunion** counts one reviewed group of closed lostFoundReports with explicit reunited outcome and valid closedAt. Use the earliest confirmed closure in the group. The owner can also select unmatched or other. Neither earns credit. The current app has no authoritative animal identifier. The reviewer links all reports for one handover in a single array and verifies which reporters contributed. Each distinct owner in that group earns one credit. Repeated report IDs across or within groups abort publication. Leave unverified cases out. Physical duplicates with different IDs require human reconciliation.
* **Care** counts one veterinaryAppointments document per completed booking by completedAt. The booking must have distinct owner and veterinarian, acceptedAt no later than appointmentDateTime and completion at or after the appointment. Current booking rules require verified vet acceptance and completion by the assigned vet. No personal pet appointment subcollection is read. Exclude known invalid legacy records in the review file.
* **Eligible SOS** includes visible active, in_progress and resolved reports with owner and valid creation time. Omit hidden, deleted, cancelled, unnecessary and reviewer-excluded reports. A valid offer is a retained offers document keyed by a distinct non-owner helper with a supported assistance type and server creation time from report creation through closure, if dated. Exclude invalid/spam offers. Withdrawn offers are deleted in the existing workflow. The first retained valid offer may therefore change before closure.
* **Response rate** equals 100 times eligible reports with any valid offer divided by eligible reports. No reports means unavailable. **Average time** is the mean of earliest valid offer minus report creation in milliseconds across answered reports only, shown in minutes and seconds. No responses means unavailable. It measures an offer, not arrival. Both use report creation day. Grouped columns use up to five consecutive equal-width calendar buckets spanning the selected creation dates, labelled by inclusive start and end dates. All three series follow those same reports through publication, including later rescues. Recent cohorts have less follow-up.
* **Participation** uses closure day. A retained offer must have a matching immutable helperStats/{uid}/results/{key} from the owner's sosClosures/{key} binding and independent reviewer approval. One helper-report pair gives one contribution and one personal case. Count distinct helpers across those pairs in the period. Credit the helper with a personal rescue only if that report also qualifies as rescued. Offering or owning an SOS alone earns nothing. The existing reliability UI remains independent.
* **Trend** sums the four outcome types by completion day and accumulates within the selected range. Points are spaced by elapsed calendar days. Dates without events have no sample. Historical reports with no outcome stay unknown. Current state is re-evaluated on each publication, so deletion or moderation can revise totals.

## Trusted publication on Spark

No application client can write impact records, including admin clients. Publishing requires a trusted operator outside the app. No cloud trigger or paid service is required. An optional trusted workstation watcher can publish after a reviewer finalizes a change. Only the owner closure forms and their restricted transitions add optional outcome strings to existing documents. Old clients omitting outcome still work and cannot generate positive credit. Both use existing server timestamps. Apply docs/firestore.rules before using these changes outside the emulator. No additional composite indexes are needed.

Keep a **complete**, access-controlled JSON review file outside the repository. Verify outcomes independently against handover evidence, counterpart confirmation or case records. Resolve multiple reports of the same case and suspected spam before publication. Use actual document IDs in place of the illustrative names below. Empty approval lists remove previous approvals at the next rebuild. exclude takes complete relative paths for SOS, individual offers and bookings. Omit duplicate listings from adoptions. Group linked lost/found IDs together, including singleton arrays for independently confirmed single reports.

```json
{
  "project": "demo-rifq",
  "sos": { "reportId": { "rescued": true, "helpers": ["helperUid"] } },
  "adoptions": ["listingId"],
  "reunions": [["lostId", "foundId"]],
  "exclude": ["sos/duplicateId", "sos/reportId/offers/spamUid", "veterinaryAppointments/invalidId"]
}
```

Use rescued false to approve assistance without a successful rescue. Do not infer outcomes from generic closed status. Review the file before running even a dry run. The publisher reads private records using privileged Firestore REST, never from the device. It requests the same readTime throughout, pages by document name in groups of 100 and replaces all snapshots atomically with an existence/update-time precondition on impact/public. Concurrent publications against the same version cannot both commit. Rebuild after conflicts. No additive counters or client writes are involved.

* impact/public contains the four totals, response percentage, unique helper and contribution counts and cumulative trend, accessible by signed-in document get only.
* impact/admin contains dated facts with per-snapshot integer helper tokens for distinct counts. Only active administrators can get it. It omits source IDs, names, contacts, locations, comments and ratings.
* impactMembers/{uid} contains only the four personal totals for that user. Only that UID may get it. Obsolete snapshots are removed on rebuild. An absent document shows the user has no published contributions. A connection or permission failure shows a retry action.
* Each document has a JSON string payload and timestamp asOf. Listing is denied. These collections are exclusively owned by the publisher. Never put unrelated records there.

A full offline rebuild reads every source document, offers per report, result lookups for bound closures and prior member snapshots. Empty queries also incur reads. Budget Spark usage before running. Each publication writes two shared documents plus credited members and obsolete member deletions. The tool stops above 500 operations or 900,000 payload bytes per document. For larger populations plan a versioned sharded publisher before hitting those limits. Manual review, source validity, withdrawn offers, absence of permanent animal IDs and publication lag limit interpretation. No independent evidence can be inferred from two colluding users.

### Automatic personal updates after verification

The account listener accepts server-confirmed snapshots only. It detaches on blur or account change. It never falls back to sample records. An owner selecting a positive result alone cannot authorize credit.

The existing one-shot publisher is still available. For automatic updates keep the following watcher running on a trusted workstation. The example is for an isolated emulator, using a complete approved review file at `$review` as described below.

```sh
FIRESTORE_EMULATOR_HOST=127.0.0.1 node scripts/watch-impact.mjs "$review" --publish=demo-rifq
```

The watcher publishes immediately and then after each stable local review file replacement. Prepare drafts elsewhere. After the source records exist, independently verify the activity and atomically replace the watched file with the complete approved version. Removing prior approvals can revoke credits. Rebuilds run serially and reuse the publisher’s project guard, snapshot precondition and atomic write limits. The watcher polls only the local file. Each publication incurs the normal full rebuild cost.

A focused Account receives the new personal totals without navigation. Without a running watcher or explicit publication, Firestore source edits alone do not publish credits. After a source correction with no change in approvals, re-save the finalized review file. Stop with Ctrl+C. On validation, credential or publication errors, inspect the error, correct it and restart. Hosted use requires separate authorization, the same protected credentials as the one-shot publisher and a matching hosted project argument. No credentials belong in Expo or the demo dataset.

### Local publication test

With the isolated emulator running, use a private review file for the local records. An initial file can be created with empty lists. Demo mode does not use this file.

```sh
export FIRESTORE_EMULATOR_HOST=127.0.0.1:8080
review=$(mktemp)
echo '{"project":"demo-rifq","sos":{},"adoptions":[],"reunions":[],"exclude":[]}' > "$review"
node scripts/publish-impact.mjs "$review"
node scripts/publish-impact.mjs "$review" --publish=demo-rifq
```

For a future approved hosted publication, first review and deploy only the repository rules with the correct Firebase project selected. Unset FIRESTORE_EMULATOR_HOST, set IMPACT_PROJECT to the exact project ID and supply a short-lived privileged OAuth access token in IMPACT_TOKEN on the trusted workstation only. Never use EXPO_PUBLIC variables for credentials. Match the review project, run the Node tool with the review path alone, check the summarized counts and only then intentionally add --publish=PROJECT_ID. Never use demo data. No deployment or hosted publication is part of local testing.

## Expo Go on a physical phone

Use an SDK 58 compatible Expo Go, Node 24 and the same private Wi-Fi network. Run in the repository root in three terminals. The repository's [manual plan](MASTER_MANUAL_TEST_PLAN.md) sections 1–4 include the local admin provisioning commands and Wi-Fi troubleshooting.

Terminal A starts isolated Firebase with the JDK on this Mac.

```sh
export JAVA_HOME="$HOME/Applications/PhpStorm.app/Contents/jbr/Contents/Home"
export PATH="$JAVA_HOME/bin:$PATH"
npx --yes firebase-tools@16.0.1 emulators:start --only auth,firestore --project demo-rifq
```

Terminal B forwards only emulator ports to the specified phone. Replace en0 in both commands if the Wi-Fi interface differs.

```sh
export EXPO_PUBLIC_RIFQ_EMULATOR_HOST="$(ipconfig getifaddr en0)"
printf 'Phone Wi-Fi IPv4 address: '
read -r phone
node scripts/iphone-emulators.mjs "$phone"
```

Terminal C starts the demo.

```sh
export EXPO_PUBLIC_RIFQ_LOCAL=1
export EXPO_PUBLIC_RIFQ_EMULATOR_HOST="$(ipconfig getifaddr en0)"
export REACT_NATIVE_PACKAGER_HOSTNAME="$EXPO_PUBLIC_RIFQ_EMULATOR_HOST"
EXPO_PUBLIC_IMPACT_DEMO=1 npx expo start --go --lan --port 8081 --clear
```

Scan the QR code, register a local personal account and tap the paw followed by أثرنا معاً. For admin, provision the emulator administrator from the manual plan section 4, sign in and open الإحصائيات. The development-only flag bypasses the two community impact reads and displays بيانات تجريبية للعرض there. Account still listens to the real member document in the selected Firebase environment. Operational data remains in its own section and comes from the emulator. The local demo reader has no write path. Restart terminal C with EXPO_PUBLIC_IMPACT_DEMO=0 for real emulator snapshots. Keep local routing enabled. Avoid uploads to external services while testing.

## Verification checklist

1. Confirm three user tabs and four admin tabs. Test opening the paw on all user tabs, outside dismissal, Android back, tab changes and returning from Impact. Scroll slowly, reverse and fling. Check the Statistics bar stays fixed and the public impact screen has its own back button, values finish once, backgrounds blend, charts fit and reopening replays. Enable reduced motion and verify immediate totals. Test small screens and large fonts on both phone platforms.
2. Run the live edit example above and compare the all-time totals on both screens. Try every range, reversed dates, an empty range and a single day. Confirm operational counts stay independent.
3. Disable demo. Compare missing, published empty, zero responses and disconnected retry states. Create two local accounts and exercise closure reasons, real and withdrawn offers, repeated closure, reservation cancellation and completion, linked reunion reports and vet versus personal appointments. Compare unreviewed and reviewed rebuilds, including repeat publication. Verify a profile cannot see another user's credits.
4. Run npx expo lint, npx tsc --noEmit and node --test tests/*.test.mjs. For isolated rules tests stop the phone session, then use the Java environment in A and run the following.

```sh
npx --yes firebase-tools@16.0.1 emulators:exec --only firestore --project demo-rifq 'node --test tests/*.emulator.mjs'
```
