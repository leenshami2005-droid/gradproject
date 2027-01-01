import { readFile } from "node:fs/promises";
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { initializeApp, deleteApp } from "firebase/app";
import { connectFirestoreEmulator, getFirestore, GeoPoint, doc, collection, collectionGroup, query, where,
  getDocs, getDocFromServer, setDoc, deleteDoc, updateDoc, serverTimestamp, setLogLevel, writeBatch } from "firebase/firestore";
import { moderate } from "../src/features/admin/services/moderation.js";
import { editPending } from "../src/features/verification/services/editPending.js";
import { submitVerification } from "../src/features/verification/services/submitVerification.js";
import { createBooking, changeBooking } from "../src/features/appointments/services/bookings.js";
import { directoryQuery, syncClinic } from "../src/features/appointments/services/directory.js";
import { dateKey, dayMs } from "../src/features/appointments/utils/schedule.js";
import { days, validateClinic } from "../src/features/veterinarian/utils/clinic.js";
import { resolveReport, submitFlag } from "../src/features/sos/services/reliability.js";
import { removePost, setLike, submitReport } from "../src/features/community/services/communityWrites.js";

const host = process.env.FIRESTORE_EMULATOR_HOST;
assert.match(host ?? "", /^127\.0\.0\.1:\d+$/);
// Separate namespace prevents concurrent moderation fixtures shifting the feed pagination suite.
const projectId = "demo-admin-" + randomUUID().slice(0,8);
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
const location = new GeoPoint(31.95,35.91);
const clinic = { ...validateClinic({ name:"عيادة", description:"عيادة بيطرية",address:"عمان", location, whatsappNumber:phone, openingTime:"09:00",
  closingTime:"15:00", services:["فحص"], workingDays:days }).data, location };
async function account(vet = false) {
  const user = client();
  await setDoc(ref(root,"users",user.uid), { uid:user.uid, name:"Test", email:user.uid+"@example.com",
    accountType:vet?"professional":"personal", specialty:vet?"veterinarian":null,
    verificationStatus:vet?"unverified":"not_required", createdAt:stamp(),updatedAt:stamp(), ...(vet?{clinic}:{}) });
  return user;
}
before(async () => {
  const content = await readFile(new URL("../docs/firestore.rules",import.meta.url),"utf8");
  const response = await fetch("http://"+host+"/emulator/v1/projects/"+projectId+":securityRules", {
    method:"PUT", redirect:"error", body:JSON.stringify({rules:{files:[{content}]}}),
  });
  assert.ok(response.ok,await response.text());
  await setDoc(ref(root,"administrators",admin.uid), { active:true });
});
after(() => Promise.all(apps.map(app=>deleteApp(app))));
const licenses = { practiceLicenseNumber:"A-001", clinicLicenseNumber:"B-002" };
async function vetAction(action,v) {
  const profile = await read(admin,"users",v.uid);
  const request = await read(admin,"verificationRequests",v.uid);
  return act(action,v.uid,{ expected:profile.updatedAt, submittedAt:request?.submittedAt,requestUpdatedAt:request?.updatedAt });
}
async function practice() {
  const v = await account(true);
  await submitVerification(v.db,v.uid,licenses);
  await vetAction("approve",v);
  return v;
}
const book = (p,v,timeKey=600) => createBooking(p.db,p.uid,v.uid,{ timeKey, dateKey:dateKey(Date.now()+dayMs),
  reason:"فحص", phone, notes:"" });
const publish = (a,id) => setDoc(ref(a,"communityPosts",id), { authorId:a.uid, authorName:"Test", authorPhotoUrl:null,
  text:"post",images:[],createdAt:stamp(),updatedAt:stamp() });
const sos = (a,id) => setDoc(ref(a,"sos",id),{ ownerId:a.uid,status:"active",createdAt:stamp(),description:"SOS",
  caseType:"sick",location:{latitude:31,longitude:35},whatsappNumber:phone });
const offer = (a,id) => setDoc(ref(a,"sos",id,"offers",a.uid),{ helperId:a.uid,assistanceType:"transport",message:"",createdAt:stamp() });

test("membership and audits are protected and revocation immediately removes privileged reads",async()=>{
  const a = await account();
  await deny(setDoc(ref(a,"administrators",a.uid),{active:true}));
  await deny(setDoc(ref(admin,"administrators",a.uid),{active:true}));
  await deny(updateDoc(ref(a,"users",a.uid),{role:"admin",updatedAt:stamp()}));
  for(const name of ["users","verificationRequests","moderationAudit","restrictions","hiddenCommunity"]) {
    await deny(getDocs(collection(a.db,name)));
    await getDocs(collection(admin.db,name));
  }
  await deny(setDoc(ref(a,"moderationAudit","fake"),{adminId:a.uid}));
  await deny(read(a,"administrators",admin.uid));
  await act("restrict",a.uid,{days:7});
  const r=await read(a,"restrictions",a.uid);
  const audit=await read(admin,"moderationAudit",r.auditId);
  assert.equal(audit.adminId,admin.uid);
  await deny(read(a,"moderationAudit",r.auditId));
  await deny(deleteDoc(ref(admin,"moderationAudit",r.auditId)));
  await deny(updateDoc(ref(admin,"moderationAudit",r.auditId),{reason:"edit"}));
  await deny(deleteDoc(ref(a,"restrictions",a.uid)));
  await deny(updateDoc(ref(a,"restrictions",a.uid),{status:"lifted"}));
  const temporary = client();
  await setDoc(ref(root,"administrators",temporary.uid),{active:true});
  await read(temporary,"users",a.uid);
  await deleteDoc(ref(root,"administrators",temporary.uid));
  await deny(read(temporary,"users",a.uid));
});

