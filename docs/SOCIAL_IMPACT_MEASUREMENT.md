# Social impact in RIFQ

## Graduation discussion

RIFQ separates app activity from evidence of change. A post may draw attention, an offer shows responsiveness, and a confirmed contribution records actual help. Rescue and reunion totals require evidence of the outcome. A completed veterinary booking indicates access to care. It cannot tell us whether the animal recovered. The same animal may benefit several times, so the trend counts events. RIFQ does not claim that the app caused every outcome.

## Screens and implementation

The React Navigation main tabs are الرئيسية, المنشورات and حسابي from physical right to left. The right-hand paw menu opens أثرنا معاً on the signed-in stack with a back action. SOS stays in Home. The personal panel remains in the regular account view. Administrators have Dashboard, Statistics, Review and AdminAccount. Statistics contains the six operational counts and social impact sections with subtle scroll fades. Operational counts remain independent of impact date filters. Home opens الشكاوى via the Reports stack route, separately from بلاغات الحيوانات الخطرة.

In src/features/impact, Snapshot reads one server document on focus, explicit retry or admin refresh. Missing documents show insufficient data. Network and permissions failures offer retry. A published zero is a measured count. A dash indicates an undefined ratio or mean. ImpactScreen measures the available safe area after the back control and source label. Its four chapters scroll freely, with a 540-point minimum for short displays. Animated scroll offset blends background layers and fades/scales each section. Chapters start once they occupy roughly a third of the viewport. Progress pauses offscreen and resumes on return. Leaving unmounts the story so reopening replays it. Counters and chart geometry share a 1.35-second clock per section. The line draws along its measured path. Admin sections use their own visibility thresholds and a scroll-driven fade with a small vertical offset. Motion preference changes and animation frame cleanup are handled on unmount. Reduced motion bypasses transitions. Scrolling, filtering and animation never query Firestore.

## Measurement contract

scripts/impact-source.mjs normalizes the trusted snapshot. src/features/impact/metrics.js computes both summaries. Dates use Asia/Amman, inclusive start and end days. Rolling windows include today and the preceding 6, 29 or 89 local dates. Custom dates require YYYY-MM-DD through today. The visible as-of date identifies the last publication. Later events are unavailable until another publication.

* **Rescue** counts one reviewed sos document with status resolved, outcome rescued and a valid resolvedAt at or after creation. Use resolvedAt. Owner selection alone grants no credit. The closure UI also offers resolved (ended without confirmed rescue), unnecessary (help no longer needed) and other. The admin closure breakdown separates confirmed success, ended without confirmed rescue and unknown (missing, other or awaiting rescue review). A lack of confirmation cannot establish that an animal died. Undated closures cannot enter the dated breakdown.
* **Adoption** counts one reviewed adopted adoptionListings document by terminal server updatedAt. Its acceptedRequestId must identify an accepted adoptionRequests document for that listing and owner with a distinct applicant and decision no later than completion. Only the reserved-to-adopted path has this evidence. Available-to-adopted, pending, cancelled, rejected and unmatched listings earn nothing. Both parties receive one personal credit.
* **Reunion** counts one reviewed group of closed lostFoundReports with explicit reunited outcome and valid closedAt. Use the earliest confirmed closure in the group. The owner can also select unmatched or other. Neither earns credit. The current app has no authoritative animal identifier. The reviewer links all reports for one handover in a single array and verifies which reporters contributed. Each distinct owner in that group earns one credit. Repeated report IDs across or within groups abort publication. Leave unverified cases out. Physical duplicates with different IDs require human reconciliation.
* **Care** counts one veterinaryAppointments document per completed booking by completedAt. The booking must have distinct owner and veterinarian, acceptedAt no later than appointmentDateTime and completion at or after the appointment. Current booking rules require verified vet acceptance and completion by the assigned vet. No personal pet appointment subcollection is read. Exclude known invalid legacy records in the review file.
* **Eligible SOS** includes visible active, in_progress and resolved reports with owner and valid creation time. Omit hidden, deleted, cancelled, unnecessary and reviewer-excluded reports. A valid offer is a retained offers document keyed by a distinct non-owner helper with a supported assistance type and server creation time from report creation through closure, if dated. Exclude invalid/spam offers. Withdrawn offers are deleted in the existing workflow. The first retained valid offer may therefore change before closure.
* **Response rate** equals 100 times eligible reports with any valid offer divided by eligible reports. No reports means unavailable. **Average time** is the mean of earliest valid offer minus report creation in milliseconds across answered reports only, shown in minutes and seconds. No responses means unavailable. It measures an offer, not arrival. Both use report creation day. Grouped columns use up to five consecutive equal-width calendar buckets spanning the selected creation dates, labelled by start. All three series follow those same reports through publication, including later rescues. Recent cohorts have less follow-up.
* **Participation** uses closure day. A retained offer must have a matching immutable helperStats/{uid}/results/{key} from the owner's sosClosures/{key} binding and independent reviewer approval. One helper-report pair gives one contribution and one personal case. Count distinct helpers across those pairs in the period. Credit the helper with a personal rescue only if that report also qualifies as rescued. Offering or owning an SOS alone earns nothing. The existing reliability UI remains independent.
* **Trend** sums the four outcome types by completion day and accumulates within the selected range. Points are spaced by elapsed calendar days. Dates without events have no sample. Historical reports with no outcome stay unknown. Current state is re-evaluated on each publication, so deletion or moderation can revise totals.

