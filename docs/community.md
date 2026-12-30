# RIFQ Community integration

## Safe testing

The main workspace is on `helper-reliability`. The pre-integration backup is `.local-backups/pre-community-a9eb456.tar.gz` in the main worktree. It contains tracked and untracked non-ignored files, including Phase 2. It excludes Git metadata and ignored credentials. Inspect with `tar -tzf .local-backups/pre-community-a9eb456.tar.gz`. To recover individual files, extract into an empty temporary directory and compare first. Do not extract over the working project. The other worktree and its preview are separate.

### Local emulator and tests

Use a local Firestore emulator with the complete [combined rules](firestore.rules). The existing firebase.json points to this file. If using the Firebase CLI, start it in its own terminal with a compatible Java runtime.

```sh
cd /Users/altibbi/Desktop/gradproject
firebase emulators:start --only firestore --project demo-rifq
```

In another terminal run the following.

```sh
cd /Users/altibbi/Desktop/gradproject
FIRESTORE_EMULATOR_HOST=127.0.0.1:8080 node --test tests/*.emulator.mjs
node --test tests/*.test.mjs
npx expo lint
npx tsc --noEmit
npx expo install --check
npx expo-doctor
npx expo export --platform android --output-dir /tmp/rifq-community-android
npx expo export --platform ios --output-dir /tmp/rifq-community-ios
```

Use a disposable demo emulator. Tests create synthetic profiles and fixtures including alice and bob. The suites use mocked Auth tokens and refuse remote hosts.

### Expo Go

Starting Metro alone does **not** redirect the app to an emulator. Before manual writes, verify the Firebase configuration in `src/config/firebase.js` is for an isolated test project with Email/Password Auth and the reviewed combined rules. Use test-only Cloudinary configuration for image tests. The existing app and rules restrict asset URLs to the configured cloud `cavu5idb`. A different test cloud requires matching test-only configuration in the upload service and test rules. Avoid real contact information and live projects. No rules were published during integration. Older rules without Community grants will deny those operations.

```sh
cd /Users/altibbi/Desktop/gradproject
npx expo start --go --clear
```

Use Expo Go compatible with SDK 58. Scan the same QR code on two devices on the same network. On Android use Expo Go's QR scanner and on iOS use Camera. The application uses the existing personal and veterinarian Community tabs. The standalone preview is not required.

## Model, privacy and trade-offs

| Path | Behavior |
| --- | --- |
| communityPosts/{id} | Authenticated reads. The owner creates, edits and deletes. Author ID, name and professional verification snapshot are validated against Auth and the private profile. A non-null photo must match the Auth picture claim. Content includes text up to 2,000 characters and up to five Cloudinary image references. |
| communityPosts/{id}/comments/{commentId} | Authenticated reads on existing posts. A comment owner can edit text up to 500 characters or delete the comment. Other fields stay immutable except the server edit time. |
| communityPosts/{id}/likes/{uid} | One immutable like per account, removable by that account. Concurrent requests set the intended state. |
| communityPosts/{id}/reports/{uid} | One pending report per reporter. No self-reporting. Only the reporter can get their record. Listing, editing and deletion are denied. |
| communityDeleted/{id} | Atomic deletion marker containing only server time. Prevents recreating the post ID and exposing orphaned children. No client reads. |
| communityContacts/{uid} | Optional normalized number, explicit consent and timestamp. Owner access by default. Only signed-in users with the UID can get an enabled, valid contact. No listing. |
| communityVisibility/{uid} | Authenticated individual gets of a boolean only. Paired with the contact using an atomic batch and getAfter rules. The app reads the actual number from the server on tap. |

- Contact defaults to off. A user can retain a private number while disabling sharing. The setting controls Community only. It does not hide a clinic's published business contact, change appointment details or retract numbers already shared. Never put private information into post text or images.
- The feed listens to 12 posts per page plus one look-ahead row. It uses document cursors, reattaches later pages when boundaries move and stops on blur. Comment ordering and feed ordering use automatic descending createdAt indexes. No composite index or firestore.indexes.json change is needed with default indexing.
- Totals derive from actual engagement records. Cards listen to their likes and comments, so very active posts can cost more reads. Monitor Spark usage. Author data reflects the profile at publication or post edit. Existing comments keep their original identity snapshot.
- Removing a reference does not delete the Cloudinary asset. Deleting a post blocks access to its subcollections but Firestore does not cascade deletions. No automatic cleanup, moderation dashboard, paid service, new runtime or test dependency was added.

## Manual checklist

Use personal accounts A and B and veterinarian V. Check both Android and iOS if available.

- [ ] Sign in and switch accounts. Check both Community tabs, Arabic alignment, safe areas, scrolling, bottom navigation and no prior account's private settings. Check loading, empty feed, offline error and retry.
- [ ] A creates a text-only post, an image-only post and a mixed post. Try blank input, a cancelled picker, denied camera permission and an upload failure. Add up to five images, replace one and remove one. Swipe through landscape and portrait images, check the dots and verify the order on B.
- [ ] Open the keyboard on a small screen. Check composer, comments, settings, reporting and deletion dialogs, Android Back, outside tap, cancel and submit. Edit a post without reuploading retained images. Check edit and delete controls only appear for the author.
- [ ] B likes and unlikes A's post while A watches. Both users add comments. Edit and delete B's comment as B. Confirm A cannot edit or delete B's comment. Check counts and the latest comment after changes.
- [ ] B reports A's post twice. Check only one pending report and no report details visible to A. A deletes a post and B verifies it disappears. Create over 12 test posts, load more, then add and delete near a page boundary from the other device.
- [ ] In حسابي → التواصل في المجتمع save a number with sharing off. B should see no button. Enable with a valid test number, verify the correct WhatsApp target, then disable it while B watches. Verify the contact action disappears. Test a malformed number and clearing the optional field.
- [ ] Publish as V before and after an authorized test verification. Only verified professional posts should have a badge. Check that personal email, license numbers, pet medical history and private contact data are absent from post documents.
- [ ] Follow the [combined Phase 1, 1.5 and 2 checklist](veterinary-booking.md#combined-acceptance-checklist). Verify clinic visibility, search, maps, hours, optional pet selection and both customers racing for one slot. Check one winner, acceptance, rejection, cancellation, release, history, overdue handling, completion, veterinarian Home counts and pet tasks.
- [ ] Repeat registration, clinic edits, license submission, SOS assistance with and without eligible ratings, adoption, Lost & Found, My Pets, manual appointments and health records. Confirm veterinarian assistance stays unrated.

## File inventory

Under `src/features/community/` the integrated screens are `screens/CommunityPostsScreen.js` and `screens/CommunityPostsView.js`. The production components are `AuthorName`, `CommunityCommentsModal`, `CommunityComposerModal`, `CommunityContactSettingsModal`, `CommunityImageSlot`, `CommunityModal`, `CommunityPostCard`, `CommunityReportModal` and `CommunitySettings` in `components/`. Services are `services/communityService.js`, `services/communityFeed.js` and `services/communityWrites.js`. Validation and image handling use `utils/community.js`.

Integration changes are in `src/navigation/VeterinarianNavigator.js`, `src/features/account/screens/AccountScreen.js`, `src/features/veterinarian/components/VeterinarianAccountView.js`, `docs/firestore.rules`, this guide, `tests/community.test.mjs` and `tests/community.rules.emulator.mjs`. The existing personal route already targeted the correct screen. The uncommitted placeholder file remains unused to preserve prior work.
