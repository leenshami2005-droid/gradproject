# Image uploads

The app uploads optional images directly to the configured Cloudinary unsigned
image-upload endpoint. Configure
`EXPO_PUBLIC_CLOUDINARY_CLOUD_NAME` and
`EXPO_PUBLIC_CLOUDINARY_UPLOAD_PRESET` in the root `.env`; `.env.example`
contains the variable names and project values. No API secret or Firebase
Storage is used.

Gallery and camera selections remain local previews until the surrounding form
passes validation and is submitted. The app converts selected photos to JPEG,
limits the longest edge to 1280 pixels, compresses at approximately 80%, and
rejects processed files larger than 5 MB. Firestore stores only Cloudinary
HTTPS URLs and public IDs.

Removing an image clears its Firestore references. The client deliberately
does not delete Cloudinary assets: unsigned client-side deletion would expose
unsafe asset-management capabilities. Replaced or removed uploads can
therefore remain as orphaned Cloudinary assets and require a separately
authorized server-side cleanup process.

The image-field checks in `firestore.rules`, `lost-found.rules`, and
`adoption.rules` must be merged into the matching existing Firestore rules
blocks and reviewed before manually deploying them. Do not replace the active
ruleset with one of these feature fragments.