## Trusted publication on Spark

No application client can write impact records, including admin clients. Publishing requires a trusted operator outside the app. There is no trigger, paid service, deployed function or continuously running server. Only the owner closure forms and their restricted transitions add optional outcome strings to existing documents. Old clients omitting outcome still work and cannot generate positive credit. Both use existing server timestamps. Apply docs/firestore.rules before using these changes outside the emulator. No additional composite indexes are needed.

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
* impactMembers/{uid} contains only the four personal totals for that user. Only that UID may get it. Obsolete snapshots are removed on rebuild. An absent document shows insufficient data.
* Each document has a JSON string payload and timestamp asOf. Listing is denied. These collections are exclusively owned by the publisher. Never put unrelated records there.

A full offline rebuild reads every source document, offers per report, result lookups for bound closures and prior member snapshots. Empty queries also incur reads. Budget Spark usage before running. Each publication writes two shared documents plus credited members and obsolete member deletions. The tool stops above 500 operations or 900,000 payload bytes per document. For larger populations plan a versioned sharded publisher before hitting those limits. Manual review, source validity, withdrawn offers, absence of permanent animal IDs and publication lag limit interpretation. No independent evidence can be inferred from two colluding users.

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

Scan the QR code, register a local personal account and tap the paw followed by أثرنا معاً. For admin, provision the emulator administrator from the manual plan section 4, sign in and open الإحصائيات. The development-only flag bypasses all impact reads and displays بيانات تجريبية للعرض on each impact surface. Operational data remains in its own section and comes from the emulator. The local demo generator has no write path. Restart terminal C with EXPO_PUBLIC_IMPACT_DEMO=0 for real emulator snapshots. Keep local routing enabled. Avoid uploads to external services while testing.

## Verification checklist

1. Confirm three user tabs and four admin tabs. Test opening the paw on all user tabs, outside dismissal, Android back, tab changes and returning from Impact. Scroll slowly, reverse and fling. Check the Statistics bar stays fixed and the public impact screen has its own back button, values finish once, backgrounds blend, charts fit and reopening replays. Enable reduced motion and verify immediate totals. Test small screens and large fonts on both phone platforms.
2. Verify the demo totals of 80 rescues, 102 visits, 60 adoptions, 30 reunions, 272 events, 80% response, 31 helpers and 160 contributions. Try every range, reversed dates, an empty range and a single day. Confirm operational counts stay independent.
3. Disable demo. Compare missing, published empty, zero responses and disconnected retry states. Create two local accounts and exercise closure reasons, real and withdrawn offers, repeated closure, reservation cancellation and completion, linked reunion reports and vet versus personal appointments. Compare unreviewed and reviewed rebuilds, including repeat publication. Verify a profile cannot see another user's credits.
4. Run npx expo lint, npx tsc --noEmit and node --test tests/*.test.mjs. For isolated rules tests stop the phone session, then use the Java environment in A and run the following.

```sh
npx --yes firebase-tools@16.0.1 emulators:exec --only firestore --project demo-rifq 'node --test tests/*.emulator.mjs'
```
