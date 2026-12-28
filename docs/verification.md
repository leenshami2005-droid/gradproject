# RIFQ Phase 1.5 — license verification on Spark

## Data and permissions

Veterinarians open حسابي → توثيق الحساب after registration. Both fields are required. The client trims spaces and preserves leading zeros. The app and rules accept up to 80 characters with at least one Western, Arabic or Persian digit, letters, combining marks, spaces and common separators (period, slash, underscore and hyphen). These are format checks only. A human reviewer must verify both numbers.

[submitVerification.js](../src/features/verification/services/submitVerification.js) runs an online Firestore transaction. It reads the current user and the single request at `verificationRequests/{uid}`. It writes only these request fields:

| Field | Value |
| --- | --- |
| ownerId | Signed-in veterinarian UID |
| specialty | veterinarian |
| practiceLicenseNumber | رقم مزاولة المهنة, string |
| clinicLicenseNumber | رقم ترخيص العيادة, string |
| status | pending initially |
| submittedAt, updatedAt | Server timestamps |
| rejectionReason | null on submission and approval, private reason on rejection |

Submission changes verificationStatus and updatedAt on the profile. Review also sets the auditId. Neither number enters clinic data. No files, public uploads, storage service or backend deployment are involved. This uses the existing Auth and Firestore configuration on Spark.

[The full rules](firestore.rules) use [getAfter](https://firebase.google.com/docs/firestore/manage-data/transactions#data_validation_for_atomic_operations) to require matching status changes on both documents. The owner can submit from unverified or resubmit from rejected after correcting at least one number. The corrected request replaces the rejected one. Duplicate pending requests, self-approval, status-only writes, deletion and owner downgrades of verified accounts are denied. Owners can get their own request. Only active administrators may list requests or review other accounts.

## Manual rollout

1. Back up live rules. In [Firebase Console](https://console.firebase.google.com/) select the project in src/config/firebase.js, then Firestore Database → (default) → Rules.
2. Compare the live rules with [docs/firestore.rules](firestore.rules), the complete file used by firebase.json. Reconcile any Console-only restrictions and rerun the emulator tests. Avoid overlapping grants. Do not publish the registration-only excerpt.
3. Replace the complete editor contents with the reviewed file, review the diff and click Publish. Check the active revision. [Firebase publishing guide](https://firebase.google.com/docs/rules/manage-deploy)
4. Coordinate release with the updated client. Old rules deny submissions. Old professional registration clients still attempting pending must be updated. No new indexes, storage buckets, billing plan, server, or pre-created request records are needed.
5. Provision a separate active administrator following [the membership instructions](admin.md). The legacy Auth claim grants no access.

## Administrative review

Verify both numbers independently in the admin dashboard. Use the review action to approve or reject the current submission. The [moderation transaction](../src/features/admin/services/moderation.js) updates the private request, profile, badge and applicable clinic listing with a fresh audit entry. A separate write to either status fails. Reviewers cannot decide their own requests or edit the submitted numbers. Rejections need a reason of at most 500 characters.

## Legacy accounts and offers

No automatic migration runs. Existing verified profiles remain verified. Existing pending profiles require review if no matching request exists. Back up data and privately dry-run candidate UIDs from the old registration period. Check any prior intake records for evidence of real submissions. Missing Firestore data alone is insufficient. For confirmed never-submitted accounts only, use a trusted administrative transaction that rechecks the UID, professional type, pending status and absence of a request on every retry. Update only verificationStatus to unverified and updatedAt to a server timestamp. Skip any uncertain, changed, verified, or already submitted account. A legacy rejected profile without a request may submit a new pair. Do not erase historical records.

All new veterinarian offers carry professionalRole veterinarian, including transport and supplies. Only verified veterinarians can offer professional veterinary care. Older unmarked non-clinical offers require a profile check before recording feedback. If feedback is refused, clear the stars and comment and confirm assistance alone. Personal users arranging veterinary help receive a rules-validated personalCoordination flag. Only these personal veterinary coordination offers remain rateable. Older veterinary offers without a role indicator are conservatively confirmation-only because they cannot be distinguished from earlier professional care by the report owner. Previous results are unchanged. Normal personal and rescuer assistance retains ratings and optional comments.

## Manual testing

Use synthetic numbers in a test project or emulator. Run these from the project root with Java and the Firebase CLI available for the emulator.

```sh
node --test tests/*.test.mjs
npx expo lint
npx tsc --noEmit
firebase emulators:exec --only firestore --project demo-rifq 'node --test tests/*.emulator.mjs'
npx expo start
```

- [ ] Open Expo Go. Register a veterinarian. Verify the approved Home and navigation are unchanged. In Account check no reliability row, name editing, clinic editing, logout confirmation and version footer.
- [ ] Open verification. No image controls should appear. Try blank, whitespace-only and letters-only inputs. Enter ن-١٢٣ and C-001. Double-tap submit and check exactly one pending request and a pending profile. Reopen and restart. Check that no numbers are in the user or clinic map.
- [ ] From another ordinary login try getting the request by UID, listing requests, and setting either status. Expect permission denied. Attempt client self-approval, including as a reviewer of your own UID. Expect denial.
- [ ] With a distinct authorized test reviewer, reject with a reason in one transaction. Confirm the reason appears. Retry the same numbers and expect a validation error. Correct one number, submit, then approve atomically. Confirm the badge appears, another submission is unavailable and verified accounts remain verified.
- [ ] As a verified veterinarian offer professional SOS help. As the report owner select that helper. Confirm there are no stars or comment field. Close the report and confirm a result with null stars and rated 0. Check that earlier offers and results remain. Try forged stars or a comment in the emulator. Both must fail.
- [ ] Repeat with a personal coordination offer and an animal rescuer. Confirm the rating controls, optional comments, account statistics and offer withdrawal still work. Check a mixed closure with all three types.