test("review, resubmit, approve, revoke and restore pair profile, licenses, listing and audit",async()=>{
  const v=await account(true), a=await account();
  await submitVerification(v.db,v.uid,licenses);
  await deny(read(a,"verificationRequests",v.uid));
  await deny(updateDoc(ref(admin,"users",v.uid),{verificationStatus:"verified",updatedAt:stamp()}));
  await vetAction("reject",v);
  assert.equal((await read(v,"verificationRequests",v.uid)).rejectionReason,"مراجعة");
  await submitVerification(v.db,v.uid,{...licenses,practiceLicenseNumber:"A-002"});
  await vetAction("approve",v);
  const id = await book(a,v);
  await vetAction("revoke",v);
  assert.equal((await read(v,"verificationRequests",v.uid)).status,"revoked");
  assert.equal(await read(a,"publicClinics",v.uid),undefined);
  await assert.rejects(book(a,v,630));
  await deny(changeBooking(v.db,v.uid,id,"accepted"));
  await changeBooking(a.db,a.uid,id,"cancelled");
  await vetAction("restore",v);
  assert.ok(await read(a,"publicClinics",v.uid));
  assert.equal((await getDocs(query(collection(admin.db,"moderationAudit"),where("subjectId","==",v.uid)))).size,4);
});

test("disable vs concurrent booking serializes and prior appointments survive",async()=>{
  const v=await practice(), a=await account();
  const id=await book(a,v);
  const race=await Promise.allSettled([vetAction("disable",v),book(a,v,630)]);
  assert.equal(race[0].status,"fulfilled",String(race[0].reason));
  assert.equal(await read(a,"publicClinics",v.uid),undefined);
  await syncClinic(v.db,v.uid,{name:"Edited"});
  await assert.rejects(book(a,v,660));
  await deny(updateDoc(ref(v,"users",v.uid),{clinicDisabled:false,updatedAt:stamp()}));
  assert.equal((await read(a,"veterinaryAppointments",id)).status,"pending");
  if(race[1].status==="fulfilled") assert.ok(await read(a,"veterinaryAppointments",race[1].value));
  await vetAction("enable",v);
  await book(a,v,660);
});

test("restricted account keeps appointments and health records private and expiry needs no job",async()=>{
  const a=await account(), v=await practice(), id=randomUUID();
  await act("restrict",a.uid,{days:1});
  await deny(publish(a,id));
  await setDoc(ref(a,"pets",id),{ownerId:a.uid,name:"cat",species:"قط"});
  const vaccine=ref(a,"pets",id,"vaccinations",id);
  await setDoc(vaccine,{ownerId:a.uid,vaccineName:"dose",vaccinationDate:new Date(),nextVaccinationDate:null,
    reminderStatus:null,clinicName:"",notes:"",createdAt:stamp(),updatedAt:stamp()});
  await deny(read(admin,vaccine.path));
  await deny(read(admin,"pets",id));
  const booking=await book(a,v);
  await deny(read(admin,"veterinaryAppointments",booking));
  await changeBooking(a.db,a.uid,booking,"cancelled");
  await updateDoc(ref(root,"restrictions",a.uid),{expiresAt:new Date(Date.now()-1000)});
  await publish(a,id);
});

test("restriction blocks publishing and new interactions but permits cleanup, cancellation and lift",async()=>{
  const a=await account(), b=await account(), id=randomUUID(), own=randomUUID();
  await publish(a,own);
  await publish(b,id);
  const comment=ref(a,"communityPosts",id,"comments",own);
  const fields={authorId:a.uid,authorName:"Test",text:"comment",createdAt:stamp()};
  await setDoc(comment,fields);
  await setLike(a.db,a.uid,id,true);
  await sos(a,own);
  await sos(b,id);
  await offer(a,id);
  const lost={kind:"found",name:"",type:"قط",description:"حيوان",area:"عمان",eventDate:"2026-12-01",
    phone,ownerId:a.uid,status:"active",createdAt:stamp()};
  await setDoc(ref(a,"lostFoundReports",own),lost);
  const listing=doc(collection(a.db,"adoptionListings"));
  const fields2={name:"قط",type:"قطط",gender:"ذكر",ageMonths:4,area:"عمان",description:"وصف",
    whatsappNumber:phone,ownerId:a.uid,status:"available",acceptedRequestId:"",createdAt:stamp()};
  await setDoc(listing,fields2);
  const apply=()=>{
    const batch=writeBatch(b.db);
    batch.set(ref(b,"adoptionRequests",listing.id+"_"+b.uid),{listingId:listing.id,animalName:"قط",ownerId:a.uid,
      applicantId:b.uid,applicantName:"test",message:"hello",whatsappNumber:phone,status:"pending",createdAt:stamp()});
    batch.set(ref(b,listing.path,"internal","inbox"),{submittedAt:stamp()});
    return batch.commit();
  };
  await act("restrict",b.uid,{days:30});
  await deny(apply());
  await act("lift",b.uid,{expected:(await read(b,"restrictions",b.uid)).auditId});
  await apply();
  await act("restrict",a.uid,{days:0});
  await read(a,"communityPosts",id);
  await deny(updateDoc(ref(a,"communityPosts",own),{text:"edit",updatedAt:stamp()}));
  await deny(updateDoc(comment,{text:"edit",updatedAt:stamp()}));
  await deny(setDoc(ref(a,"communityPosts",id,"comments",id),fields));
  await deny(submitReport(a.db,a.uid,id,{reason:"أخرى",explanation:""}));
  await deny(submitFlag(a.db,a.uid,id,"abuse"));
  await deny(sos(a,randomUUID()));
  await deny(setDoc(ref(a,"lostFoundReports",id),lost));
  await deny(setDoc(doc(collection(a.db,"adoptionListings")),fields2));
  await updateDoc(listing,{status:"hidden",updatedAt:stamp()});
  await updateDoc(ref(a,"lostFoundReports",own),{status:"closed",closedAt:stamp()});
  await deleteDoc(ref(a,"sos",id,"offers",a.uid));
  await deny(offer(a,id));
  await resolveReport(a.db,a.uid,own);
  await deleteDoc(comment);
  await setLike(a.db,a.uid,id,false);
  await deny(setLike(a.db,a.uid,id,true));
  await removePost(a.db,own);
  await act("lift",a.uid,{expected:(await read(a,"restrictions",a.uid)).auditId});
  await publish(a,randomUUID());
});

