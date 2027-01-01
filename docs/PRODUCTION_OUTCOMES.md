# RIFQ production outcomes

The hourly production workflow runs at minute 37 UTC on GitHub Actions. Its publisher reads a consistent Firestore snapshot, derives paired evidence and publishes the public, admin and member documents in one commit. It checks the commit by reading every payload back. A run fails if a snapshot exceeds 900,000 bytes or more than 500 writes would be needed. No review file, workstation or demo account is required.

## Confirmation and credit

Each participant can answer once per attempt. Two yes answers succeed. Two no answers and either disagreement fail. Any missing answer stays pending. A missing historical answer is never inferred from a closed status or rating.

| Screen | Required evidence | Credit |
|---|---|---|
| Adoption requests, received and sent | An accepted request with the reserved listing’s ID, a matching owner and a different applicant. Both answer “هل تمت عملية التبني بنجاح؟”. The second yes atomically marks the listing adopted. The acceptance must precede or coincide with completion. | One adoption for the listing and one personal adoption each for owner and adopter. On failure the owner can explicitly confirm availability and relist, cancelling the reservation. |
| SOS closure and My Reports | Owner selects actual helpers during closure and records success or failure. Each selected helper responds separately in SOS or My Reports. Veterinarians and rescuers receive requests in Account. A valid retained offer, the original private closure binding, immutable helper result, matching participant IDs and two yes answers are required. | One rescue per report if any pair succeeds. Each successful helper receives one case and one rescue, even if other helpers disagree. No owner credit. Ratings remain separate. |
| Lost and found details | Each party needs their own active report, one lost and one found. Open the other party’s report and select your matching report. The other participant responds from their own report. A second yes closes both atomically with the same pair ID. | One reunion per linked pair, one personal reunion for each reporter. The same report cannot close twice. Deleting an active report hides it, retains its audit record and awards nothing. Completed pairs stay locked. |
| Veterinary appointment | The assigned verified veterinarian accepts and completes the appointment. Owner and vet differ. Acceptance time ≤ appointment time ≤ completion time. The booking must be completed. | One care event per booking. No personal counter. |

The system deduplicates by document and pair IDs. Separate reports for the same physical animal cannot be reliably deduplicated across unrelated pairs without a shared animal identifier.

## Chart and counter definitions

Community and personal totals cover all time. Admin impact uses inclusive Asia/Amman calendar dates. A rolling N-day window begins N−1 days before today. The four public panels are outcome columns, cumulative trend, response donut and participation. Admin also has the SOS creation cohorts and closure breakdown.

| Chart or counter | Calculation |
|---|---|
| Four outcome columns and corresponding admin totals | Count one qualifying rescue by resolution day, adoption by listing completion day, reunion by linked closure day, or care event by completion day. Late confirmations update the applicable historical date. |
| Cumulative trend and total | Running sum of those four counts from the start of the chosen period through each event day. The final point is the displayed total. One animal can benefit in multiple distinct events. |
| Eligible SOS reports | Distinct visible, dated SOS records with an owner, active, in progress or resolved, excluding unnecessary requests. Deleted, hidden and dangerous-animal reports do not enter the calculation. |
| Answered reports | Eligible reports with at least one retained offer from a different user, keyed by that user, with a valid time at or after creation and no later than a dated resolution. Eligible offer types are transport, rescue, veterinary, supplies, shelter and other. No outcome confirmation is required. |
| Response donut | 100 × answered ÷ eligible, displayed to one decimal. The remainder is unanswered. No eligible reports means unavailable. |
| Average response time | Sum over answered reports of earliest eligible offer time minus report creation time, divided by answered reports. Rounded to the nearest second, shown in minutes and seconds. No answers means unavailable. |
| SOS creation cohorts | By creation day count eligible, answered and eventually rescued reports. Group into at most five consecutive buckets of width ceil(inclusive days from first through last eligible creation ÷ 5). |
| Closure breakdown | By resolution day, successful if any eligible helper pair succeeds. Failed if at least one bound pair failed, none succeeded and none remains pending. Pending or absent evidence appears under unknown. A failed helper receives no credit even on a successful report. |
| Participation | Distinct successful helper IDs and distinct successful helper–report pairs, by resolution day. Admin rows use numeric aliases. Public snapshots have no participant IDs. |
| Personal tiles | Count successful helper–report pairs for cases and rescues, successful listing IDs for adoptions and linked reunion pairs for reunions, restricted to the signed-in participant. |
| Six operational admin counters | All user documents, users with veterinarian specialty and verified status, pending verification requests, pending community-post reports, pending SOS flags and restrictions expiring after query time. These live counts are independent of the impact date range. |

## Expo Go checks

Use existing authorized participants and genuine activities only. Avoid confirming an outcome just to test it. Votes are irreversible.

1. Open the same accepted request in received and sent requests. Check that one answer stays pending. On real failure verify only the owner can relist. On success verify the listing is adopted.
2. Close an SOS with the actual helpers. Check each person sees only their own response control and cannot change their answer. Verify the existing rating display.
3. Link active lost and found reports from different accounts. Check a successful match closes both. For an independent recovery delete the active report and verify it disappears.
4. Complete an eligible appointment as the assigned verified vet. No owner prompt should appear.
5. After a successful hosted run, check Account, community impact and admin statistics for the same activity dates. Compare the published timestamp and distinguish unavailable statistics from measured zeros.
