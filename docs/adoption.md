# Adoption setup

## Manual Firebase review

1. In Firestore Database → Rules, save a copy of the current rules. Keep the existing version, service, database match and all other feature rules.
2. Insert the contents of [adoption.rules](adoption.rules) **inside** the existing `match /databases/{database}/documents` block. This is a fragment, not a replacement ruleset. Check for broader wildcard grants. A matching allow elsewhere can bypass these restrictions.
3. Review in an emulator or test project before publishing. Test multi-document writes with the client SDK. A standalone write to reserve an animal or accept a request should fail.
4. Check that signed-out users cannot read listings or requests, that a third user cannot read another person's request, and that neither participant can change ownership, forge a timestamp or delete a record. Test submissions with a missing marker, a duplicate ID, a forged listing ID and a self-request. Each should fail.
5. After review, publish the merged rules manually. Collections appear on first write. No migration or Storage configuration is needed.

## Data and queries

- `adoptionListings/{autoId}` stores ownerId, name, type, ageMonths (integer), gender, description, area, whatsappNumber, optional Cloudinary `imageUrl` and `imagePublicId`, status, acceptedRequestId (empty until reserved), createdAt and, on change, updatedAt. My Pets values are copied once. Age is the age reported when entered.
- `adoptionRequests/{listingId}_{applicantId}` stores applicantId, listingId, ownerId, animalName (snapshot), applicantName, whatsappNumber, message, status, createdAt and, on a decision, updatedAt. A new submission after rejection or cancellation replaces that pair's previous application. There is no separate history of attempts.
- `adoptionListings/{autoId}/internal/inbox` stores only submittedAt. This server timestamp changes with every submission. The owner transaction reads the marker before looking up pending requests. If a submission commits during the lookup, Firestore retries the transaction.
- All timestamps are server generated. The available feed exposes the listing including its WhatsApp number to authenticated users. Only the applicant and listing owner can read the application.
- Keep default single-field indexes enabled for listing status and ownerId, and request applicantId, ownerId, listingId and status. Feeds use one equality constraint and local sorting. The pending lookup uses three equality constraints. Firestore normally merges indexes for these. If a missing-index error occurs, use the console link to create a collection-scope composite index on adoptionRequests with ownerId, listingId and status ascending. No collection-group index is used.

## Lifecycle

Only available listings are editable. Hiding or directly confirming adoption rejects all pending requests in the same transaction. Hidden and adopted listings remain in the owner's history.

Accepting a pending application reserves the listing, links its unique winner and rejects every other pending application. Cancelling the arrangement marks that winner cancelled and clears the link. Confirming adoption preserves the accepted request and closes the listing. The rules check both documents before and after each paired transition using getAfter. Only an applicant may cancel a pending request.

Rules cannot enumerate a collection to verify that a custom client rejected every losing request. The app performs this sweep atomically. The rules independently prevent a second winner. Very large request sets can exceed Firestore transaction limits. A failed transaction leaves the documents unchanged. If a request is withdrawn during a decision, refresh and retry.