test("private archive, restored engagement, moderation queues and hidden SOS closure",async()=>{
  const a=await account(), b=await account(), id=randomUUID();
  await publish(a,id);
  await setLike(b.db,b.uid,id,true);
  await submitReport(b.db,b.uid,id,{reason:"أخرى",explanation:"test"});
  const evidence=ref(a,"communityEvidence",id,"items",b.uid);
  await deny(read(a,evidence.path));
  await deny(read(b,evidence.path));
  await updateDoc(ref(a,"communityPosts",id),{text:"edited",updatedAt:stamp()});
  assert.equal((await read(admin,evidence.path)).text,"post");
  await deny(deleteDoc(ref(admin,evidence.path)));
  const post=await read(admin,"communityPosts",id);
  await act("hidePost",id,{expected:post.updatedAt});
  assert.equal(await read(b,"communityPosts",id),undefined);
  await deny(read(a,"hiddenCommunity",id));
  await deny(read(b,"communityPosts",id,"likes",b.uid));
  await deny(publish(a,id));
  await act("resolve",id,{kind:"communityPosts",reporter:b.uid});
  await act("restorePost",id,{expected:(await read(admin,"hiddenCommunity",id)).auditId});
  assert.ok(await read(b,"communityPosts",id,"likes",b.uid));
  await sos(a,id);
  await offer(b,id);
  await submitFlag(b.db,b.uid,id,"abuse");
  for(const name of ["flags","reports"]) {
    await deny(getDocs(collectionGroup(b.db,name)));
    await getDocs(collectionGroup(admin.db,name));
  }
  await act("hideSOS",id);
  await deny(read(b,"sos",id));
  await act("dismiss",id,{kind:"sos",reporter:b.uid});
  await resolveReport(a.db,a.uid,id,[{helperId:b.uid,stars:4}]);
  await deny(read(b,"sos",id));
  await act("restoreSOS",id,{expected:(await read(admin,"sos",id)).auditId});
  assert.equal((await read(b,"sos",id)).status,"resolved");
});

test("dashboard aggregates and server pages scope the admin queues, search, history and cursor",async()=>{
  const { dashboard,accounts,reports,requests,history,reportDetail,account:detail } =
    await import("../src/features/admin/services/queries.js");
  const a=await account(), b=await account(), vet=await account(true);
  const id=randomUUID();
  await updateDoc(ref(root,"users",a.uid),{name:id});
  await publish(b,id);
  await submitReport(a.db,a.uid,id,{reason:"أخرى",explanation:"test"});
  await sos(b,id);
  await offer(a,id);
  await submitFlag(a.db,a.uid,id,"abuse");
  await submitVerification(vet.db,vet.uid,licenses);
  await act("restrict",a.uid,{days:30});
  await deny(dashboard(b.db));
  const counts=await dashboard(admin.db);
  assert.equal(counts.length,6);
  const danger = ref(root,"dangerReports",id);
  const decoy = {status:"pending",createdAt:stamp(),reason:"other"};
  await setDoc(danger, decoy);
  for(const child of ["reports","flags"]) await setDoc(doc(danger,child,"decoy"),decoy);
  assert.deepEqual(await dashboard(admin.db),counts);
  await assert.rejects(reports(admin.db,{kind:"dangerReports",filter:"pending"}));
  await assert.rejects(reportDetail(admin.db,{kind:"dangerReports",id,reporter:"decoy"}));
  assert.ok(counts.every(n=>n>0));
  const page=await accounts(admin.db,{search:id,filter:"personal"});
  assert.equal(page.rows[0].id,a.uid);
  assert.equal(page.rows[0].restricted,true);
  assert.ok((await accounts(admin.db,{filter:"restricted"})).rows.some(row=>row.id===a.uid));
  assert.ok((await accounts(admin.db,{clinics:true,filter:"verified",search:"عي"})).rows.length);
  assert.ok((await requests(admin.db,{filter:"pending"})).rows.some(r=>r.id===vet.uid));
  assert.ok((await detail(admin.db,{id:vet.uid,review:true})).request);
  assert.equal((await history(admin.db,{id:a.uid})).rows[0].action,"restrict");
  for(const kind of ["sos","communityPosts"]) {
    const result=await reports(admin.db,{kind,filter:"pending"});
    assert.ok(result.rows.some(r=>r.id===a.uid));
    assert.ok(result.rows.every(r=>r.path.startsWith(kind+"/")));
    assert.equal((await reportDetail(admin.db,{kind,id,reporter:a.uid})).owner,b.uid);
  }
  // Pagination now excludes every professional, so supply two full personal pages independently.
  await Promise.all(Array.from({length:12},()=>account()));
  const first=await accounts(admin.db,{filter:"all"});
  assert.ok(first.rows.every(p=>p.accountType==="personal"));
  assert.ok(first.next);
  const entry=(await history(admin.db,{id:a.uid})).rows[0];
  assert.equal(entry.subjectName,id);
  assert.notEqual(entry.adminName,admin.uid);
  assert.equal(first.rows.length,10);
  const second=await accounts(admin.db,{filter:"all",cursor:first.next});
  assert.ok(second.rows.length && !second.rows.some(r=>first.rows.some(prev=>prev.id===r.id)));
});

test("stale review cannot approve a corrected application and missing audit cannot disable a clinic",async()=>{
  const v=await account(true);
  await submitVerification(v.db,v.uid,licenses);
  const submittedAt=(await read(admin,"verificationRequests",v.uid)).submittedAt;
  await vetAction("reject",v);
  await submitVerification(v.db,v.uid,{...licenses,clinicLicenseNumber:"C-9"});
  const expected=(await read(admin,"users",v.uid)).updatedAt;
  await assert.rejects(act("approve",v.uid,{expected,submittedAt}));
  await vetAction("approve",v);
  const batch=writeBatch(admin.db);
  batch.update(ref(admin,"users",v.uid),{clinicDisabled:true,updatedAt:stamp(),auditId:"missing"});
  batch.set(ref(admin,"badgeBlocks",v.uid),{blocked:true});
  batch.delete(ref(admin,"publicClinics",v.uid));
  await deny(batch.commit());
  assert.ok(await read(admin,"publicClinics",v.uid));
  await deny(read(admin,"communityContacts",v.uid));
});

