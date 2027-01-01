import { clinicState, completeClinic, visibilityVersion } from "../../veterinarian/utils/clinic.js";
import {completeRescuer, skills} from "../../rescuer/cases.js";
import { collection, doc, runTransaction, serverTimestamp, Timestamp } from "firebase/firestore";
import { publicClinic } from "../../appointments/services/directory.js";

export const actions = {
  correct:"تصحيح تخصصات المنقذ", createStore:"إضافة متجر", editStore:"تعديل متجر", activateStore:"نشر متجر", deactivateStore:"إخفاء متجر",
  hideDanger:"إخفاء البلاغ", restoreDanger:"إظهار البلاغ", releaseDanger:"تحرير المهمة",
  approve: "قبول التوثيق", reject: "رفض التوثيق", revoke: "سحب التوثيق", restore: "استعادة التوثيق",
  disable: "إيقاف ظهور العيادة", enable: "السماح بظهور العيادة", restrict: "تقييد الحساب", lift: "رفع التقييد",
  hidePost: "إخفاء المنشور", restorePost: "استعادة المنشور", hideSOS: "إخفاء حالة الإنقاذ",
  restoreSOS: "استعادة حالة الإنقاذ", dismiss: "رفض الشكوى", resolve: "اعتماد الشكوى",
};
export const durations = { 1: "٢٤ ساعة", 7: "٧ أيام", 30: "٣٠ يوماً", 0: "حتى رفع التقييد" };
export const activeRestriction = (r, now = Date.now()) => r?.status === "active" && r.expiresAt.toMillis() > now;
export const formatted = value => value?.toDate?.().toLocaleString("ar-JO", { timeZone: "Asia/Amman" }) ?? "—";
export const expiration = r => r.days === 0 ? durations[0] : formatted(r.expiresAt);
const decisions = { correct:"verified", approve: "verified", reject: "rejected", revoke: "revoked", restore: "verified" };
const required = ["hideDanger","releaseDanger","restrict","reject","revoke","disable","hidePost","hideSOS"];
export function reasonFor(action, text = "") {
  if (!Object.hasOwn(actions, action)) throw new Error("إجراء غير صالح");
  if (required.includes(action) && !text.trim()) throw new Error("أدخل سبب الإجراء.");
  if (text.trim().length > 500) throw new Error("اختصر السبب إلى ٥٠٠ حرف.");
  return text.trim() || actions[action];
}

function check(condition) {
  if (!condition) throw new Error("تغيّرت البيانات. حدّث الصفحة وراجعها مجدداً.");
}

