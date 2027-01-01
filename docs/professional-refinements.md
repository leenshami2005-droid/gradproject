# Professional account release notes

Local implementation. The audit describes the pre-change UI. These notes describe client and rules changes that must ship together. No data import, seed, deletion or listing migration is part of release.

## Navigation and evidence

- Account → إدارة الحساب → الملف المهني opens the approved professional summary. The explicit amendment path edits official name, location/address and licenses. The verification transaction merges against current clinic operations. A changed submission pauses publication and verified-only actions until approval. Initial, recovery and pending forms still validate a complete application. Routine changes go through إدارة العيادة. A previously valid short interval without an aligned slot can be repaired there without re-review.
- Vet Home metrics open filtered appointments. Today's confirmed set includes started visits. Future and elapsed views are time subsets, so status counts are not additive. The Amman schedule admits a slot when the opening rounded up to a half hour plus 30 minutes fits by closing.
- Rescuer Home → البلاغات الخطرة → قبول المهمة opens work using the committed assignment ID. حالاتي provides assigned, closed and released history, plus SOS. Admin account details → rescuer → المهام المسندة حالياً uses the existing reason and moderation transaction. No additional moderation queue.
- Vet Account → مساعداتي and rescuer حالاتي → مساعدات الإنقاذ SOS each provide one place to answer existing helper votes. The owner flow, aggregate calculations and outcome semantics stay separate.

## Storage and privacy

|Path|Contract|
|---|---|
|users/{uid}.clinic|Optional address at signup. Verified routine diff includes description and normalized WhatsApp, image pair, services and hours/days. Publication still requires a validated version-2 record.|
|sos/{report}/offers/{uid}|New clients send identityVersion 2 and the profile name. A supplied name must match the authenticated profile at creation. This identifies the account, without certifying a legal name. Older unmarked names are not trusted for display.|
|users/{uid}/assistance/{report}|One private createdAt pointer paired with a fresh professional offer. Updated client removes it on withdrawal. No withdrawal log. History reads only the caller's offer and the separately authorized report. No collection-group scan.|
|users/{uid}/assistanceReceipts/{key}|Private reportId link for a closure without a vote. The owner batch must bind a new closure and new result for that helper. This link is also created for selected personal helpers, with no change to personal statistics. Voting closures reuse the existing participant-scoped sosVotes reportId and key. Numeric results and private comments stay separate.|
|dangerReports/{id}.outcome|On resolution, copy only the validated outcome enum from the matching ended job. Keep phone, internal notes and identity in dangerAssignments. A reporter can fetch the linked job only during visible active work. Admin and assignee retain authorized history. Old resolved reports without outcome show closed status only.|
|communityVisibility, communityContacts, publicClinics|Consent is saved explicitly. The vet button uses the current published clinic phone. Other clients cannot directly read a vet's saved community number, including a legacy one. Opting out of posts does not remove the public directory number. Other roles retain valid opted-in sharing.|

No new composite indexes required by these queries. History uses own subcollections, a peerId equality query and individual reads. Admin jobs use a rescuerId equality query. Initial history detail subscriptions are limited to ten reports, with more on request. Pointer and receipt lists themselves are unpaginated. Hidden, deleted or inaccessible sources may lack contextual details. Old offers without a pointer, vote or linked receipt cannot be enumerated safely. Unlinked historical numeric results show a generic receipt. No synthetic success, acceptance, date or withdrawal is inferred.

## Release sequencing

1. Stage both builds and rules in an isolated environment. Verify roles on devices. Preserve the active rules backup before separately authorized publication. Do not ship the new client against old rules. New address fields, projections, identity markers, routine updates and outcome writes can be denied.
2. Coordinate a minimum supported client rollout with the rules cutover. Older clients cannot finish dangerous assignments without the outcome field. They may also submit stale helper names, attempt obsolete clinic review changes, or attempt to share a different vet phone. Old clients do not maintain history pointers. Existing open assignments can be finished by an updated client. Older linked history remains private. No production backfill is required for forward operation.
3. After authorized deployment compare active rules to the tested file and verify the app release. A rules-only rollback could restore broader reads or stop new writes, so coordinate client rollback and reassess privacy before any rollback.

Version-2 listing queries trust the version marker. Client writes validate publication against current approval, visibility, restriction, schedule and matching projected fields. Direct reads and reservations recheck mutable authorization. Trusted Admin SDK writes bypass these rules. Existing malformed privileged v2 records, including schedules allowed under earlier criteria, are not repaired by this release. The client filters incomplete listings and the slot check prevents impossible reservations. Independently verify trusted imports before use. No legacy visibility restoration is intended.

The separate intermittent SOS race remains documented in sos-concurrency.md. No concurrency, watcher, publisher or statistics changes are included.