test("own membership stays readable, only active administrators are exempt from restrictions", async () => {
  const user = await account();
  assert.equal(await read(user,"administrators",user.uid), undefined);
  assert.equal((await read(admin,"administrators",admin.uid)).active,true);
  await deny(getDocs(collection(user.db,"administrators")));
  await setDoc(ref(root,"administrators",user.uid),{active:true});
  await deny(act("restrict",user.uid,{days:1}));
  await updateDoc(ref(root,"administrators",user.uid),{active:false});
  assert.equal((await read(user,"administrators",user.uid)).active,false);
  await deny(read(user,"users",admin.uid));
  await act("restrict",user.uid,{days:1});
  await deny(sos(user,randomUUID()));
});

test("audits require a fresh operation, correct subject and matching action", async () => {
  const user = await account(), id = randomUUID();
  await sos(user,id);
  const audit = doc(collection(admin.db,"moderationAudit"));
  const entry = {adminId:admin.uid,action:"hideSOS",subjectId:user.uid,targetId:id,reason:"review",at:stamp()};
  await deny(setDoc(audit,entry));
  for (const patch of [{action:"restoreSOS"},{subjectId:admin.uid},{targetId:user.uid},{days:1}]) {
    const batch = writeBatch(admin.db);
    batch.set(audit,{...entry,...patch});
    batch.update(ref(admin,"sos",id),{status:"hidden",hidden:true,priorStatus:"active",auditId:audit.id});
    await deny(batch.commit());
  }
  assert.equal((await read(admin,"sos",id)).status,"active");
  await act("hideSOS",id);
  const key = (await read(admin,"sos",id)).auditId;
  await deny(setDoc(ref(admin,"moderationAudit",key),entry));
  await deny(updateDoc(ref(admin,"sos",id),{status:"active",hidden:false,auditId:key}));
});

test("SOS creation validates bounded coordinates, description, address and metadata",async () => {
  const user = await account();
  const valid = {ownerId:user.uid,status:"active",createdAt:stamp(),description:"أ".repeat(1000),
    caseType:"injured",location:{latitude:-90,longitude:180},address:{city:"عمان",name:null,street:"Main"},whatsappNumber:phone};
  const create = patch => setDoc(ref(user,"sos",randomUUID()),{...valid,...patch});
  await create({});
  await create({address:null,location:{latitude:90,longitude:-180}});
  for (const patch of [{description:"  "},{description:"a".repeat(1001)},{hidden:false},{metadata:{}},
    {address:{city:[]}}, {address:{secret:1}}, {location:{}}, ...[{latitude:-91},{latitude:91},
      {longitude:-181},{longitude:181},{latitude:"0"},{longitude:NaN},{altitude:1}]
      .map(fields=>({location:{...valid.location,...fields}}))]) await deny(create(patch));
  const old = randomUUID();
  await setDoc(ref(root,"sos",old),{...valid,address:{region:"legacy"}});
  await resolveReport(user.db,user.uid,old);
});

test("all veterinarian offers including unmarked historical transport are confirmation only",async () => {
  const user = await account(), vet = await account(true);
  for (const type of ["transport","supplies","rescue","other","shelter","legacy"]) {
    const id = randomUUID();
    await sos(user,id);
    const path = ["sos",id,"offers",vet.uid];
    const data = {helperId:vet.uid,assistanceType:type==="legacy"?"transport":type,message:"",createdAt:stamp()};
    await deny(setDoc(ref(vet,...path),{...data,ratingEligible:true}));
    await deny(setDoc(ref(vet,...path),{...data,professionalRole:"veterinarian",ratingEligible:true}));
    if(type==="legacy") await setDoc(ref(root,...path),data);
    else await setDoc(ref(vet,...path),{...data,professionalRole:"veterinarian"});
    const close = feedback => resolveReport(user.db,user.uid,id,[{helperId:vet.uid,...feedback}]);
    await deny(close({stars:5}));
    await deny(close({comment:"private"}));
    await close({});
  }
});

test("one audit cannot review two reports sharing parent and reporter IDs", async () => {
  const user = await account(), reporter = await account(), id = randomUUID();
  await publish(user,id);
  await submitReport(reporter.db,reporter.uid,id,{reason:"أخرى",explanation:"test"});
  await sos(user,id);
  await offer(reporter,id);
  await submitFlag(reporter.db,reporter.uid,id,"abuse");
  const audit = doc(collection(admin.db,"moderationAudit"));
  const batch = writeBatch(admin.db);
  batch.set(audit,{adminId:admin.uid,action:"resolve",kind:"sos",subjectId:user.uid,
    targetId:id+"/"+reporter.uid,reason:"review",at:stamp()});
  for (const [kind,sub] of [["sos","flags"],["communityPosts","reports"]]) {
    batch.update(ref(admin,kind,id,sub,reporter.uid),{status:"resolved",reviewedAt:stamp(),auditId:audit.id});
  }
  await deny(batch.commit());
  await removePost(user.db,id);
  await act("resolve",id,{kind:"communityPosts",reporter:reporter.uid});
  await act("dismiss",id,{kind:"sos",reporter:reporter.uid});
});