export async function moderate(db, adminId, input) {
  const { action, id, days, reporter, kind, expected } = input;
  const reason = reasonFor(action, input.reason);
  const audit = doc(collection(db, "moderationAudit"));
  const auditId = audit.id;
  const at = serverTimestamp();
  await runTransaction(db, async tx => {
    let details = {};
    let subjectId = id;
    let targetId = id;
    if (action === "restrict" || action === "lift") {
      const ref = doc(db, "restrictions", id);
      const previous = (await tx.get(ref)).data();
      const account=(await tx.get(doc(db,"users",id))).data();
      if(account?.specialty==="veterinarian"){
        const listing=doc(db,"publicClinics",id);
        const application=(await tx.get(doc(db,"verificationRequests",id))).data();
        const projection=clinicState(account,application).eligible && publicClinic(account);
        if(action==="lift" && projection) tx.set(listing,{...projection,updatedAt:at});
        else tx.delete(listing);
      }
      check(previous?.auditId === expected);
      if (action === "lift") {
        check(activeRestriction(previous));
        tx.update(ref, { status: "lifted", expiresAt: at, auditId });
      } else {
        check([0, 1, 7, 30].includes(days));
        const expiresAt = Timestamp.fromMillis(days ? Date.now() + days * 86400000 : Date.UTC(9999,11,31));
        details = { days, expiresAt };
        tx.set(ref, { uid: id, adminId, startedAt: at, expiresAt, days, reason, status: "active", auditId });
      }
    } else if (action === "dismiss" || action === "resolve") {
      check(["communityPosts", "sos"].includes(kind));
      details = { kind };
      const parent = doc(db, kind, id);
      const ref = doc(parent, kind === "sos" ? "flags" : "reports", reporter);
      const report = (await tx.get(ref)).data();
      check(report?.status === "pending");
      const content = (await tx.get(parent)).data() ||
        (kind === "communityPosts" && (await tx.get(doc(db, "hiddenCommunity", id))).data()?.post);
      const evidence = !content && kind === "communityPosts" &&
        (await tx.get(doc(db, "communityEvidence", id, "items", reporter))).data();
      subjectId = content?.authorId || content?.ownerId || evidence?.authorId || id;
      targetId = id + "/" + reporter;
      tx.update(ref, { status: action === "dismiss" ? "dismissed" : "resolved", reviewedAt: at, auditId });
    } else if (action === "hidePost" || action === "restorePost") {
      const ref = doc(db, "communityPosts", id);
      const hidden = doc(db, "hiddenCommunity", id);
      if (action === "hidePost") {
        const post = (await tx.get(ref)).data();
        check(post && post.updatedAt.isEqual(expected));
        subjectId = post.authorId;
        tx.set(hidden, { post, auditId });
        tx.delete(ref);
      } else {
        const stored = (await tx.get(hidden)).data();
        check(stored && stored.auditId === expected);
        subjectId = stored.post.authorId;
        tx.set(ref, stored.post);
        tx.set(doc(db, "postRestores", id), { auditId });
        tx.delete(hidden);
      }
    } else if (["hideDanger","restoreDanger","releaseDanger"].includes(action)) {
      const ref = doc(db,"dangerReports",id);
      const report = (await tx.get(ref)).data();
      check(report && report.auditId === expected && report.assignmentId === input.assignmentId);
      subjectId = report.ownerId;
      if (action === "releaseDanger") {
        check(report.status === "in_progress");
        tx.update(doc(db,"dangerAssignments",report.assignmentId), {status:"released",reason,endedAt:at,auditId});
        tx.update(ref,{status:"active",assignmentId:null,assignedId:null});
      } else tx.update(ref,{hidden:action === "hideDanger",auditId});
    } else if (action === "hideSOS" || action === "restoreSOS") {
      const ref = doc(db, "sos", id);
      const report = (await tx.get(ref)).data();
      check(report && report.status !== "deleted" && report.auditId === expected);
      subjectId = report.ownerId;
      tx.update(ref, action === "hideSOS"
        ? { status: "hidden", hidden: true, priorStatus: report.status, auditId }
        : { status: report.status === "resolved" ? "resolved" : report.priorStatus, hidden: false, auditId });
    } else {
      const userRef = doc(db, "users", id);
      const vet = (await tx.get(userRef)).data();
      const rescuer = vet?.specialty === "rescuer";
      check((vet?.specialty === "veterinarian" || (rescuer && Object.hasOwn(decisions,action))) && vet.updatedAt.isEqual(expected));
      const listing = doc(db, "publicClinics", id);
      const restricted=!rescuer && activeRestriction((await tx.get(doc(db,"restrictions",id))).data());
      const listed = !rescuer && (await tx.get(listing)).exists();
      const updates = { auditId, updatedAt: at };
      if (Object.hasOwn(decisions, action)) {
        const request = doc(db, "verificationRequests", id);
        const data = (await tx.get(request)).data();
        const status = decisions[action];
        check(vet.verificationStatus === ({ correct:"verified", approve: "pending", reject: "pending", revoke: "verified", restore: "revoked" })[action]);
        const reviewing = ["approve","reject","correct"].includes(action);
        if (reviewing) check(data?.status === (action==="correct"?"verified":"pending") && data.submittedAt.isEqual(input.submittedAt)
          && data.updatedAt.isEqual(input.requestUpdatedAt ?? input.submittedAt));
        if (!rescuer && reviewing) check(clinicState(vet,data).reviewable);
        if(action==="correct") check(rescuer && !data.approved?.length);
        if(status==="verified" && rescuer) {
          if (!input.approved?.length) throw new Error("يرجى اعتماد تخصص واحد على الأقل");
          check(input.approved.every(k=>Object.hasOwn(skills,k) && data.specialties.includes(k)));
          if(action==="approve") check(completeRescuer(data));
        }
        if(status==="verified" && !rescuer){
          if(action==="approve") {
            updates.clinic=data?.clinic;
            updates.clinicPublicationVersion=visibilityVersion;
          }
          check(clinicState(vet,data).paired && clinicState(vet,data).complete && completeClinic(action==="approve"?updates.clinic:vet.clinic));
        }
        if (rescuer) check(data && Array.isArray(input.approved || []));
        if (data) tx.update(request, { ...(reviewing ? {reviewedVersion:data.updatedAt} : {}), ...(rescuer ? {approved:status === "verified" ? input.approved || [] : []} : {}), status, updatedAt: at, auditId, rejectionReason: status === "verified" ? null : reason });
        updates.verificationStatus = status;
      } else {
        const application=(await tx.get(doc(db,"verificationRequests",id))).data();
        check(clinicState(vet,application).eligible);
        updates.clinicDisabled = action === "disable";
        updates.clinicVisibilityReason = updates.clinicDisabled ? reason : "";
      }
      const next = { ...vet, ...updates };
      tx.update(userRef, updates);
      tx.set(doc(db, "badgeBlocks", id), { blocked: next.verificationStatus !== "verified" });
      const projection = !restricted && !rescuer && publicClinic(next);
      if (projection) tx.set(listing, { ...projection, updatedAt: at });
      else if (listed) tx.delete(listing);
    }
    tx.set(audit, { adminId, targetId, subjectId, action, reason, at, ...details });
  });
}
