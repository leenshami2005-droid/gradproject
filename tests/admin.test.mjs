import test from "node:test";
import assert from "node:assert/strict";
import { activeRestriction, reasonFor } from "../src/features/admin/services/moderation.js";
import { publicClinic } from "../src/features/appointments/services/directory.js";
import { completeProfile, isVeterinarian, normalizeRegistration } from "../src/features/auth/utils/registration.js";
import { eligibleForSubmission } from "../src/features/verification/utils/verification.js";

test("restriction becomes inactive at the exact deadline, and manual removal takes priority",()=>{
  const r={status:"active",expiresAt:{toMillis:()=>100}};
  assert.ok(activeRestriction(r,99));
  assert.equal(activeRestriction(r,100),false);
  assert.equal(activeRestriction({...r,status:"lifted"},99),false);
  assert.equal(activeRestriction(null),false);
});
test("destructive decisions require a meaningful bounded reason",()=>{
  for(const action of ["reject","restrict","revoke","hidePost","hideSOS","disable"]) {
    assert.throws(()=>reasonFor(action,"  "));
    assert.equal(reasonFor(action," سبب "),"سبب");
  }
  assert.throws(()=>reasonFor("promote","reason"));
  assert.throws(()=>reasonFor("lift","a".repeat(501)));
});
test("revocation preserves vet navigation and cannot be bypassed via registration or resubmission",()=>{
  const profile={uid:"v", name:"Test", email:"test@example.com", accountType:"professional",
    specialty:"veterinarian",verificationStatus:"revoked",createdAt:1,updatedAt:2,
    clinic:{name:"clinic",location:{latitude:31,longitude:36},services:["فحص"],workingDays:["السبت"],
      openingTime:"09:00",closingTime:"15:00",whatsappNumber:"+962791234567"}};
  assert.ok(completeProfile(profile,"v"));
  assert.ok(isVeterinarian(profile));
  assert.equal(eligibleForSubmission("revoked"),false);
  assert.equal(publicClinic(profile),null);
  assert.equal(publicClinic({...profile,verificationStatus:"verified",clinicDisabled:true}),null);
  assert.throws(()=>normalizeRegistration({accountType:"admin",name:"fake"}));
});