test("pending vet edits preserve submission, block stale approvals and protect decisions",async()=>{
  const vet=await account(true), other=await account(true);
  await submitVerification(vet.db,vet.uid,licenses);
  const path=["verificationRequests",vet.uid];
  const first=await read(vet,...path);
  const expected=(await read(admin,"users",vet.uid)).updatedAt;
  const changes={...licenses,clinicLicenseNumber:"C-44",auditId:"ignored",status:"verified"};
  await editPending(vet.db,vet.uid,first,changes);
  const latest=await read(vet,...path);
  assert.equal(latest.clinicLicenseNumber,"C-44");
  assert.equal(latest.status,"pending");
  assert.equal(latest.auditId,undefined);
  assert.ok(latest.submittedAt.isEqual(first.submittedAt));
  assert.ok(!latest.updatedAt.isEqual(first.updatedAt));
  await assert.rejects(editPending(vet.db,vet.uid,first,licenses),/تغيّر/);
  await assert.rejects(act("approve",vet.uid,{expected,submittedAt:first.submittedAt,requestUpdatedAt:first.updatedAt}),/تغيّرت/);
  const patch={practiceLicenseNumber:"C-55",updatedAt:stamp()};
  await deny(updateDoc(ref(other,...path),patch));
  for(const extra of [{submittedAt:stamp()},{ownerId:other.uid},{auditId:"x"},{status:"verified"},
    {practiceLicenseNumber:""},{reviewedVersion:stamp()},{rejectionReason:"x"}])
    await deny(updateDoc(ref(vet,...path),{...patch,...extra}));
  const batch=writeBatch(admin.db), audit=doc(collection(admin.db,"moderationAudit"));
  batch.update(ref(admin,...path),{status:"verified",reviewedVersion:first.updatedAt,auditId:audit.id,updatedAt:stamp()});
  batch.update(ref(admin,"users",vet.uid),{verificationStatus:"verified",auditId:audit.id,updatedAt:stamp()});
  batch.set(ref(admin,"badgeBlocks",vet.uid),{blocked:false});
  batch.set(audit,{action:"approve",targetId:vet.uid,subjectId:vet.uid,adminId:admin.uid,reason:"review",at:stamp()});
  await deny(batch.commit());
  await vetAction("approve",vet);
  await deny(updateDoc(ref(vet,...path),patch));
  await vetAction("revoke",vet);
  await deny(updateDoc(ref(vet,...path),patch));
});

test("clinic changes are reviewed before publication and restriction removes listing",async()=>{
  const v=await practice();
  const listing=()=>read(v,"publicClinics",v.uid);
  const next={...clinic,name:"New clinic"};
  await deny(updateDoc(ref(v,"users",v.uid),{clinic:next,updatedAt:stamp()}));
  await submitVerification(v.db,v.uid,{...licenses,clinic:next});
  assert.equal(await listing(),undefined);
  await vetAction("approve",v);
  assert.equal((await listing()).clinicName,next.name);
  await act("restrict",v.uid,{days:1});
  assert.equal(await listing(),undefined);
  await act("lift",v.uid,{expected:(await read(admin,"restrictions",v.uid)).auditId});
  assert.ok(await listing());
});

test("full clinic submission and routine edits retain the approved location",async()=>{
  const v=await account(true);
  const full={...clinic,services:Array.from({length:12},(_,i)=>"Service "+i)};
  await submitVerification(v.db,v.uid,{...licenses,clinic:full});
  const original=await read(v,"verificationRequests",v.uid);
  await editPending(v.db,v.uid,original,{...licenses,clinic:{...full,description:"Edited"}});
  await vetAction("approve",v);
  const {syncClinic}=await import("../src/features/appointments/services/directory.js");
  const approved=(await read(v,"users",v.uid)).clinic;
  await syncClinic(v.db,v.uid,{clinic:{...approved,openingTime:"08:30"}});
  assert.equal((await read(v,"publicClinics",v.uid)).openingTime,"08:30");
});

test("personal management excludes active administrators and incomplete clinic submissions fail closed",async()=>{
  const {accounts}=await import("../src/features/admin/services/queries.js");
  const u=await account(),v=await account(true);
  await updateDoc(ref(root,"users",u.uid),{name:u.uid});
  await setDoc(ref(root,"administrators",u.uid),{active:true});
  assert.deepEqual((await accounts(admin.db,{search:u.uid})).rows,[]);
  const batch=writeBatch(v.db);
  batch.update(ref(v,"users",v.uid),{verificationStatus:"pending",updatedAt:stamp()});
  batch.set(ref(v,"verificationRequests",v.uid),{...licenses,clinic:{...clinic,address:""},ownerId:v.uid,
    specialty:"veterinarian",status:"pending",rejectionReason:null,submittedAt:stamp(),updatedAt:stamp()});
  await deny(batch.commit());
});

import {recoverPending} from "../src/features/verification/services/recoverPending.js";
import {completeListing} from "../src/features/veterinarian/utils/clinic.js";

for(const listed of [false,true]) test("legacy vet recovery preserves bookings and audit, listed="+listed,async()=>{
  const v=await practice(),owner=await account();
  const booking=await book(owner,v);
  const saved=await read(owner,"veterinaryAppointments",booking);
  const prior=await read(v,"verificationRequests",v.uid);
  const audit=await read(admin,"moderationAudit",prior.auditId);
  const {clinic:old,...legacy}=prior;
  await setDoc(ref(root,"verificationRequests",v.uid),legacy);
  const incomplete=listed?{...clinic,address:""}:{name:clinic.name,location};
  await updateDoc(ref(root,"users",v.uid),{clinic:incomplete});
  const projection=ref(root,"publicClinics",v.uid);
  if(listed) await updateDoc(projection,{address:""});
  else await deleteDoc(projection);
  const before=await read(v,"publicClinics",v.uid);
  assert.equal(completeListing(before),false);
  await syncClinic(v.db,v.uid);
  assert.deepEqual(await read(v,"publicClinics",v.uid),before);
  await deny(syncClinic(v.db,v.uid,{clinic}));
  if(listed) await deny(updateDoc(ref(v,"publicClinics",v.uid),{updatedAt:stamp()}));
  await assert.rejects(submitVerification(v.db,v.uid,{...licenses,clinic:incomplete}));
  await submitVerification(v.db,v.uid,{...licenses,clinic});
  assert.equal(await read(v,"publicClinics",v.uid),undefined);
  assert.equal((await read(v,"users",v.uid)).verificationStatus,"pending");
  await deny(updateDoc(ref(v,"users",v.uid),{verificationStatus:"verified",updatedAt:stamp()}));
  await vetAction("approve",v);
  assert.ok(completeListing(await read(v,"publicClinics",v.uid)));
  assert.deepEqual(await read(owner,"veterinaryAppointments",booking),saved);
  assert.deepEqual(await read(admin,"moderationAudit",prior.auditId),audit);
});

