import { readFile } from "node:fs/promises";
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { initializeApp, deleteApp } from "firebase/app";
import { connectFirestoreEmulator, getFirestore, doc, collection, query, where,
  getDocs, getDocFromServer, setDoc, deleteDoc, updateDoc, serverTimestamp, setLogLevel, writeBatch } from "firebase/firestore";
import { moderate } from "../src/features/admin/services/moderation.js";
const host = process.env.FIRESTORE_EMULATOR_HOST;
assert.match(host ?? "", /^127\.0\.0\.1:\d+$/);
// Separate namespace prevents concurrent moderation fixtures shifting the feed pagination suite.
const projectId = "demo-rescuer-" + randomUUID().slice(0,8);
const apps = [];
setLogLevel("silent");
function client(uid = randomUUID()) {
  const app = initializeApp({ projectId }, randomUUID());
  apps.push(app);
  const db = getFirestore(app);
  connectFirestoreEmulator(db, "127.0.0.1", Number(host.split(":")[1]),
    { mockUserToken: uid === "owner" ? uid : { sub: uid, email: uid+"@example.com" } });
  return { uid, db };
}
const root = client("owner"), admin = client();
const ref = (user, ...path) => doc(user.db, ...path);
const read = async (user, ...path) => (await getDocFromServer(ref(user, ...path))).data();
const deny = p => assert.rejects(p, { code: "permission-denied" });
const stamp = serverTimestamp;
const act = (action,id,extra={}) => moderate(admin.db,admin.uid,{ action,id,reason:"مراجعة", ...extra });
const phone = "+962791234567";
before(async () => {
  const content = await readFile(new URL("../docs/firestore.rules",import.meta.url),"utf8");
  const response = await fetch("http://"+host+"/emulator/v1/projects/"+projectId+":securityRules", {
    method:"PUT", redirect:"error", body:JSON.stringify({rules:{files:[{content}]}}),
  });
  assert.ok(response.ok,await response.text());
  await setDoc(ref(root,"administrators",admin.uid), { active:true });
});
after(() => Promise.all(apps.map(app=>deleteApp(app))));
import { editPending } from "../src/features/verification/services/editPending.js";
import {dangerLocation,apply,accept,available,finish,publishDanger,cancel} from "../src/features/rescuer/cases.js";
import {profileFields} from "../src/features/auth/utils/registration.js";
const form={fullName:"منقذ رفق",years:"5",specialties:["dogs","snakes"],phone,experience:"إنقاذ",evidence:"مرجع"};
const report={category:"snakes",description:"أفعى قرب الشجرة",area:"عمان",phone,address:"شارع الجامعة",location:{latitude:31.976,longitude:35.94}};
async function register(personal=false){
  const u=client();
  await setDoc(ref(u,"users",u.uid),profileFields({...u,email:u.uid+"@example.com"},
    {name:"اختبار",accountType:personal?"personal":"professional",specialty:personal?null:"rescuer"},stamp));
  if(!personal) await apply(u.db,u.uid,form);
  return u;
}
async function review(u,action="approve",approved=["snakes"]){
  const {updatedAt:expected}=await read(admin,"users",u.uid);
  const {submittedAt,updatedAt:requestUpdatedAt}=await read(admin,"verificationRequests",u.uid);
  return act(action,u.uid,{expected,submittedAt,requestUpdatedAt,approved});
}
async function setup(){
  const p=await register(true), a=await register();
  await review(a);
  const id=await publishDanger(p.db,p.uid,report);
  return {p,a,id};
}
const take=(a,id)=>accept(a.db,a.uid,id);
const secret=(u,id)=>read(u,"dangerReports",id,"private","details");
test("private applications, explicit authorization, correction and approved request lock",async()=>{
  const a=await register();
  await deny(read(client(),"verificationRequests",a.uid));
  await deny(apply(a.db,a.uid,form));
  await deny(updateDoc(ref(a,"users",a.uid),{verificationStatus:"verified",updatedAt:stamp()}));
  await assert.rejects(review(a,"approve",["wildlife"]));
  await assert.rejects(review(a,"approve",[]));
  await review(a,"reject");
  await apply(a.db,a.uid,{...form,evidence:"تصحيح"});
  await review(a);
  await deny(updateDoc(ref(a,"verificationRequests",a.uid),{approved:["dogs"]}));
  await deny(apply(a.db,a.uid,{...form,years:"6"}));
  assert.deepEqual((await read(a,"verificationRequests",a.uid)).approved,["snakes"]);
  assert.equal((await read(a,"badgeBlocks",a.uid)).blocked,false);
  await deny(setDoc(ref(a,"badgeBlocks",a.uid),{blocked:true}));
});
test("private location, matching discovery query, ownership, restrictions and cancellation",async()=>{
  const {p,a,id}=await setup(), b=await register();
  await deny(publishDanger(a.db,a.uid,report));
  await deny(secret(a,id));
  await deny(read(client(),"dangerReports",id));
  await deny(take(b,id));
  await review(b,"approve",["dogs"]);
  await deny(take(b,id));
  assert.ok((await getDocs(available(a.db,["snakes"]))).docs.some(d=>d.id===id));
  await deny(getDocs(collection(a.db,"dangerReports")));
  await deny(updateDoc(ref(p,"dangerReports",id),{status:"in_progress",assignedId:p.uid}));
  await act("restrict",a.uid,{days:1});
  await deny(take(a,id));
  await cancel(p.db,id);
  await deny(cancel(p.db,id));
});
test("one winner, revocation, release, reassignment and immutable completion",async()=>{
  const {p,a,id}=await setup(), b=await register();
  await review(b);
  const results=await Promise.allSettled([a,b].map(u=>take(u,id)));
  assert.equal(results.filter(r=>r.status==="fulfilled").length,1,JSON.stringify(results));
  const [u,v]=results[0].value?[a,b]:[b,a];
  const job={reportId:id,id:results.find(r=>r.value).value};
  assert.equal((await secret(u,id)).phone,phone);
  await deny(secret(v,id));
  await deny(cancel(p.db,id));
  assert.equal((await read(p,"dangerAssignments",job.id)).rescuerId,u.uid);
  const first=(await read(p,"dangerReports",id)).firstAcceptedAt;
  await review(u,"revoke");
  await deny(secret(u,id));
  await deny(finish(u.db,job,{outcome:"safe"}));
  await finish(u.db,job,{reason:"طارئ"});
  await review(u,"restore");
  const next={reportId:id,id:await take(v,id)};
  await deny(finish(u.db,job,{reason:"تكرار"}));
  const forged=writeBatch(v.db);
  forged.update(ref(v,"dangerReports",id),{status:"resolved"});
  forged.update(ref(v,"dangerAssignments",next.id),{status:"resolved",outcome:"missing",notes:"",successful:true,referred:false,endedAt:stamp()});
  await deny(forged.commit());
  await finish(v.db,next,{outcome:"referred"});
  await deny(finish(v.db,next,{outcome:"safe"}));
  await deny(secret(v,id));
  await deny(read(p,"dangerAssignments",next.id));
  assert.equal((await read(p,"dangerReports",id)).outcome,"referred");
  assert.ok(first.isEqual((await read(p,"dangerReports",id)).firstAcceptedAt));
  await deny(updateDoc(ref(p,"dangerReports",id),{status:"active"}));
});
test("audited visibility and administrative release",async()=>{
  const {a,id}=await setup();
  await deny(updateDoc(ref(admin,"dangerReports",id),{hidden:true}));
  await act("hideDanger",id,{assignmentId:null});
  await deny(take(a,id));
  const {auditId}=await read(admin,"dangerReports",id);
  await deny(deleteDoc(ref(admin,"moderationAudit",auditId)));
  await act("restoreDanger",id,{expected:auditId,assignmentId:null});
  const assignmentId=await take(a,id);
  await act("releaseDanger",id,{assignmentId,expected:(await read(admin,"dangerReports",id)).auditId});
  assert.equal((await read(a,"dangerAssignments",assignmentId)).status,"released");
});
test("restriction mid-case blocks private data but permits release, no stale rights",async()=>{
  const {p,a,id}=await setup();
  const job={reportId:id,id:await take(a,id)};
  await act("restrict",a.uid,{days:1});
  await deny(secret(a,id));
  await deny(finish(a.db,job,{outcome:"safe"}));
  await finish(a.db,job,{reason:"تقييد"});
  await deny(read(p,"dangerAssignments",job.id));
  await deny(take(a,id));
  await cancel(p.db,id);
});
test("multi-specialty query and validated safe completion",async()=>{
  const {p,id}=await setup(), u=await register();
  await review(u,"approve",form.specialties);
  assert.ok((await getDocs(available(u.db,form.specialties))).docs.some(d=>d.id===id));
  const job={reportId:id,id:await take(u,id)};
  await deny(updateDoc(ref(u,"dangerReports",id),{status:"resolved"}));
  await deny(updateDoc(ref(u,"dangerReports",id,"private","details"),{phone}));
  await finish(u.db,job,{outcome:"safe",notes:"أمان"});
  await deny(read(p,"dangerAssignments",job.id));
  assert.equal((await read(u,"dangerAssignments",job.id)).successful,true);
  await deny(updateDoc(ref(u,"dangerAssignments",job.id),{successful:false}));
});
test("hidden assignment remains releasable, private contact and completion disabled",async()=>{
  const {a,id,p}=await setup();
  const assignmentId=await take(a,id);
  await act("hideDanger",id,{assignmentId});
  await deny(read(p,"dangerAssignments",assignmentId));
  await deny(secret(a,id));
  await deny(finish(a.db,{id:assignmentId,reportId:id},{outcome:"safe"}));
  const r=await read(p,"dangerReports",id);
  assert.equal(r.status,"in_progress");
  await act("releaseDanger",id,{assignmentId,expected:r.auditId});
  assert.equal((await read(p,"dangerReports",id)).hidden,true);
  await deny(take(a,id));
});
test("direct forged assignments fail even if a client skips the accept transaction",async()=>{
  const {a,id,p}=await setup();
  const pending=await register(), other=await register(), restricted=await register();
  await review(other,"approve",["dogs"]);
  await review(restricted);
  await act("restrict",restricted.uid,{days:1});
  for(const u of [p,pending,other,restricted]){
    const batch=writeBatch(u.db);
    const key=randomUUID();
    batch.update(ref(u,"dangerReports",id),{assignedId:u.uid,assignmentId:key,status:"in_progress",firstAcceptedAt:stamp()});
    batch.set(ref(u,"dangerAssignments",key),{category:report.category,reportId:id,phone,organization:"",
      years:5,fullName:form.fullName,rescuerId:u.uid,acceptedAt:stamp(),status:"in_progress"});
    await deny(batch.commit());
  }
  await deny(updateDoc(ref(a,"dangerReports",id),{assignedId:a.uid,assignmentId:"fake",status:"in_progress",firstAcceptedAt:stamp()}));
  assert.equal((await read(p,"dangerReports",id)).status,"active");
  assert.ok((await getDocs(query(collection(p.db,"dangerReports"),where("ownerId","==",p.uid)))).size);
  const key=await take(a,id);
  await deny(read(other,"dangerAssignments",key));
  assert.equal((await getDocs(query(collection(a.db,"dangerAssignments"),where("rescuerId","==",a.uid)))).size,1);
});
test("creation binds private coordinates to summary and forbids contact fields in discovery",async()=>{
  const {p,id}=await setup();
  const summary=await read(p,"dangerReports",id), details=await secret(p,id);
  for(const patch of [{phone},{latCell:0},{ownerId:"someone"},{hidden:true},{description:phone},{firstAcceptedAt:stamp()}]){
    const key=randomUUID(), batch=writeBatch(p.db);
    batch.set(ref(p,"dangerReports",key),{...summary,createdAt:stamp(),...patch});
    batch.set(ref(p,"dangerReports",key,"private","details"),details);
    await deny(batch.commit());
  }
  await deny(setDoc(ref(p,"dangerReports",randomUUID()),{...summary,createdAt:stamp()}));
});

