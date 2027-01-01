# Clinic visibility and contact settings

The veterinarian owns the optional boolean `users/{uid}.clinicVisible`. The active administrator owns the existing inverse flag `clinicDisabled` and `clinicVisibilityReason`. An administrator decision records the reason in the existing audit and copies only that reason to the profile. Neither control changes verification or restriction history. New badge decisions follow professional verification independently of visibility.

The publication transaction creates or removes only the public directory projection. It never deletes appointments or slots. New bookings require the current projection, matching verified profile and private veterinarian approval, valid licenses, both permissions and an unrestricted practice. Existing appointments retain their snapshots. Restricted veterinarians cannot accept or complete appointments. Rejection and cancellation retain their existing transition rules.

## Compatibility

- A missing administrative flag retains the previous allowed default. An explicit owner opt-out always wins, including across renewed approval, restoration and lifting restrictions.
- Only a fresh audited approval of a pending veterinarian application sets `users/{uid}.clinicPublicationVersion` to 2. A newly approved clinic defaults to visible unless the owner or administrator has disabled visibility. Restoring a prior verification or lifting a restriction never grants the version marker.
- Directory queries require `visibilityVersion == 2`. Direct public reads and new bookings also require an eligible, approved v2 profile and matching v2 listing. Owners and active administrators retain management reads. Unversioned and v1 listings stay outside the public directory. No migration, inventory or backfill is planned. Session refresh and private edits do not upgrade historical listings.
- Inconsistent or missing approvals cannot authorize publication or booking. Missing pending submissions require explicit resubmission by the applicant. No request is fabricated. Legacy rescuers with no approved specialties receive no dangerous cases until an audited decision approves submitted specialties.

## Publication invariant

Only the veterinarian or an active administrator may write a v2 projection through the client rules. Each write checks current eligibility and the public field allowlist against the post-transaction profile. Restriction, revocation, resubmission, hiding and profile updates must remove or revalidate the listing atomically. The query depends on this invariant. Privileged server writers bypass rules and must enforce the same invariant. Never assign the marker from the contents of a listing alone.

The old community client sends an explicit false badge for an administrator-hidden veterinarian. Rules accept this legacy representation only for a verified veterinarian with that administrative flag. It grants no privileges. The updated client sends true regardless of visibility. A positive badge always requires a verified professional profile. Existing posts are not rewritten.

## Client compatibility

Older clients that query all listings or write unversioned projections must upgrade. The current application must also be used for approval so the audit, profile marker and listing are written together. The rules release does not distribute application code.

## Contact settings

An active administrator can save `configuration/contact` from Account. The document contains only `whatsapp` and `email` strings. An empty string removes that channel. An absent document means no channels. Signed-in clients listen while the sheet is open.