test("orphan veterinarian recovers once with a complete private submission and no profile mutation",async()=>{
  const v=await account(true),other=await account(true);
  await updateDoc(ref(root,"users",v.uid),{verificationStatus:"pending",clinic:{name:clinic.name,location}});
  const profile=await read(v,"users",v.uid);
  const full={...clinic,services:Array.from({length:12},(_,i)=>"Service "+i)};
  const data={...licenses,clinic:full};
  const raw=(actor,patch)=>{
    const batch=writeBatch(actor.db);
    batch.set(ref(actor,"badgeBlocks",v.uid),{blocked:true});
    batch.set(ref(actor,"verificationRequests",v.uid),{...data,ownerId:v.uid,specialty:"veterinarian",status:"pending",
      rejectionReason:null,submittedAt:stamp(),updatedAt:stamp(),...patch});
    return batch.commit();
  };
  await deny(raw(other,{}));
  for(const bad of [{clinic:{...full,address:""}},{practiceLicenseNumber:""},{status:"verified"},{ownerId:other.uid},{auditId:"fake"}])
    await deny(raw(v,bad));
  const submit=()=>recoverPending(v.db,v.uid,"veterinarian",data);
  const race=await Promise.allSettled([submit(),submit()]);
  assert.equal(race.filter(r=>r.status==="fulfilled").length,1,String(race[0].reason));
  assert.deepEqual(await read(v,"users",v.uid),profile);
  await deny(raw(v,{}));
  await deny(read(other,"verificationRequests",v.uid));
  await vetAction("approve",v);
  await assert.rejects(submit());
  assert.ok(completeListing(await read(v,"publicClinics",v.uid)));
});

test("contact configuration is limited to two optional public fields and active administrators",async()=>{
  const member=await account();
  const config=user=>ref(user,"configuration","contact");
  const data={whatsapp:phone,email:"help+vet@example.org"};
  await deny(setDoc(config(member),data));
  await setDoc(ref(root,"administrators",member.uid),{active:false});
  await deny(setDoc(config(member),data));
  for (const bad of [{email:"x..x@example.com"},{whatsapp:"123"},{adminId:admin.uid}])
    await deny(setDoc(config(admin),{...data,...bad}));
  for (const fields of [data,{...data,email:""},{...data,whatsapp:""},{email:"",whatsapp:""}]) {
    await setDoc(config(admin),fields);
    assert.deepEqual((await getDocFromServer(config(member))).data(),fields);
  }
});

test("independent clinic controls protect stale bookings and preserve prior appointments",async()=>{
  const v=await practice(), owner=await account();
  const id=await book(owner,v);
  const listing=()=>read(owner,"publicClinics",v.uid);
  const prior=await listing();
  const show=clinicVisible=>syncClinic(v.db,v.uid,{clinicVisible});
  await deny(updateDoc(ref(admin,"users",v.uid),{clinicVisible:false,updatedAt:stamp()}));
  await deny(updateDoc(ref(v,"users",v.uid),{clinicVisible:false,updatedAt:stamp()}));
  await show(false);
  assert.equal(await listing(),undefined);
  await deny(setDoc(ref(v,"publicClinics",v.uid),{...prior,updatedAt:stamp()}));
  await assert.rejects(book(owner,v,630));
  await changeBooking(v.db,v.uid,id,"accepted");
  await vetAction("disable",v);
  assert.equal((await read(v,"users",v.uid)).clinicVisible,false);
  assert.equal(await listing(),undefined);
  await show(true);
  assert.equal(await listing(),undefined);
  await assert.rejects(book(owner,v,630));
  await vetAction("enable",v);
  assert.ok(await listing());
  await book(owner,v,630);
  await show(false);
  await vetAction("revoke",v);
  await deny(updateDoc(ref(v,"users",v.uid),{clinicVisible:true,updatedAt:stamp()}));
  await vetAction("restore",v);
  assert.equal(await listing(),undefined);
  assert.equal((await read(owner,"veterinaryAppointments",id)).status,"accepted");
});

test("legacy profiles and listings stay private and untouched on sign-in", async()=>{
  const v=await practice(), owner=await account();
  const listing=ref(root,"publicClinics",v.uid);
  const {visibilityVersion,...legacy}=await read(owner,"publicClinics",v.uid);
  const {clinicPublicationVersion,...profile}=await read(v,"users",v.uid);
  assert.equal(clinicPublicationVersion,visibilityVersion);
  await setDoc(ref(root,"users",v.uid),profile);
  await setDoc(listing,legacy);
  await syncClinic(v.db,v.uid);
  await syncClinic(v.db,v.uid,{name:"Edited"});
  assert.deepEqual(await read(v,"publicClinics",v.uid),legacy);
  await deny(read(owner,"publicClinics",v.uid));
  assert.equal(await inDirectory(owner,v),false);
  await deny(updateDoc(ref(v,"users",v.uid),{clinicPublicationVersion:2,updatedAt:stamp()}));
  await deny(updateDoc(ref(v,"publicClinics",v.uid),{visibilityVersion:2,veterinarianName:"Edited",updatedAt:stamp()}));
  await assert.rejects(book(owner,v));
});

async function inDirectory(reader, vet) {
  const snapshot = await getDocs(directoryQuery(reader.db));
  return snapshot.docs.some(row => row.id === vet.uid);
}

