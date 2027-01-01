# Clinic visibility and contact settings

The veterinarian owns the optional boolean `users/{uid}.clinicVisible`. The active administrator owns the existing inverse flag `clinicDisabled` and `clinicVisibilityReason`. An administrator decision records the reason in the existing audit and copies only that reason to the profile. Neither control changes verification or restriction history. New badge decisions follow professional verification independently of visibility.

The publication transaction creates or removes only the public directory projection. It never deletes appointments or slots. New bookings require the current projection, matching verified profile and private veterinarian approval, valid licenses, both permissions and an unrestricted practice. Existing appointments retain their snapshots. Restricted veterinarians cannot accept or complete appointments. Rejection and cancellation retain their existing transition rules.

## Compatibility

- A missing administrative flag retains the previous allowed default. An explicit owner opt-out always wins, including across renewed approval, restoration and lifting restrictions.
- A missing owner flag preserves the eligibility of an existing listing. An unlisted legacy practice without a known block stays unlisted during ordinary sync until the veterinarian opts in. Approval, restoration, administrative re-enabling and release from a restriction retain the previous publication behavior when no owner preference exists.
- Directory queries must constrain `visibilityVersion == 2`. New bookings also require version 2. Unversioned and v1 listings remain readable individually by signed-in members only when they match a currently eligible profile. Owners and active administrators retain management reads. Legacy listings require validated republication before discovery and booking. No license or reviewer data belongs in the projection.
- Inconsistent or missing approvals cannot authorize publication or booking. Missing pending submissions require explicit resubmission by the applicant. No request is fabricated. Legacy rescuers with no approved specialties receive no dangerous cases until an audited decision approves submitted specialties.

## Publication invariant

Only the veterinarian or an active administrator may write a v2 projection through the client rules. Each write checks current eligibility and the public field allowlist against the post-transaction profile. Restriction, revocation, resubmission, hiding and profile updates must remove or revalidate the listing atomically. The query depends on this invariant. Privileged server writers bypass rules and must enforce the same invariant. Never assign the marker from the contents of a listing alone.

The old community client sends an explicit false badge for an administrator-hidden veterinarian. Rules accept this legacy representation only for a verified veterinarian with that administrative flag. It grants no privileges. The updated client sends true regardless of visibility. A positive badge always requires a verified professional profile. Existing posts are not rewritten.

## Read-only dry-run plan for rifq-app-2026

This plan has not been executed. Obtain approval before the production inventory and separate approval for writes and cutover.

1. Verify the live release ID and source against the saved rules. Use an existing authorized read-only session. Page only through existing `publicClinics` documents in document-ID order. Do not enumerate unlisted practices. Record the read time, version counts and document update times in a private review manifest. Do not export personal, contact or license values.
2. For each listing, read the corresponding user, verification request and restriction at a consistent snapshot. Confirm matching IDs, professional veterinarian role, both verified statuses, valid license numbers, required profile and clinic fields, allowed services and schedule, both visibility settings and no active restriction. Compare every public field against the expected projection and reject unexpected keys. Treat any missing or inconsistent evidence as a manual review case.
3. Report eligible exact matches, already-valid v2 rows, ineligible rows, mismatches and read errors separately. Stop on any invalid v2 row, unexpected version, partial inventory or concurrent change. The dry run performs zero writes. No approval is implied by the report.
4. Rehearse the approved candidate set using synthetic equivalents in the emulator. Check broad queries fail and the v2 query returns only the expected documents. Verify appointment access and denial of stale bookings.

## Proposed cutover after approval

- Coordinate an app upgrade for directory readers, veterinarians and administrators. Older broad queries and unversioned projection writes will fail. Require the updated client before reopening directory access. Allow a maintenance window for discovery and new bookings.
- Recheck the backup and inventory. Deploy only the reviewed rules with `firebase deploy --only firestore:rules --project rifq-app-2026` and compare the live release source byte for byte. No index change is expected.
- With separate write approval, re-read each approved existing projection and its dependencies in a transaction. Skip changed or ineligible rows. For exact matches update only the version marker and server timestamp, using the rule-checked administrator path. Never create missing listings or alter user, verification, appointment or restriction records. Keep a private before-image of changed fields and update times.
- Verify eligible counts, direct reads, old query denial and the release hash again. On discrepancy halt writes and keep discovery closed pending review. Do not revert to permissive list rules. Any rollback of marker changes requires explicit approval and current-version preconditions.

## Contact settings

An active administrator can save `configuration/contact` from Account. The document contains only `whatsapp` and `email` strings. An empty string removes that channel. An absent document means no channels. Signed-in clients listen while the sheet is open.