test("pending rescuer edits are versioned, private and cannot grant specialties",async()=>{
  const u=await register(), other=await register();
  const path=["verificationRequests",u.uid];
  const original=await read(u,...path), expected=(await read(admin,"users",u.uid)).updatedAt;
  await editPending(u.db,u.uid,original,{...form,years:9,specialties:["dogs"],approved:["dogs"]});
  const latest=await read(u,...path);
  assert.equal(latest.status,"pending");
  assert.deepEqual(latest.approved,[]);
  assert.equal(latest.years,9);
  assert.ok(original.submittedAt.isEqual(latest.submittedAt));
  await assert.rejects(act("approve",u.uid,{expected,submittedAt:original.submittedAt,
    requestUpdatedAt:original.updatedAt,approved:["dogs"]}),/تغيّرت/);
  await assert.rejects(editPending(u.db,u.uid,original,form),/تغيّر/);
  const patch={years:7,updatedAt:stamp()};
  await deny(updateDoc(ref(other,...path),patch));
  for(const extra of [{ownerId:other.uid},{approved:["dogs"]},{years:-1},{submittedAt:stamp()},{status:"verified"}])
    await deny(updateDoc(ref(u,...path),{...patch,...extra}));
  await review(u,"approve",["dogs"]);
  await deny(updateDoc(ref(u,...path),patch));
  await review(u,"revoke");
  await deny(updateDoc(ref(u,...path),patch));
});