test("legacy rows are never public or automatically upgraded", async () => {
  const v = await practice(), member = await account();
  const rows = collection(member.db,"publicClinics");
  const {visibilityVersion,...legacy} = await read(member,"publicClinics",v.uid);
  const projection = ref(root,"publicClinics",v.uid);
  const profile = await read(v,"users",v.uid);
  assert.equal(profile.clinicVisible,undefined);
  assert.equal(profile.clinicDisabled,undefined);
  assert.equal(visibilityVersion,2);
  assert.ok(await inDirectory(member,v));
  await deny(getDocs(rows));
  await deny(getDocs(query(rows,where("visibilityVersion","==",1))));
  await deny(getDocs(query(rows,where("visibilityVersion","in",[1,2]))));
  await deny(setDoc(ref(member,"publicClinics",v.uid),{...legacy,visibilityVersion,updatedAt:stamp()}));
  await deny(setDoc(ref(v,"publicClinics",v.uid),{...legacy,updatedAt:stamp()}));
  for (const row of [legacy,{...legacy,visibilityVersion:1}]) {
    await setDoc(projection,row);
    await deny(read(member,"publicClinics",v.uid));
    assert.equal(await inDirectory(member,v),false);
    await syncClinic(v.db,v.uid);
    assert.deepEqual(await read(v,"publicClinics",v.uid),row);
    assert.equal(await inDirectory(member,v),false);
  }
  await setDoc(projection,legacy);
  for (const patch of [
    {clinicVisible:false}, {clinicDisabled:true}, {clinicVisible:false,clinicDisabled:true},
    {verificationStatus:"unverified"}, {verificationStatus:"pending"},
    {verificationStatus:"rejected"}, {verificationStatus:"revoked"},
    {clinic:{...profile.clinic,address:""}}, {clinic:{...profile.clinic,services:[" "]}}
  ]) {
    await setDoc(ref(root,"users",v.uid),{...profile,...patch});
    await deny(read(member,"publicClinics",v.uid));
    await deny(getDocs(rows));
    assert.equal(await inDirectory(member,v),false);
    await deny(updateDoc(ref(v,"publicClinics",v.uid),{visibilityVersion,updatedAt:stamp()}));
  }
  await setDoc(ref(root,"users",v.uid),profile);
  await deleteDoc(ref(root,"verificationRequests",v.uid));
  await deny(read(member,"publicClinics",v.uid));
  await deny(getDocs(rows));
  assert.equal(await inDirectory(member,v),false);
  await deny(updateDoc(ref(admin,"publicClinics",v.uid),{visibilityVersion,updatedAt:stamp()}));
});

test("stale booking batches fail across visibility, verification and restriction changes", async () => {
  const v=await practice(), owner=await account();
  const original=await book(owner,v);
  const data=await read(owner,"veterinaryAppointments",original);
  await changeBooking(owner.db,owner.uid,original,"cancelled");
  const prior=await read(owner,"veterinaryAppointments",original);
  const listing=await read(owner,"publicClinics",v.uid);
  function replay() {
    const batch=writeBatch(owner.db);
    const appointment=doc(collection(owner.db,"veterinaryAppointments"));
    const {dateKey,timeKey,slotId}=data;
    batch.set(appointment,{...data,createdAt:stamp(),updatedAt:stamp()});
    batch.set(ref(owner,"clinicSlots",v.uid,"slots",slotId),{
      appointmentId:appointment.id,dateKey,timeKey,createdAt:stamp(),
    });
    return batch.commit();
  }
  async function hidden() {
    assert.equal(await inDirectory(owner,v),false);
    assert.equal(await read(owner,"publicClinics",v.uid),undefined);
    await deny(setDoc(ref(v,"publicClinics",v.uid),{...listing,updatedAt:stamp()}));
    await deny(replay());
  }
  // A previously valid booking payload cannot reserve a legacy projection
  // before republication, even when the private profile is still verified.
  await updateDoc(ref(root,"publicClinics",v.uid),{visibilityVersion:1});
  await deny(replay());
  await setDoc(ref(root,"publicClinics",v.uid),listing);
  await syncClinic(v.db,v.uid,{clinicVisible:false});
  await hidden();
  await vetAction("disable",v);
  await hidden();
  await syncClinic(v.db,v.uid,{clinicVisible:true});
  await hidden();
  await vetAction("enable",v);
  assert.ok(await inDirectory(owner,v));
  await vetAction("revoke",v);
  await hidden();
  await vetAction("restore",v);
  await act("restrict",v.uid,{days:1});
  await hidden();
  await act("lift",v.uid,{expected:(await read(admin,"restrictions",v.uid)).auditId});
  assert.ok(await inDirectory(owner,v));
  await replay();
  assert.deepEqual(await read(owner,"veterinaryAppointments",original),prior);
});

test("legacy and current veterinarian posts and comments respect identity, badges and restrictions",async()=>{
  const v=await practice(), other=await account(true);
  const post=(actor,authorVerified,extra={})=>setDoc(ref(actor,"communityPosts",randomUUID()),{
    authorId:actor.uid,authorName:"Test",authorRole:"veterinarian",authorVerified,authorPhotoUrl:null,
    text:"post",images:[],createdAt:stamp(),updatedAt:stamp(),...extra
  });
  const parent=await account(),id=randomUUID();
  await publish(parent,id);
  const comment=authorVerified=>setDoc(ref(v,"communityPosts",id,"comments",randomUUID()),{
    authorId:v.uid,authorName:"Test",authorVerified,text:"comment",createdAt:stamp()
  });
  await deny(post(other,true));
  await deny(post(v,false));
  await syncClinic(v.db,v.uid,{clinicVisible:false});
  await post(v,true);
  await comment(true);
  await vetAction("disable",v);
  await syncClinic(v.db,v.uid,{clinicVisible:true});
  assert.equal((await read(v,"users",v.uid)).verificationStatus,"verified");
  assert.equal((await read(v,"badgeBlocks",v.uid)).blocked,false);
  for(const value of [false,true]) {
    await post(v,value);
    await comment(value);
    await deny(post(v,value,{authorId:other.uid}));
    await deny(post(v,value,{authorName:"Forged"}));
    await deny(post(v,value,{authorRole:"rescuer"}));
  }
  await deny(post(v,"false"));
  await act("restrict",v.uid,{days:1});
  for(const value of [false,true]) {
    await deny(post(v,value));
    await deny(comment(value));
  }
  await act("lift",v.uid,{expected:(await read(admin,"restrictions",v.uid)).auditId});
  await vetAction("revoke",v);
  await deny(post(v,true));
  await deny(comment(true));
  await post(v,false);
});

