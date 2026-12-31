import { test, after } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import { initializeApp, deleteApp } from "firebase/app";
import { getFirestore, connectFirestoreEmulator, doc, collection, getDocs, query, where, updateDoc, setDoc,
  getDoc, writeBatch, serverTimestamp, setLogLevel } from "firebase/firestore";
import { answer } from "../src/features/impact/voteService.js";
import { watchMember, watchPublished } from "../src/features/impact/impactSource.js";
import { publicSummary } from "../src/features/impact/metrics.js";
import { resolveReport } from "../src/features/sos/services/reliability.js";
const host = process.env.FIRESTORE_EMULATOR_HOST;
assert.match(host || "", /^127\.0\.0\.1:\d+$/);
const projectId = "demo-vote-" + randomUUID().slice(0,8);
const content = await readFile(process.env.OUTCOME_RULES || "docs/firestore.rules", "utf8");
const result = await fetch("http://"+host+"/emulator/v1/projects/"+projectId+":securityRules", {
  method:"PUT", body:JSON.stringify({rules:{files:[{content}]}}),headers:{"Content-Type":"application/json"}
});
assert.ok(result.ok, await result.text());
setLogLevel("silent");
const apps=[];
function client(uid) {
  const app=initializeApp({projectId},randomUUID());
  apps.push(app);
  const db=getFirestore(app);
  connectFirestoreEmulator(db,"127.0.0.1",Number(host.split(":")[1]),{mockUserToken:{sub:uid}});
  return db;
}
after(()=>Promise.all(apps.map(deleteApp)));
const a=client("owner"), b=client("peer"), c=client("other");
const deny=p=>assert.rejects(p,{code:"permission-denied"});
const now=serverTimestamp;
async function seed(path,data) {
  const fields=Object.fromEntries(Object.entries(data).map(([key,v])=>[key,v instanceof Date?{timestampValue:v.toISOString()}:typeof v==="number"?{integerValue:String(v)}:typeof v==="boolean"?{booleanValue:v}:{stringValue:v}]));
  const resp=await fetch("http://"+host+"/v1/projects/"+projectId+"/databases/(default)/documents/"+path,{
    method:"PATCH",headers:{Authorization:"Bearer owner","Content-Type":"application/json"},body:JSON.stringify({fields})
  });
  assert.ok(resp.ok,await resp.text());
}
for(const id of ["owner","peer","other"])await seed("users/"+id,{specialty:"personal"});
for (const [x,y] of [[true,true],[true,false],[false,true],[false,false]]) test("adoption "+x+" "+y,async()=>{
  const listingId=doc(collection(a,"adoptionListings")).id;
  const id=listingId+"_peer", path="adoptionRequests/"+id, listing="adoptionListings/"+listingId;
  await seed(listing,{status:"reserved",ageMonths:5,ownerId:"owner",acceptedRequestId:id,createdAt:new Date(1000),name:"cat",area:"area",description:"desc",type:"قطط",gender:"ذكر",whatsappNumber:"+962791234567",imageUrl:"",imagePublicId:""});
  await seed(path,{status:"accepted",ownerId:"owner",applicantId:"peer",updatedAt:new Date(2000),listingId});
  await deny(updateDoc(doc(c,path),{ownerYes:true,votedAt:now()}));
  await deny(updateDoc(doc(a,path),{peerYes:true,votedAt:now()}));
  await deny(updateDoc(doc(a,listing),{status:"adopted",updatedAt:now()}));
  const relist=()=>{
    const batch=writeBatch(a);
    batch.update(doc(a,path),{status:"cancelled",updatedAt:now()});
    batch.update(doc(a,listing),{status:"available",acceptedRequestId:"",updatedAt:now()});
    return batch.commit();
  };
  await answer(a,"owner","adoptionRequests",{id},x);
  await deny(relist());
  assert.equal((await getDoc(doc(a,listing))).data().status,"reserved");
  await deny(updateDoc(doc(a,path),{ownerYes:!x,votedAt:now()}));
  if(x)await deny(updateDoc(doc(b,path),{peerYes:true,votedAt:now()}));
  await answer(b,"peer","adoptionRequests",{id},y);
  assert.equal((await getDoc(doc(a,listing))).data().status,x&&y?"adopted":"reserved");
  await deny(updateDoc(doc(b,path),{peerYes:!y,votedAt:now()}));
  if(x&&y)await deny(relist());
  else await relist();
});
test("matched lost and found, no replay or deleted report", async()=>{
  const lost="L".repeat(20),found="F".repeat(20);
  const pair={lost,found,ownerId:"owner",peerId:"peer",id:lost+"_"+found};
  const lf="lostFoundReports/";
  await seed(lf+lost,{createdAt:new Date(1000),kind:"lost",ownerId:"owner",status:"active"});
  await seed(lf+found,{createdAt:new Date(1000),kind:"found",ownerId:"peer",status:"active"});
  await deny(setDoc(doc(c,"reunionVotes",pair.id),{...pair,ownerYes:true,votedAt:now()}));
  await answer(b,"peer","reunionVotes",pair,true,true);
  for(const [db,field,uid] of [[a,"ownerId","owner"],[b,"peerId","peer"]])
    assert.equal((await getDocs(query(collection(db,"reunionVotes"),where(field,"==",uid)))).size,1);
  await deny(getDoc(doc(c,"reunionVotes",pair.id)));
  await answer(a,"owner","reunionVotes",pair,true);
  assert.equal((await getDoc(doc(b,lf+found))).data().matchId,pair.id);
  await deny(updateDoc(doc(a,lf+lost),{status:"deleted",closedAt:now()}));
  const deleted="D".repeat(20);
  await seed(lf+deleted,{createdAt:new Date(1000),kind:"lost",ownerId:"owner",status:"active"});
  await updateDoc(doc(a,lf+deleted),{status:"deleted",closedAt:now(),outcome:"other"});
  await deny(getDoc(doc(b,lf+deleted)));
  await deny(updateDoc(doc(a,lf+deleted),{status:"active"}));
});
test("SOS binds selected helpers and protects ratings and totals",async()=>{
  const id="case";
  await seed("sos/"+id,{createdAt:new Date(1000),status:"active",ownerId:"owner"});
  for(const uid of ["peer","other"])await seed("sos/"+id+"/offers/"+uid,{createdAt:new Date(2000),helperId:uid,assistanceType:"rescue",ratingEligible:true});
  await resolveReport(a,"owner",id,[{helperId:"peer",stars:4},{helperId:"other",stars:5}],"rescued");
  const votes=await getDocs(query(collection(a,"sosVotes"),where("ownerId","==","owner")));
  assert.equal(votes.size,2);
  for(const vote of votes.docs){
    const peer=vote.data().peerId==="peer";
    await deny(updateDoc(doc(peer?c:b,vote.ref.path),{peerYes:true,votedAt:now()}));
    await answer(peer?b:c,vote.data().peerId,"sosVotes",{id:vote.id},peer);
    await deny(updateDoc(doc(peer?b:c,vote.ref.path),{peerYes:!peer,votedAt:now()}));
    await deny(updateDoc(doc(a,"helperStats",vote.data().peerId,"results",vote.data().key),{stars:1}));
  }
  for(const path of ["impact/public","impact/admin","impactMembers/owner"])await deny(setDoc(doc(a,path),{payload:"[]"}));
});
test("only assigned verified vet can complete accepted appointment", async()=>{
  const vet=client("vet");
  const path="veterinaryAppointments/visit";
  await seed("clinicSlots/vet/slots/key",{appointmentId:"visit"});
  const complete=db=>updateDoc(doc(db,path),{status:"completed",completedAt:now(),updatedAt:now()});
  const profile={specialty:"veterinarian",accountType:"professional",verificationStatus:"verified"};
  await seed("users/vet",profile);
  for(const status of ["pending","cancelled","rejected","accepted"]){
    await seed(path,{slotId:"key",status,acceptedAt:new Date(1000),ownerId:"owner",veterinarianId:"vet",appointmentDateTime:new Date(100000)});
    if(status!=="accepted")await deny(complete(vet));
  }
  await deny(complete(a));
  await seed("users/vet",{...profile,verificationStatus:"revoked"});
  await deny(complete(vet));
  await seed("users/vet",profile);
  await complete(vet);
  await deny(complete(vet));
});
test("publisher reads the committed votes and only exposes aggregate totals",async t=>{
  const send=globalThis.fetch;
  const url=process.env.ACTIONS_ID_TOKEN_REQUEST_URL;
  process.env.ACTIONS_ID_TOKEN_REQUEST_URL="http://"+host+"/test-token";
  t.after(()=>{if(url)process.env.ACTIONS_ID_TOKEN_REQUEST_URL=url;else delete process.env.ACTIONS_ID_TOKEN_REQUEST_URL});
  t.mock.method(globalThis,"fetch",async (input,init)=>{
    const u=new URL(input);
    if(u.pathname==="/test-token")return Response.json({value:"emulator"});
    if(u.hostname==="sts.googleapis.com")return Response.json({access_token:"owner"});
    assert.equal(u.hostname,"firestore.googleapis.com");
    const rename=s=>s.replaceAll("projects/rifq-app-2026/","projects/"+projectId+"/");
    const res=await send("http://"+host+rename(u.pathname),{...init,redirect:"error",body:rename(init.body)});
    const text=await res.text();
    assert.ok(res.ok,text.slice(0,240));
    return new Response(text.replaceAll("projects/"+projectId+"/","projects/rifq-app-2026/"));
  });
  for(const attempt of [1,2])await import("../.github/rifq-impact/publish.mjs?test="+attempt);
  const read=async(db,path)=>JSON.parse((await getDoc(doc(db,path))).data().payload);
  const publicData=await read(a,"impact/public");
  for(const key of ["care","rescues","adoptions","reunions","helpers","contributions"])assert.equal(publicData[key],1,key);
  assert.equal(publicData.rate,100);
  assert.deepEqual(await read(b,"impactMembers/peer"),{cases:1,rescues:1,adoptions:1,reunions:1});
  await deny(getDoc(doc(a,"impactMembers/peer")));
  await deny(getDoc(doc(a,"impact/admin")));
  t.mock.restoreAll();
  await seed("administrators/other",{active:true});
  const rows=await read(c,"impact/admin");
  assert.equal(rows.filter(r=>r.type==="sos").length,1);
  assert.equal(rows.find(r=>r.type==="sos").delay,1000);
  assert.equal(rows.find(r=>r.type==="closure").helpers.length,1);
  // Exercise the actual mobile readers against the hosted publisher's wire format.
  function observe(db, path) {
    return new Promise((resolve, reject) => {
      const receive = result => {
        stop();
        if (result.error || result.missing) reject(Error(result.error || "missing snapshot"));
        else resolve(result);
      };
      const stop = path === "impactMembers/peer"
        ? watchMember(db, "peer", receive)
        : watchPublished(db, path, receive);
    });
  }
  const [community, admin, member] = await Promise.all([
    observe(a, "impact/public"), observe(c, "impact/admin"), observe(b, "impactMembers/peer"),
  ]);
  assert.deepEqual(community.data, publicSummary(admin.data));
  assert.deepEqual(community.data, publicData);
  assert.deepEqual(admin.data, rows);
  assert.deepEqual(member.data, {cases:1,rescues:1,adoptions:1,reunions:1});
  assert.equal(member.date, community.date);
  assert.equal(admin.date, community.date);
});
