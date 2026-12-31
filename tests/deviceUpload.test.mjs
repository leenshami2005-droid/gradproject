import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

// Exercise the real native service with isolated file, codec and network boundaries.
const source = readFileSync("src/shared/services/cloudinaryImageService.js", "utf8");
function service({ invalidFirst = false, metadata = "", fail = false, size = 12, width = 800, type = "image/jpeg" } = {}) {
  const calls = [];
  const codec = { SaveFormat: { JPEG: "jpeg" }, ImageManipulator: {
    manipulate(uri, bounds) {
      assert.equal(bounds.maxWidth, 1280);
      if (fail) throw Error("codec");
      return { release() {}, renderAsync: async () => ({ release() {}, saveAsync: async options => {
        assert.deepEqual(options, { format: "jpeg", compress: 0.8 });
        return { uri: "file:///compressed.jpg" };
      } }) };
    },
  } };
  const load = Function("File","ImageManipulator","Platform","Image","fetch","process",
    source.replace(/^import .*$/gm, "").replaceAll("export ", "") + "\nreturn uploadImage;");
  const upload = load(class extends Blob {
    constructor(uri) {
      super([new Uint8Array([255,216,255]), metadata, new Uint8Array(size-3)], { type });
      calls.push(uri);
    }
  }, codec, { OS: "ios" }, { getSize: async () => ({ width, height: 800 }) }, async (_, { body }) => {
    calls.push(body.get("file").name);
    if (invalidFirst && calls.length === 2) {
      return { ok: true, json: async () => ({ secure_url: "https://res.cloudinary.com/cavu5idb/image/upload/a.heic", public_id: "a" }) };
    }
    return { ok: true, json: async () => ({ secure_url: "https://res.cloudinary.com/cavu5idb/image/upload/a.jpg", public_id: "a" }) };
  }, { env: { EXPO_PUBLIC_CLOUDINARY_CLOUD_NAME: "test", EXPO_PUBLIC_CLOUDINARY_UPLOAD_PRESET: "test" } });
  return { upload, calls };
}

test("HEIC input, JPEG upload, coalescing and retry after persistence failure", async () => {
  const { upload, calls } = service();
  const uri = "file:///camera.heic";
  const one = upload(uri);
  assert.equal(one, upload(uri));
  assert.equal((await one).imagePublicId, "a");
  await upload(uri);
  assert.deepEqual(calls, ["file:///compressed.jpg", "upload.jpg"]);
});

test("fallback requires verified type, size and dimensions", async () => {
  const uri = "file:///photo.jpg";
  await service({ fail: true }).upload(uri);
  for (const options of [{ metadata: "Exif" }, { size: 5242881 }, { width: 1281 }, { type: "image/heic" }, { type: "image/png" }]) {
    const { upload, calls } = service({ fail: true, ...options });
    await assert.rejects(upload(uri), /[ء-ي]/);
    assert.deepEqual(calls, [uri]);
  }
});

test("invalid provider metadata yields an Arabic error and permits a fresh upload", async () => {
  const { upload, calls } = service({ invalidFirst: true });
  await assert.rejects(upload("file:///photo.jpg"), /بيانات غير صالحة/);
  assert.equal((await upload("file:///photo.jpg")).imagePublicId, "a");
  assert.equal(calls.length, 4);
});
