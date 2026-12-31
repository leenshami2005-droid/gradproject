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
rejects processed files larger than 5 MB. If conversion fails, the original
can be sent only when its MIME type and signature agree on JPEG, PNG or WebP,
it is readable, both limits hold, and no EXIF or XMP signature is detected. HEIC must convert successfully. Native file access is imported
statically so a submission never has to fetch a Metro module for this step. Firestore stores only Cloudinary
HTTPS URLs and public IDs.

Removing an image clears its Firestore references. The client deliberately
does not delete Cloudinary assets: unsigned client-side deletion would expose
unsafe asset-management capabilities. Replaced or removed uploads can
therefore remain as orphaned Cloudinary assets and require a separately
authorized server-side cleanup process.

The combined `firestore.rules` mirrors the manually published rules for all four
features. It validates Cloudinary URLs and public IDs with `validAnimalImage`.
New uploads save both references. The published rules allow a missing public ID
for compatibility. Clear both fields with null when removing a photo.

The older `lost-found.rules` and `adoption.rules` fragments use different image
checks. Do not append them to the combined file.
