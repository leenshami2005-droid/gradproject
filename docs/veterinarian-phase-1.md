# RIFQ veterinarian account · Phase 1

## Data and access

The existing auth observer resolves the signed-in user's profile before navigation. Only a professional with specialty `veterinarian` enters the three-tab veterinarian navigator. Unverified, pending, verified and rejected veterinarians can manage their own clinic. Only verified profiles get a badge. Registration creates unverified professionals. See [Phase 1.5](verification.md) for verification and migration. Name changes reuse the existing Firebase Authentication and Firestore flow.

Clinic management extends the private `users/{uid}.clinic` map, preserving the registered name and GeoPoint or latitude/longitude map. Saved locations use GeoPoint. Only the clinic map and the profile's updatedAt server timestamp change on clinic save. No migration or public read is needed. A future directory should publish a limited set of approved clinic fields separately and keep user profiles private.

Incomplete clinics can save. Booking readiness currently assumes verification, valid clinic name and coordinates, at least one working day, a same-day opening and closing pair, at least one service and a valid WhatsApp number. There are no booking writes or slots. Hours use local 24-hour HH:mm. Description, address and service names allow 500, 250 and 60 characters respectively, with up to 12 distinct services.

Professional veterinary assistance now requires a verified veterinarian. Personal users retain ordinary assistance options. Existing owner-only case transitions and shared helper statistics remain in place. Personal features now check the current profile's specialty in rules, which may add a dependent profile read. A profile must exist to access those features.

## Firebase Console

1. Open the RIFQ Firebase project and select Firestore Database → Rules.
2. Save a copy of the current published rules. Compare them with the [complete local file](firestore.rules), including the existing Helper Reliability and pet health changes. Reconcile any Console-only changes.
3. Paste the complete reviewed rules into the editor. Review the diff and click Publish. This is a manual step.
4. Keep the existing authentication, Cloudinary and database configuration. No collections, indexes, storage buckets or billing changes need manual setup.

## Expo Go checklist

From the project root run `npx expo start` and open the QR code in SDK 58 compatible Expo Go. Use test data and separate personal and veterinarian logins.

- [ ] Cold-start logged out, then log in as an existing vet. Confirm no personal or registration screen flashes. Test a missing profile, network error and retry. Check personal, rescuer and pet shop routing separately.
- [ ] Register an unverified vet with name and map location. Check three tabs, personalized Arabic greeting, clinic, verification label on Account and account details. Use trusted test fixtures for verified and rejected states. Confirm only verified shows the badge.
- [ ] Confirm the three appointment counts are zero, the four appointment categories are empty, and the shared community placeholder opens. Check there is no booking action or clinic shortcut on Home.
- [ ] Edit the display name, restart, and verify persistence. Check clinic management appears only under حسابي. Check logout cancellation, confirmation and login as a different user.
- [ ] Open the registered clinic without entering the name or location again. Edit name, description and address, move the pin, use current location, deny permission, and open external maps. Confirm unchanged coordinates and address survive edits.
- [ ] Add, replace and remove the cover with actual camera and gallery picks. Confirm cancel, failed upload, broken image fallback and restart behavior. Removing a reference does not delete the remote Cloudinary asset.
- [ ] Select and remove days and services, add a custom service, check blank or invalid numbers, Arabic digits and Jordanian numbers. Reject incomplete time pairs, equal times and overnight shifts. Check save, repeated taps, incomplete profiles and restart.
- [ ] Create active and in-progress reports as a personal user. Test images and fallback art, nearest-first sorting with GPS and clinic fallback, عرض الكل, report time, address, and exclusion of resolved or deleted cases.
- [ ] As a verified veterinarian, offer veterinary help, try a duplicate, contact via WhatsApp, flag and withdraw. Verify only the owner can change status. Complete another case as owner and confirm the veterinary offer without rating or commenting. Veterinarian Account has no reliability section.
- [ ] Check small screens, long Arabic text, keyboard, scrolling, map gestures and time selection on Android and iOS. Smoke-test personal pet health, Adoption, Lost & Found and SOS.

## Automated checks

Run `node --test tests/*.test.mjs`, `npx expo lint` and `npx tsc --noEmit`. For local rules checks with a compatible Java runtime and Firebase CLI use the following command from the project root.

```sh
firebase emulators:exec --only firestore --project demo-rifq 'node --test tests/*.emulator.mjs'
```

Both emulator suites require loopback. The veterinarian tests seed verification states only in the demo emulator. They check private access, protected fields, clinic validation, image references, personal feature restrictions, pet health isolation and SOS assistance. They do not exercise production Firebase, device permissions, Cloudinary transfers or mobile UI.
