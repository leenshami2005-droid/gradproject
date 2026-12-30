import assert from "node:assert/strict";
import test from "node:test";
import { petImageUri, petPayload } from "../src/features/pets/utils/petPayload.js";

const photo = {
  imageUrl: "https://res.cloudinary.com/cavu5idb/image/upload/v1/pets/cat.jpg",
  imagePublicId: "pets/cat",
};
const empty = { imageUrl: null, imagePublicId: null };

test("create keeps only pet fields and the Cloudinary pair", () => {
  assert.deepEqual(petPayload({
    name: "Cat", image: photo.imageUrl, imageUri: "file:///cat", ownerId: "other",
    id: "ignored", createdAt: 0, ...photo,
  }), { name: "Cat", ...photo });
  assert.deepEqual(petPayload({ image: "content://cat" }), empty);
});

test("reject local, foreign and incomplete references before a write", () => {
  for (const editing of [true, false]) {
    for (const imageUrl of ["file:///cat", "content://cat", "blob:cat", "ph:cat", "data:image/jpeg", "https://example.org/cat"]) {
      assert.throws(() => petPayload({ ...photo, imageUrl }, editing));
    }
    for (const imagePublicId of [null, "", "a".repeat(256)]) {
      assert.throws(() => petPayload({ ...photo, imagePublicId }, editing));
    }
    assert.throws(() => petPayload({ imagePublicId: "cat" }, editing));
  }
});

test("partial edits preserve legacy photos, replacements and removals clear the fallback", () => {
  const legacy = { image: "https://example.org/old.jpg" };
  const edited = { ...legacy, ...petPayload({ name: "Cat" }, true) };
  assert.equal(petImageUri(edited), legacy.image);
  assert.equal(petImageUri({ ...legacy, ...photo }), photo.imageUrl);
  const replaced = { ...edited, ...petPayload(photo, true) };
  assert.equal(petImageUri(replaced), photo.imageUrl);
  assert.equal(replaced.imagePublicId, photo.imagePublicId);
  assert.equal(replaced.image, null);
  assert.equal(petImageUri({ ...replaced, ...petPayload(empty, true) }), null);
});
