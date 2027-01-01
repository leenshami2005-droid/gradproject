import test from "node:test";
import assert from "node:assert/strict";
import {
  COMMUNITY_COMMENT_LIMIT,
  COMMUNITY_IMAGE_LIMIT,
  COMMUNITY_POST_TEXT_LIMIT,
  communityInitials,
  uploadedImages,
  communityReportReasons,
  prepareCommunityComment,
  prepareCommunityContact,
  prepareCommunityPost,
  prepareCommunityReport,
} from "../src/features/community/utils/community.js";

test("post validation supports text-only, image-only, and combined posts", () => {
  const image = { uri: "file:///photo.jpg", imagePublicId: null };
  assert.deepEqual(prepareCommunityPost("  مرحبًا  ", []), { text: "مرحبًا", images: [] });
  assert.deepEqual(prepareCommunityPost("   ", [image]), { text: "", images: [image] });
  assert.deepEqual(prepareCommunityPost("مرحبًا", [image]), { text: "مرحبًا", images: [image] });
});

test("post validation prevents empty submissions, invalid images, and over-limit content", () => {
  assert.throws(() => prepareCommunityPost("  ", []), /أضف نصًا أو صورة/);
  assert.throws(() => prepareCommunityPost("نص", [{}]), /صورة غير صالحة/);
  assert.throws(() => prepareCommunityPost("نص", Array(COMMUNITY_IMAGE_LIMIT + 1).fill({ uri: "x" })), /5 صور/);
  assert.throws(() => prepareCommunityPost("x".repeat(COMMUNITY_POST_TEXT_LIMIT + 1), []), /2000 حرف/);
});

test("comments are trimmed, required, and length-limited", () => {
  assert.equal(prepareCommunityComment("  شكرًا  "), "شكرًا");
  assert.throws(() => prepareCommunityComment("  "), /اكتب تعليقًا/);
  assert.throws(() => prepareCommunityComment("x".repeat(COMMUNITY_COMMENT_LIMIT + 1)), /500 حرف/);
});

test("contact stays disabled unless explicitly enabled with a valid normalized number", () => {
  assert.deepEqual(prepareCommunityContact("", false), { whatsappNumber: null, allowWhatsApp: false });
  assert.deepEqual(prepareCommunityContact("079 123 4567", true), {
    whatsappNumber: "+962791234567",
    allowWhatsApp: true,
  });
  assert.throws(() => prepareCommunityContact("", true), /أضف رقم واتساب/);
  assert.throws(() => prepareCommunityContact("123", false), /رقم واتساب صحيح/);
});

test("reports use only the approved reasons and bound optional explanations", () => {
  assert.equal(communityReportReasons.length, 5);
  assert.deepEqual(prepareCommunityReport("أخرى", "  تفاصيل  "), {
    reason: "أخرى",
    explanation: "تفاصيل",
  });
  assert.throws(() => prepareCommunityReport("سبب غير معتمد", ""), /سببًا صالحًا/);
  assert.throws(() => prepareCommunityReport("أخرى", "x".repeat(501)), /500 حرف/);
});

test("author initials handle missing and multi-word names", () => {
  assert.equal(communityInitials("ليلى الشامي"), "لا");
  assert.equal(communityInitials(""), "ر");
});

test("saving multiple images preserves order, reuses existing Cloudinary IDs and drops local metadata", async () => {
  const existing = "https://res.cloudinary.com/cavu5idb/image/upload/a.jpg";
  const added = "https://res.cloudinary.com/cavu5idb/image/upload/b.jpg";
  const images = [{ uri: existing, imagePublicId: "a" }, { uri: "file:///camera.jpg" }];
  const calls = [];
  const saved = await uploadedImages(images, async (uri, id) => {
    calls.push([uri, id]);
    return { imageUrl: id ? uri : added, imagePublicId: id || "b", privatePath: "local" };
  });
  assert.deepEqual(calls, [[existing, "a"], ["file:///camera.jpg", undefined]]);
  assert.deepEqual(saved, [{ imageUrl: existing, imagePublicId: "a" }, { imageUrl: added, imagePublicId: "b" }]);
  await assert.rejects(uploadedImages(images, async () => ({ imageUrl: added })));
  assert.deepEqual(await uploadedImages([], () => assert.fail("unnecessary upload")), []);
});
