# Clinic visibility and contact settings

The veterinarian owns the optional boolean `users/{uid}.clinicVisible`. The active administrator owns the existing inverse flag `clinicDisabled` and `clinicVisibilityReason`. An administrator decision records the reason in the existing audit and copies only that reason to the profile. Neither control changes verification or restriction history. New badge decisions follow professional verification independently of visibility.

The publication transaction creates or removes only the public directory projection. It never deletes appointments or slots. New bookings require the current projection, matching verified profile and private veterinarian approval, valid licenses, both permissions and an unrestricted practice. Existing appointments retain their snapshots. Restricted veterinarians cannot accept or complete appointments. Rejection and cancellation retain their existing transition rules.

## Compatibility

- A missing administrative flag retains the previous allowed default. An explicit owner opt-out always wins, including across renewed approval, restoration and lifting restrictions.
- An eligible existing listing remains visible without a new owner flag. An unlisted legacy practice without a known block stays unlisted during ordinary sync until the veterinarian opts in. Approval, restoration, administrative re-enabling and release from a restriction retain the previous publication behavior when no owner preference exists.
- Older projections lack `visibilityVersion: 1`. The directory checks these with individual server reads before display. This adds reads until normal synchronization refreshes them. Collection queries still return the public projection documents to signed-in users. No private profile, license or reviewer data is copied into them.
- Inconsistent or missing approvals cannot authorize publication or booking. Missing pending submissions require explicit resubmission by the applicant. No request is fabricated. Legacy rescuers with no approved specialties receive no dangerous cases until an audited decision approves submitted specialties.

## Release

After approval, deploy the rules from this repository before releasing the updated client. For the default project the command is `firebase deploy --only firestore:rules --project rifq-app-2026`. Use the pilot project ID instead for a pilot release. No index changes or bulk migration are required.

An active administrator can save `configuration/contact` from Account. The document contains only `whatsapp` and `email` strings. An empty string removes that channel. An absent document means no channels. Signed-in clients listen while the sheet is open.
