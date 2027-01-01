# Helper reliability on Firebase Spark

The app uses the existing Firebase Auth and Firestore JavaScript SDKs.
No callable functions, Admin SDK, service account, or billing upgrade is needed.

## Manual review and setup

Compare [the complete combined rules](firestore.rules) with the current
Firestore Database rules. The added section is marked HELPER RELIABILITY.
Preserve all other grants and check for overlapping wildcard permissions.
Publish the reviewed rules manually in the Firebase console before testing
against a live project. Local edits and emulator tests do not change production.

The app uses document reads and collection listeners with no custom
statistics index. Spark quotas apply to reads and writes, including rules
lookups. Opening a helper's statistics reads their numeric history.

## Authorization and records

Closing without selected helpers updates the report alone. With helpers,
one atomic write batch resolves the report and creates all of the following.

| Path | Contents and client access |
| --- | --- |
| `sos/{reportId}/closure/receipt` | Private, write-once binding from the report to one random key. |
| `sosClosures/{key}` | Private reverse binding to the report and authenticated owner. |
| `helperStats/{helperId}/results/{key}` | One immutable confirmation. Contains only nullable integer stars and the derived 0/1 rated indicator. Signed-in users can read it. |
| `sosClosures/{key}/comments/{helperId}` | Optional private text of up to 500 characters, created only alongside that helper's new result. No client reads. |

The rules compare the report before and after the request. Only its owner can
create the receipt, only when transitioning from active or in progress to
resolved. The two binding documents must point to each other. A result requires
a newly created reverse binding in the same request, a matching pre-existing
offer, and a helper different from the owner. Offers cannot be added or
withdrawn during closure. The document paths prevent a second rating, and
updates and deletes are denied. Soft deletion does not change earned totals.

Flags are separate create-only documents at `sos/{reportId}/flags/{helperId}`.
Only a non-owner with an existing, retained offer on an active, in-progress or
resolved report can create one. The authenticated UID is the document ID.
A single write submits the flag. Rules reject competing or repeated writes.
The author can get their own flag while eligible. No client can list flags,
alter the pending status or remove a flag. No action against a user or report
is automatic.

## Statistics and limits

Veterinarian Account and veterinary care offers omit ratings and skip the statistics listeners. The report owner can confirm veterinary help with null stars and rated 0. Firestore also checks that no private comment is created for that helper. Existing results stay intact. See [verification](verification.md) for personal coordination and legacy offers.

While focused, other accounts and rateable offer cards listen to the frozen baseline
and the helper's numeric results. A missing baseline counts as zero.
Each result counts as assistance and only non-null stars enter the average.
Do not duplicate historical baseline events in results. Both listeners must
confirm their initial data with the server before displaying a score or
an empty state. A 15-second initial timeout reports a client-side delay
and leaves the listeners running for recovery. Terminal listener failures
require reopening the report or refocusing the screen.

A signed-in
user can inspect individual numeric results for a known helper. The opaque
key can correlate helpers in one closure. Neither the SOS ID, owner ID nor
private text appears in those results. Only a trusted backend could expose
just the totals while keeping every individual score secret. Rules verify
who confirmed a valid offer, not whether real-world help happened, and cannot
prevent two accounts from colluding.

The rules budget is 10 dependent document calls per operation and 20 per
atomic request. The client budgets 4 shared calls, 3 per new role-validated ordinary helper, 4 per veterinary confirmation or legacy helper, one extra for a legacy comment without stars, and 2 per
nonblank comment. It assumes no caching. Five ordinary helpers or four veterinary confirmations fit without comments. A selection over budget disables
confirmation without dropping any selections or splitting the batch.
Larger atomic closures require a different trusted processing model.

References: [Firestore listeners](https://firebase.google.com/docs/firestore/query-data/listen)
and [security rule access limits](https://firebase.google.com/docs/firestore/security/rules-conditions).

## Tests

Run from the repository root with Node, Firebase CLI and Java 21 available.
The emulator suite requires the loopback address and uses only the
`demo-rifq` project. It creates temporary synthetic accounts via mock tokens.

```sh
node --test tests/*.test.mjs
npx expo lint
npx tsc --noEmit
firebase emulators:exec --only firestore --project demo-rifq "node --test tests/helperReliability.emulator.mjs"
```

The emulator suite exercises malicious direct writes as well as the app's
batches, single flag writes and live statistics listeners. It covers authorization, privacy,
duplicates, invalid stars, helper withdrawal, competing clients, no-help and
unrated closure, private flags, soft deletion and access limits.

## Device checks after manual rule review

- Check new personal and professional accounts, then submit two offers.
  Verify WhatsApp still works and ratings appear beside the offers.
- Close without assistance, then close another report with a mix of rated and
  unrated helpers. Check Account totals and averages on refocus and after restart.
- Exercise the selection limit and check that no partial changes are saved.
- Submit a flag, reopen the report, and verify the pending confirmation.
  No score, report status or visibility should change.
- Check offline errors and recovery, photo uploads, registration recovery,
  My Pets, Lost & Found and Adoption on Android and iOS.