test("map-only danger reports retain exact coordinates privately and appear in owner history",async()=>{
  const p=await register(true), other=await register(true), a=await register();
  const pin={latitude:0,longitude:-35.912345};
  const id=await publishDanger(p.db,p.uid,{...report,...dangerLocation(pin,null)});
  const own=query(collection(p.db,"dangerReports"),where("ownerId","==",p.uid));
  assert.equal((await getDocs(own)).docs[0].id,id);
  await deny(secret(other,id));
  await review(a);
  await deny(secret(a,id));
  const job=await take(a,id);
  assert.equal((await secret(a,id)).longitude,pin.longitude);
  await finish(a.db,{id:job,reportId:id},{outcome:"safe",notes:"تم"});
  await deny(read(p,"dangerAssignments",job));
  assert.equal((await read(p,"dangerReports",id)).outcome,"safe");
  await deny(secret(a,id));
});

test("legacy empty permissions require an explicit audited correction",async()=>{
  const a=await register();
  await review(a);
  await updateDoc(ref(root,"verificationRequests",a.uid),{approved:[]});
  await deny(getDocs(available(a.db,["dogs"])));
  await review(a,"correct",["dogs"]);
  const r=await read(a,"verificationRequests",a.uid);
  assert.equal((await read(admin,"moderationAudit",r.auditId)).action,"correct");
  await getDocs(available(a.db,["dogs"]));
  await deny(getDocs(available(a.db,["snakes"])));
  await assert.rejects(review(a,"correct",["snakes"]));
});

