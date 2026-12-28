# Phase 1 account registration

Personal accounts go directly to signup with a null specialty and no clinic.
Professional accounts choose a specialty before signup. All start with
`verificationStatus` set to `unverified`.

- `veterinarian` (طبيب بيطري) requires a clinic name and map location.
- `rescuer` (منقذ حيوانات) omits clinic data. Existing `pet_shop` profiles retain access. New registrations must choose a supported specialty.

A saved draft with a retired specialty keeps the name and signed-in UID.
The user chooses an eligible account type again before completing registration.

Profiles are stored in `users/{uid}` with `uid`, `name`, `email`,
`accountType`, `specialty`, `verificationStatus`, `createdAt`, and `updatedAt`.
Veterinarian profiles additionally contain
`clinic: { name, location: GeoPoint }`. Drafts keep plain latitude and longitude values. The registration service never writes passwords to local storage or Firestore. When Auth creation succeeds but the profile write fails, a password-free
draft is saved locally and retried using the same signed-in UID.

## Firestore rules

Publish only the [complete rules](firestore.rules). The registration excerpt
in `registration-profile.rules` omits clinic management and other collections.
Never append overlapping grants. Owners can read their own profile and change
their name. Veterinarians can also edit clinic details. Follow the
[verification rollout guide](verification.md) before switching clients.

## Recovery

Retry from the saved registration screen or sign in with the
same email and password. A server read checks for an existing complete profile
before creating one. Signing out retains the UID-specific draft. An authenticated
account with no document and no draft must select its account type and complete
the form without re-entering credentials. A malformed existing document requires
administrator review and is never overwritten by registration.

Run `node --test tests/*.test.mjs` for the local suite. For a device check, submit
a registration, restart after a denied profile read, sign out, sign in again and
retry once access is restored. Confirm one Auth UID, one matching profile, and a
professional verification status of `unverified`.
