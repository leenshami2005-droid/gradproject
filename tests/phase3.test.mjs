import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { completeClinic } from "../src/features/veterinarian/utils/clinic.js";
import { completeRescuer, permissions } from "../src/features/rescuer/cases.js";
import { findPlaces } from "../src/features/sos/utils/placeSearch.js";
import { horizontalDrag, indicatorSlot } from "../src/features/sos/utils/wheel.js";
import { imageHeight, ratingLabel } from "../src/features/community/utils/presentation.js";
import { support, channels } from "../src/config/support.js";

test("professional completeness is independent of permissions", () => {
  const clinic = {
    name: "Clinic",
    location: { latitude: 32, longitude: 35 },
    address: "Amman",
    description: "Animal care",
    workingDays: ["الأحد"],
    openingTime: "09:00",
    closingTime: "12:00",
    services: ["Checkup"],
    whatsappNumber: "+962791234567",
  };
  assert.ok(completeClinic(clinic));
  for (const key of Object.keys(clinic))
    assert.equal(completeClinic({ ...clinic, [key]: undefined }), false, key);
  const r = {
    fullName: "Rescuer",
    experience: "Field work",
    years: 2,
    phone: clinic.whatsappNumber,
    specialties: ["dogs"],
    status: "verified",
  };
  assert.ok(completeRescuer(r));
  assert.equal(completeRescuer({ ...r, experience: "" }), false);
  const p = { verificationStatus: "verified" };
  assert.deepEqual(permissions(p, r), []);
  assert.deepEqual(permissions(p, { ...r, approved: ["dogs", "cats"] }), ["dogs"]);
  assert.deepEqual(permissions({ verificationStatus: "revoked" }, { ...r, approved: ["dogs"] }), []);
});
test("explicit Jordan search yields a readable selectable point and caches it", async () => {
  const point = { latitude: 32.55, longitude: 35.85 };
  const results = await findPlaces(
    "إربد",
    async (q) => {
      assert.match(q, /الأردن/);
      return [point];
    },
    async () => [{ city: "إربد" }],
  );
  assert.deepEqual(results, [{ point, label: "إربد" }]);
  assert.equal(await findPlaces(" إربد "), results);
  assert.deepEqual(await findPlaces("31.24,35.8"), []);
});
test("RTL indicator follows its window, ignores vertical motion and clamps drags", () => {
  assert.deepEqual(
    [80, 32, -5].map((x) => indicatorSlot(x, 64, 3, 5)),
    [3, 5, 7],
  );
  assert.ok(horizontalDrag(-32, 4));
  assert.ok(!horizontalDrag(4, 32));
  assert.ok(!horizontalDrag(1, 0));
});
test("aspect ratios and rating privacy", () => {
  assert.deepEqual(
    [0.5, 1, 2].map((r) => imageHeight(320, r)),
    [640, 320, 160],
  );
  const stats = { ratingCount: 3, average: 4.25 };
  assert.equal(ratingLabel("veterinarian", stats), null);
  assert.equal(ratingLabel("rescuer", {}), null);
  assert.match(ratingLabel("personal", stats), /★ 4.3 .*3/);
});
test("support links allow only valid channel formats", () => {
  assert.deepEqual(channels(support), []);
  assert.deepEqual(channels({ email: "mailto:evil", phone: "javascript:", whatsapp: "123" }), []);
  assert.equal(channels({ email: "support@example.org" }).length, 1);
});
test("single history entry, named optional pet chips and native pin refinement", () => {
  const source = (path) => readFileSync(new URL("../src/features/" + path + ".js", import.meta.url), "utf8");
  const admin = source("admin/screens/AdminLists") + source("admin/screens/AdminDetails");
  assert.equal(admin.match(/navigate\("History"/g)?.length, 1);
  const booking = source("appointments/screens/BookAppointmentScreen");
  assert.doesNotMatch(booking, /<Photo|بدون حيوان/);
  assert.match(booking, /petId === p.id \? null : p.id/);
  const map = source("sos/screens/LocationPickerScreen");
  assert.match(map, /onPress=\{handleMapPress\}/);
  assert.match(map, /animateToRegion/);
  const post = source("community/components/CommunityPostCard");
  assert.match(post, /pagingEnabled/);
  assert.match(post, /open && !ownPost/);
});

import { contactFields } from "../src/config/support.js";
test("official channels can be cleared independently and only open normalized contact URLs",()=>{
  const valid=contactFields({whatsapp:"٠٧٩١٢٣٤٥٦٧",email:" help@example.org "});
  assert.deepEqual(channels(valid).map(pair=>pair[1]),["https://wa.me/962791234567","mailto:help@example.org"]);
  assert.deepEqual(contactFields({whatsapp:" ",email:""}),support);
  assert.equal(channels({...valid,email:""}).length,1);
  for (const email of ["a@-example.org","a..b@example.org","a@example.org?cc=x","name@domain"])
    assert.throws(()=>contactFields({...valid,email}));
  assert.throws(()=>contactFields({...valid,whatsapp:"123"}));
});
