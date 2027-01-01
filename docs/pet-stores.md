# RIFQ pet store directory

Personal Home → متاجر الحيوانات opens the Arabic directory. It shows published Firestore records, including an empty state when there are none. Search matches name, area, address and Arabic category labels. Select كل الفئات to clear the category filter. Distance uses the existing location context and Haversine helper. When no coordinates are available, the directory remains searchable without a permission prompt. Tap استخدام موقعي للترتيب حسب الأقرب to request location.

Cards show a photo or store icon, location, categories, directions and optional WhatsApp. Details add description, hours, phone, website, Facebook and Instagram when available. Hours are informational. The app makes no open-now claim. There are no products, sales, ratings or owner controls.

## Admin workflow

1. Open لوحة الإدارة → إدارة متاجر الحيوانات. Use publication status, category and text search to check for existing records.
2. Select إضافة متجر or open an existing row. Enter the name, area and address, choose a map point, and select at least one category. Check the address after reverse geocoding.
3. Add optional description, hours, contact details and a photo approved for public use. Verify the phone, WhatsApp consent, links, address, image rights and hours with the business before publication. Use international numbers or local Jordanian format, an HTTP or HTTPS website and direct Instagram or Facebook links. All links are optional. The app trims whitespace, normalizes host case and uses HTTPS for social links. Shared links may include query parameters.
4. New records default to غير منشور. Select منشور and save to publish. Select غير منشور and confirm on save to remove a published record from the directory. Cancelling confirmation leaves the saved record unchanged. A later edit can republish it.
5. Review سجل القرارات for creation, edit, activation and deactivation. If another administrator saves first, reopen the record before applying your changes. The app never hard-deletes stores.

## Data and collection template

Copy a row from [pet-stores.template.json](pet-stores.template.json) per business. Replace null coordinates and fill required fields. Use empty strings for absent optional text. Keep image fields null until a permitted image is uploaded through the editor. This worksheet is for manual preparation. The seed script does not import it.

| Key | Category |
| --- | --- |
| food | أغذية الحيوانات |
| supplies | مستلزمات الحيوانات |
| accessories | إكسسوارات |
| care | العناية والنظافة |
| cats | مستلزمات القطط |
| dogs | مستلزمات الكلاب |
| birds | مستلزمات الطيور |
| fish | مستلزمات الأسماك |
| other | أخرى |

A fictional example of a newly created document at `petStores/{storeId}` follows. The service generates the ID, audit references and server timestamps. The example uses Firestore JavaScript expressions for those values.

```js
const audit = doc(collection(db, "moderationAudit"));
const store = {
  name: "متجر افتراضي للاختبار",
  description: "بيانات خيالية لا تمثل نشاطاً تجارياً",
  area: "منطقة تجريبية",
  address: "عنوان وهمي للتجربة فقط",
  location: { latitude: 31.9, longitude: 35.9 },
  categories: ["food", "cats"],
  phone: "", whatsappNumber: "", hours: "", website: "", instagram: "", facebook: "",
  imageUrl: null, imagePublicId: null, active: false,
  createdAt: serverTimestamp(), updatedAt: serverTimestamp(),
  creationAuditId: audit.id, auditId: audit.id
};
```

Use the editor or `saveStore` to write both records atomically. The example alone cannot be written without its matching audit.

## Access and indexes

- [Combined Firestore rules](firestore.rules) permit authenticated reads of active stores, including by restricted users. Clients query `where("active", "==", true)`. Only existing authorized administrators can list inactive records or write stores. Client deletes are denied.
- The rules check text, category membership and uniqueness, numeric coordinate bounds, optional image and link formats, publication type, immutable creation metadata, server timestamps and a fresh matching audit action. The editor protects against stale revisions in a transaction.
- The creator is the adminId in the creationAuditId entry. The latest updater is the adminId in the auditId entry. Admin UIDs are absent from public documents. Existing moderationAudit access restrictions apply.
- The default single-field active index suffices. Search, category and distance filtering run in memory. No composite index, dependency, paid backend or storage bucket was added.

## Account compatibility

New professional registrations offer veterinarian and rescuer. Client validation and profile creation rules reject pet_shop. Verification writes remain limited to the existing vet and rescuer workflows. Existing pet_shop profiles keep their UID, stored specialty, sign-in and general navigation. They receive no administration rights. Existing request documents remain intact with their existing owner and administrator access. An incomplete draft with a retired specialty keeps its name and Auth UID and prompts for a supported account type. No migration or cleanup is run.

