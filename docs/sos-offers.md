# Firestore rules for RIFQ rescue reports and offers

[Complete proposed Firestore rules](firestore.rules) include the existing My Pets grants, SOS lifecycle and assistance offers. This file is a review copy. Editing it does not change the deployed rules.

## Applying the fix

1. In Firebase Console, select rifq-app-2026 → Firestore Database → Rules. Back up the current default database rules.
2. Compare the complete proposal with the live rules. Keep any additional unrelated grants and stricter validation added since this review. Replace the old SOS and offers matches instead of appending overlapping grants.
3. Test the cases below before manually publishing. Keep physical deletion of SOS reports denied.

The existing delete button runs an update transaction. A lifecycle policy allowing only transitions to in_progress and resolved rejects the deleted status and deletedAt field. In development, the app logs only the error code for failed deletions. A permission-denied code indicates an authorization failure. Changing the physical delete grant cannot fix this update.

## Report lifecycle

The previous unrestricted authenticated get and owner-only list grants would still authorize reads of deleted reports.

- Home listens for active and in_progress reports.
- Emergency and My Reports share a query requiring both ownerId equal to the current UID and status in active, in_progress or resolved. Older builds using only ownerId will receive permission-denied with these rules. Roll out the updated query before enforcing the new list restriction.
- The details listener can read a resolved report by ID, including its WhatsApp number, while signed in. Deletion revokes document and offer access, including for the owner. Open details dismiss on loss of read access.
- Deletion is a terminal update. It sets status to deleted and deletedAt to a server timestamp. Existing data, including resolvedAt and all offer documents, stays in Firestore. This is not permanent erasure. No client can restore or physically delete a report.

Only status and its corresponding server timestamp can change. Creation checks do not apply to older reports when changing status. Offers never change the parent status. Keep single-field indexing enabled for status and ownerId. If Firestore reports a missing index for the combined query, use its generated link to create the requested collection index on sos (ownerId and status). The owner list sorts by creation time locally. The app loads offer counts only for the selected report.

Remove or narrow any overlapping grants such as recursive authenticated writes or reads to all documents. Firestore combines grants with OR. A permissive parent update rule can also let a user claim another reporter's identity. Never allow clients to delete and recreate reports under the same ID while offers exist.

## Offers block

The helper needs get permission even when their document does not exist. The transaction reads it before creating it. The server timestamp must match request.time. Withdrawal deletes only the helper's offer while the report is open. Closure preserves all remaining offers as read-only history. Names are user-supplied labels. Use the UID for identity and authorization.

## Test before publishing

- Signed out, deny all access. With a third account, deny reading, listing, writing or deleting another helper's offer.
- As the reporter, allow listing and reading offers. Deny self-assistance and modifying or deleting helpers' offers.
- As a helper, allow reading the helper's own path and creating one valid offer. Deny duplicate writes, spoofed IDs, extra fields, invalid types, excessive notes and client timestamps.
- Deny creation on missing, resolved or cancelled reports, including writes batched with closure. Deny changing the parent owner ID.
- Verify withdrawal, a new offer after withdrawal on an open report, and two concurrent attempts from the same account.
- Verify the owner can move active to in_progress, active to resolved, and in_progress to resolved. Require a server timestamp for closure. Deny reopening, reversing, changing another field, physically deleting the report or withdrawing an offer after resolution.
- Test the same transitions from a non-owner account and confirm all fail. Confirm Home removes the closed report and بلاغاتي retains the report and offers.

- Test soft deletion from each allowed status with offers present. Confirm both personal screens and Home drop the record. Verify via an administrative view that the report and offers remain stored.
- Deny deletion by non-owners, missing or forged timestamps, extra field edits, repeated deletion and restoration. Deny all client reads and writes to deleted reports and their offers, including new offers or withdrawals batched with deletion.
- Verify unrelated pet rules remain in place. Test the combined rules in the emulator or a staging project before publishing.