test("rules block empty or unrequested approval even with a matching audit and current version",async()=>{
  const u=await register();
  const original=await read(u,"verificationRequests",u.uid);
  await editPending(u.db,u.uid,original,{...form,evidence:""});
  const current=await read(u,"verificationRequests",u.uid);
  for(const approved of [[],["cats"],["dogs","dogs"]]){
    const batch=writeBatch(admin.db), audit=doc(collection(admin.db,"moderationAudit"));
    const decision={status:"verified",reviewedVersion:current.updatedAt,auditId:audit.id,updatedAt:stamp(),approved};
    batch.update(ref(admin,"verificationRequests",u.uid),decision);
    batch.update(ref(admin,"users",u.uid),{verificationStatus:"verified",auditId:audit.id,updatedAt:stamp()});
    batch.set(ref(admin,"badgeBlocks",u.uid),{blocked:false});
    batch.set(audit,{action:"approve",targetId:u.uid,subjectId:u.uid,adminId:admin.uid,reason:"review",at:stamp()});
    await deny(batch.commit());
  }
  await review(u);
  const {accounts}=await import("../src/features/admin/services/queries.js");
  const rows=(await accounts(admin.db,{rescuers:true,filter:"verified"})).rows;
  assert.ok(rows.length && rows.every(r=>r.specialty==="rescuer" && r.verificationStatus==="verified"));
});