## Local-only seed and Expo Go

Use Node 24 and a disposable local emulator. The default app configuration points to hosted Firebase. Use the explicit local flag below. From the project root run:

```sh
firebase emulators:start --only auth,firestore --project demo-rifq
```

In a second terminal complete [the local admin creation in step 2](admin.md#start-safely-with-local-firebase). In that same shell, with admin_uid set to the local Auth UID, run:

```sh
FIRESTORE_EMULATOR_HOST=127.0.0.1:8080 RIFQ_DEMO_ADMIN_UID="$admin_uid" node scripts/seed-pet-stores.mjs
EXPO_PUBLIC_RIFQ_LOCAL=1 npx expo start --go --clear
```

The script fixes the project to demo-rifq, requires a literal loopback host and port, and uses a mock identity with existing emulator administrator membership. It skips existing sample names, creates two active stores and one inactive store and uses no phone numbers, hours, external uploads or real business data. To test the empty state, start with a clean emulator before seeding.

Use an SDK 58 compatible iOS simulator or Android emulator. For Android, forward both ports with `adb reverse tcp:9099 tcp:9099` and `adb reverse tcp:8080 tcp:8080`. Firebase isolation does not redirect Cloudinary, telephone, WhatsApp or maps. Skip real uploads and calls during isolated testing.

## Manual acceptance checklist

- [ ] Check only veterinarian and rescuer are offered. Confirm a synthetic legacy profile still signs in, can edit its name and cannot manage stores.
- [ ] Check the empty directory. Seed locally, repeat the seed and confirm two published records for personal users and three total in Admin.
- [ ] Check RTL layout, long names, scrolling, keyboard handling, image fallback and category chips on Android and iOS.
- [ ] Browse with location denied. Enable it and check nearest-first order and distances. Search by name, region and category, then clear filters.
- [ ] Add a draft. Try invalid coordinates, missing fields, duplicate taps and malformed contacts. Edit, publish and verify each optional action with controlled test data.
- [ ] Cancel deactivation, then confirm it. Verify disappearance from a second signed-in session, denial of direct access, retained Admin history and successful republication.
- [ ] Test simultaneous edits in two Admin sessions and inspect the audit log. Verify restricted browsing, and smoke-test existing SOS, rescuer, booking, Community, adoption, Lost & Found and pet records.
- [ ] Separately test authorized image replacement and external map, browser and contact handoffs on devices.

## Verification and limitations

Run `node --test tests/*.test.mjs` and, against a fresh local Firestore emulator, `FIRESTORE_EMULATOR_HOST=127.0.0.1:8080 node --test tests/*.emulator.mjs`. Additional checks include Expo lint, TypeScript, mocked rendering, Android and iOS exports, and Git whitespace validation.

The directory reads all matching stores while focused. Larger catalogs will increase Spark reads and memory use. HTTPS link format validation cannot confirm ownership or availability. Image links remain public through Cloudinary even after deactivation or replacement. Removing a listing does not erase downloaded copies. No real business data was collected. Physical-device behavior and live integrations still need manual verification.

## File inventory

Relative to the local backup `.local-backups/pre-stores-20261226-222241.tar.gz`, which preserves tracked and non-ignored untracked work. To recover individual files, extract the archive into a new empty temporary directory and compare it with the working tree. Ignored credentials, dependencies and Git metadata are outside this archive.

### Created

- `docs/pet-stores.md`
- `docs/pet-stores.template.json`
- `scripts/seed-pet-stores.mjs`
- `src/features/stores/Directory.js`
- `src/features/stores/StoreEditor.js`
- `src/features/stores/stores.js`
- `tests/stores.emulator.mjs`
- `tests/stores.test.mjs`

### Modified

- `docs/firestore.rules`
- `docs/registration-profile.rules`
- `docs/registration.md`
- `src/features/admin/screens/AdminLists.js`
- `src/features/admin/services/moderation.js`
- `src/features/appointments/components/Controls.js`
- `src/features/auth/utils/registration.js`
- `src/features/home/components/Services.js`
- `src/features/sos/screens/LocationPickerScreen.js`
- `src/navigation/AdminNavigator.js`
- `src/navigation/AppNavigator.js`
- `src/shared/components/LineIcon.js`
- `tests/registration.test.mjs`
- `tests/veterinarian.test.mjs`