test("operational edits preserve approval, badge, appointment and v2 projection, only genuine sensitive changes begin review", async()=>{
  const v=await practice(), p=await account();
  const id=await book(p,v), saved=await read(p,"veterinaryAppointments",id);
  const operations={description:"رعاية متكاملة",whatsappNumber:"+962790000002",openingTime:"09:05",closingTime:"16:30",
    services:Array.from({length:12},(_,i)=>"خدمة "+i)};
  await syncClinic(v.db,v.uid,{},operations);
  const profile=await read(v,"users",v.uid);
  assert.equal(profile.verificationStatus,"verified");
  assert.equal((await read(p,"badgeBlocks",v.uid)).blocked,false);
  assert.equal((await read(p,"publicClinics",v.uid)).description,operations.description);
  assert.deepEqual(await read(p,"veterinaryAppointments",id),saved);
  await assert.rejects(submitVerification(v.db,v.uid,{...licenses,clinic:{...profile.clinic,description:"روتيني"}}),/unchanged/);
  await assert.rejects(syncClinic(v.db,v.uid,{}, {name:"غير معتمد"}),/صلاحيات/);
  await deny(syncClinic(v.db,v.uid,{}, {openingTime:"09:05",closingTime:"09:35"}));
  await deny(updateDoc(ref(v,"publicClinics",v.uid),{clinicName:"تزوير",updatedAt:stamp()}));
  await submitVerification(v.db,v.uid,{...licenses,clinic:{...profile.clinic,address:"عنوان جديد"}});
  assert.equal((await read(v,"verificationRequests",v.uid)).clinic.description,operations.description);
  assert.equal(await read(v,"publicClinics",v.uid),undefined);
});

test("vet consent cannot distribute an independent phone and another role keeps legitimate sharing",async()=>{
  const {saveContact}=await import("../src/features/community/services/communityWrites.js");
  const v=await practice(),p=await account(),q=await account();
  const enable=(a,whatsappNumber)=>saveContact(a.db,a.uid,{whatsappNumber,allowWhatsApp:true});
  await deny(enable(v,"+962790000002"));
  await enable(v,phone);
  await deny(read(p,"communityContacts",v.uid));
  assert.equal((await read(p,"communityVisibility",v.uid)).enabled,true);
  await syncClinic(v.db,v.uid,{clinicVisible:false});
  await deny(enable(v,phone));
  await saveContact(v.db,v.uid,{whatsappNumber:null,allowWhatsApp:false});
  await enable(q,phone);
  assert.equal((await read(p,"communityContacts",q.uid)).whatsappNumber,phone);
});

test("SOS author names, private pointers, withdrawal and linked non-voting receipts",async()=>{
  const v=await practice(),p=await account(),id=randomUUID();
  await sos(p,id);
  const path=ref(v,"users",v.uid,"assistance",id);
  const offerRef=ref(v,"sos",id,"offers",v.uid);
  const data={helperId:v.uid,professionalRole:"veterinarian",assistanceType:"transport",identityVersion:2,
    helperName:"Test",message:"",createdAt:stamp()};
  await deny(setDoc(path,{createdAt:stamp()}));
  await deny(setDoc(offerRef,{...data,helperName:"Impostor"}));
  async function send(){
    const b=writeBatch(v.db);
    b.set(offerRef,data);
    b.set(path,{createdAt:stamp()});
    await b.commit();
  }
  await send();
  await deny(read(p,"users",v.uid,"assistance",id));
  await deny(deleteDoc(path));
  const b=writeBatch(v.db);
  b.delete(offerRef); b.delete(path); await b.commit();
  await send();
  assert.equal((await getDocs(collection(v.db,"users",v.uid,"assistance"))).size,1);
  await resolveReport(p.db,p.uid,id,[{helperId:v.uid,confirmationOnly:true}],"other");
  const receipts=collection(v.db,"users",v.uid,"assistanceReceipts");
  const result=(await getDocs(receipts)).docs[0];
  assert.equal(result.data().reportId,id);
  await deny(read(p,"users",v.uid,"assistanceReceipts",result.id));
  await deny(setDoc(doc(receipts,"fake"),{reportId:id}));
});

test("direct client cannot request review for operations alone or replace official data during routine edits",async()=>{
  const v=await practice();
  const p=await read(v,"users",v.uid);
  const request=ref(v,"verificationRequests",v.uid);
  const tryReview=async clinic=>{
    const b=writeBatch(v.db);
    b.update(ref(v,"users",v.uid),{verificationStatus:"pending",updatedAt:stamp()});
    b.delete(ref(v,"publicClinics",v.uid));
    b.set(ref(v,"badgeBlocks",v.uid),{blocked:true});
    b.set(request,{...licenses,ownerId:v.uid,specialty:"veterinarian",status:"pending",clinic,rejectionReason:null,submittedAt:stamp(),updatedAt:stamp()});
    await deny(b.commit());
  };
  await tryReview({...p.clinic,description:"روتيني"});
  await tryReview({...p.clinic,address:"تغيير مع بيانات قديمة",description:"وصف آخر"});
  await syncClinic(v.db,v.uid,{clinicVisible:false});
  for(const patch of [{name:"تغيير"},{address:"عنوان آخر"},{location:new GeoPoint(33,34)},{openingTime:"09:05",closingTime:"09:35"}]){
    await deny(updateDoc(ref(v,"users",v.uid),{clinic:{...p.clinic,...patch},updatedAt:stamp()}));
  }
  assert.equal((await read(v,"users",v.uid)).verificationStatus,"verified");
});

test("registration accepts resolved address and rejects extra fields or oversized address",async()=>{
  const v=client();
  const profile={uid:v.uid,name:"Test",email:v.uid+"@example.com",accountType:"professional",specialty:"veterinarian",
    verificationStatus:"unverified",createdAt:stamp(),updatedAt:stamp()};
  const create=patch=>setDoc(ref(v,"users",v.uid),{...profile,clinic:{name:"عيادة",location,...patch}});
  await deny(create({address:"a".repeat(251)}));
  await deny(create({address:"عمان",hidden:true}));
  await create({address:"عمان"});
  assert.equal((await read(v,"users",v.uid)).clinic.address,"عمان");
});
