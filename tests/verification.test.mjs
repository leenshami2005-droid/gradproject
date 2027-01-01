import assert from "node:assert/strict";
import test from "node:test";
import { canEditVerification, eligibleForSubmission, licenseError, licenseFields } from "../src/features/verification/utils/verification.js";
import { mayOfferVeterinaryHelp } from "../src/features/sos/utils/rescueOffers.js";
import { confirmationOnly, selectionForOffer, validSelections, withinClosureBudget } from "../src/features/sos/utils/reliability.js";

test("both numbers are required and only trimmed license fields are submitted", () => {
  for (const value of ["أ/١٢٣", "VA-249", "۱۲۳"]) assert.equal(licenseError(value), "");
  for (const value of ["", "  ", "not a number", "2\n3", "1".repeat(81), null]) {
    assert.throws(() => licenseFields({ practiceLicenseNumber: value, clinicLicenseNumber: "123" }));
    assert.throws(() => licenseFields({ practiceLicenseNumber: "123", clinicLicenseNumber: value }));
  }
  assert.deepEqual(licenseFields({ practiceLicenseNumber: " ٠١٢ ", clinicLicenseNumber: " B-23 ", status: "verified" }),
    { practiceLicenseNumber: "٠١٢", clinicLicenseNumber: "B-23" });
});

test("verification eligibility and veterinary assistance are distinct permissions", () => {
  assert.equal(mayOfferVeterinaryHelp({ accountType: "personal", verificationStatus: "not_required" }), true);
  for (const specialty of ["veterinarian", "pet_shop", "rescuer"]) {
    for (const verificationStatus of ["unverified", "pending", "verified", "rejected", "revoked"]) {
      assert.equal(canEditVerification(verificationStatus), ["unverified", "pending", "rejected"].includes(verificationStatus));
      assert.equal(eligibleForSubmission(verificationStatus), ["unverified", "rejected"].includes(verificationStatus));
      assert.equal(mayOfferVeterinaryHelp({ accountType: "professional", specialty, verificationStatus }),
        specialty === "veterinarian" && verificationStatus === "verified");
    }
  }
});

test("veterinary confirmations drop stale feedback while personal and rescue selections retain it", () => {
  const offer = { helperId: "vet", assistanceType: "veterinary" };
  const feedback = { helperId: "vet", stars: 5, comment: "thanks" };
  for (const item of [offer, { ...offer, professionalRole: "veterinarian" },
    { ...offer, assistanceType: "transport", professionalRole: "veterinarian" }]) {
    assert.ok(confirmationOnly(item));
    const selected = selectionForOffer(item, feedback);
    assert.deepEqual(selected, { helperId: "vet", confirmationOnly: true });
    assert.ok(validSelections([selected], "owner"));
    assert.equal(validSelections([{ ...selected, stars: 3 }], "owner"), false);
    assert.equal(validSelections([{ ...selected, comment: "review" }], "owner"), false);
    assert.equal(withinClosureBudget(Array(5).fill(selected)), false);
  }
  assert.equal(selectionForOffer({ ...offer, ratingEligible: true, personalCoordination: true }, feedback), feedback);
  assert.equal(selectionForOffer({ ...offer, ratingEligible: true, assistanceType: "rescue" }, feedback), feedback);
});

test("legacy offer feedback budgets include profile and comment checks", () => {
  const select = feedback => selectionForOffer({assistanceType:"transport"}, feedback);
  const plain = select({helperId:"a"});
  const comment = select({helperId:"b",comment:"thanks"});
  assert.equal(withinClosureBudget([plain,plain,plain,plain]),true);
  assert.equal(withinClosureBudget([plain,comment,comment]),false);
  assert.equal(withinClosureBudget([plain,{...comment,stars:4},{...comment,stars:5}]),true);
});
