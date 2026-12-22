# Phase 1 account registration

Personal accounts go directly to signup with a null specialty and no clinic.
Professional accounts choose a specialty before signup. All start with
`verificationStatus` set to `pending`.

- `veterinarian` (طبيب بيطري) requires a clinic name and map location.
- `rescuer` (منقذ حيوانات) and `pet_shop` (صاحب متجر حيوانات) omit clinic data.

A saved draft with a retired specialty keeps the name and signed-in UID.
The user chooses an eligible account type again before completing registration.

Profiles are stored in `users/{uid}` with `uid`, `name`, `email`,
`accountType`, `specialty`, `verificationStatus`, `createdAt`, and `updatedAt`.
Veterinarian profiles additionally contain
`clinic: { name, location: GeoPoint }`. Drafts keep plain latitude and longitude values. The registration service never writes passwords to local storage or Firestore. When Auth creation succeeds but the profile write fails, a password-free
draft is saved locally and retried using the same signed-in UID.

`docs/registration-profile.rules` is a merge-ready `match /users/{uid}` block.
Merge it inside the existing database documents match; do not replace the main
rules file. It allows owner-only reads, controlled profile creation, name-only
updates, and no client deletion. It intentionally does not allow clients to
set verified status or roles.

## Publish the registration rule

In Firebase Console, select `rifq-app-2026` → Firestore Database → (default) → Rules.
Paste the entire `docs/registration-profile.rules` block immediately inside
`match /databases/{database}/documents {`, alongside the existing collection
matches. Preserve the other matches and publish. The local `docs/firestore.rules`
is incomplete compared with the deployed rules, so do not publish it as a replacement.

The release checked on December 22, 2026 had no users match. Its owner get failed
before setDoc. Firebase Rules simulations with the added block allowed owner reads
and valid creates for both account types and denied self-verification.
Professional verification must remain a trusted administrative action.

## Recovery

After publishing, retry from the saved registration screen or sign in with the
same email and password. A server read checks for an existing complete profile
before creating one. Signing out retains the UID-specific draft. An authenticated
account with no document and no draft must select its account type and complete
the form without re-entering credentials. A malformed existing document requires
administrator review and is never overwritten by registration.

Run `node --test tests/*.test.mjs` for the local suite. For a device check, submit
a registration, restart after a denied profile read, sign out, sign in again and
retry after publication. Confirm one Auth UID, one matching profile, and a
professional verification status of `pending`.