import {recoverPending} from "../src/features/verification/services/recoverPending.js";
import {completeRescuer,skills} from "../src/features/rescuer/cases.js";

test("orphan rescuer can only recreate a private pending application once",async()=>{
  const u=await register(),other=await register();
  await deleteDoc(ref(root,"verificationRequests",u.uid));
  await deleteDoc(ref(root,"badgeBlocks",u.uid));
  const profile=await read(u,"users",u.uid);
  const raw=(actor,patch)=>{
    const batch=writeBatch(actor.db);
    batch.set(ref(actor,"badgeBlocks",u.uid),{blocked:true});
    batch.set(ref(actor,"verificationRequests",u.uid),{...form,years:5,organization:"",approved:[],ownerId:u.uid,specialty:"rescuer",
      status:"pending",rejectionReason:null,submittedAt:stamp(),updatedAt:stamp(),...patch});
    return batch.commit();
  };
  await deny(raw(other,{}));
  for(const bad of [{status:"verified"},{approved:["dogs"]},{specialties:[]},{experience:""},{ownerId:other.uid},{specialty:"veterinarian"}])
    await deny(raw(u,bad));
  const submit=()=>recoverPending(u.db,u.uid,"rescuer",{...form,evidence:""});
  const race=await Promise.allSettled([submit(),submit()]);
  assert.equal(race.filter(r=>r.status==="fulfilled").length,1,String(race[0].reason));
  assert.deepEqual(await read(u,"users",u.uid),profile);
  await deny(raw(u,{}));
  await deny(getDocs(available(u.db,["dogs"])));
  await review(u,"approve",["dogs"]);
  await getDocs(available(u.db,["dogs"]));
  await deny(getDocs(available(u.db,["snakes"])));
  await assert.rejects(submit());
});

for(const subset of [["dogs"],["snakes","wildlife"]]) test("legacy six requested, zero approved, no narrative, correction "+subset.join(),async()=>{
  const {a,id}=await setup();
  const assignment=await take(a,id);
  const originalJob=await read(a,"dangerAssignments",assignment);
  const {experience,...previous}=await read(a,"verificationRequests",a.uid);
  const audit=await read(admin,"moderationAudit",previous.auditId);
  const legacy={...previous,specialties:Object.keys(skills),approved:[]};
  await setDoc(ref(root,"verificationRequests",a.uid),legacy);
  assert.ok(completeRescuer(legacy));
  await deny(getDocs(available(a.db,["dogs"])));
  await deny(updateDoc(ref(a,"verificationRequests",a.uid),{approved:subset,updatedAt:stamp()}));
  await assert.rejects(review(a,"correct",[]));
  await review(a,"correct",subset);
  const current=await read(a,"verificationRequests",a.uid);
  for(const k of ["years","specialties","experience","evidence","submittedAt","ownerId","phone","status"])
    assert.deepEqual(current[k],legacy[k]);
  assert.deepEqual(current.approved,subset);
  assert.equal((await read(admin,"moderationAudit",current.auditId)).action,"correct");
  assert.deepEqual(await read(admin,"moderationAudit",legacy.auditId),audit);
  assert.deepEqual(await read(a,"dangerAssignments",assignment),originalJob);
  await getDocs(available(a.db,subset));
  await deny(getDocs(available(a.db,["cats"])));
  await assert.rejects(review(a,"correct",["cats"]));
});
