import { readFile } from "node:fs/promises";
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { initializeApp, deleteApp } from "firebase/app";
import { connectFirestoreEmulator, getFirestore, doc, collection, query, where,
  getDocs, getDocFromServer, setDoc, deleteDoc, updateDoc, serverTimestamp, setLogLevel, writeBatch } from "firebase/firestore";
const host = process.env.FIRESTORE_EMULATOR_HOST;
assert.match(host ?? "", /^127\.0\.0\.1:\d+$/);
// Separate namespace prevents concurrent moderation fixtures shifting the feed pagination suite.
const projectId = "demo-stores-" + randomUUID().slice(0,8);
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
before(async () => {
  const content = await readFile(new URL("../docs/firestore.rules",import.meta.url),"utf8");
  const response = await fetch("http://"+host+"/emulator/v1/projects/"+projectId+":securityRules", {
    method:"PUT", redirect:"error", body:JSON.stringify({rules:{files:[{content}]}}),
  });
  assert.ok(response.ok,await response.text());
  await setDoc(ref(root,"administrators",admin.uid), { active:true });
});
after(() => Promise.all(apps.map(app=>deleteApp(app))));
import {directory,saveStore} from "../src/features/stores/stores.js";
const user=client();
const data={name:"اختبار",address:"عنوان افتراضي",area:"مثال",location:{latitude:31,longitude:35},active:false,categories:["dogs","cats"]};
const save=(input,old)=>saveStore(admin.db,admin.uid,input,old);
const load=async id=>({...await read(admin,"petStores",id),id});
test("admin-only audited creation, publication, restriction-safe listing, deactivation",async()=>{
  const id=await save(data);
  await deny(read(user,"petStores",id));
  await deny(getDocs(directory(user.db,true)));
  assert.ok((await getDocs(directory(admin.db,true))).docs.some(d=>d.id===id));
  const initial=await load(id);
  await save({...initial,active:true},initial);
  const published=await read(user,"petStores",id);
  assert.equal(published.adminId,undefined);
  assert.equal((await read(admin,"moderationAudit",published.creationAuditId)).action,"createStore");
  assert.equal((await read(admin,"moderationAudit",published.auditId)).action,"activateStore");
  await setDoc(ref(root,"restrictions",user.uid),{status:"active",expiresAt:new Date(Date.now()+60000)});
  assert.ok((await getDocs(directory(user.db))).docs.some(d=>d.id===id));
  await deny(read(user,"moderationAudit",published.auditId));
  await deny(updateDoc(ref(admin,"moderationAudit",published.auditId),{reason:"changed"}));
  await deny(deleteDoc(ref(admin,"petStores",id)));
  await save(data,await load(id));
  await deny(read(user,"petStores",id));
  assert.ok(!(await getDocs(directory(user.db))).docs.some(d=>d.id===id));
  assert.equal((await read(admin,"moderationAudit",(await load(id)).auditId)).action,"deactivateStore");
});
test("no bypass via direct writes or unaudited admin updates",async()=>{
  const id=await save({...data,active:true});
  await deny(saveStore(user.db,user.uid,data));
  await deny(setDoc(ref(user,"petStores","fake"),data));
  await deny(updateDoc(ref(user,"petStores",id),{active:false}));
  await deny(updateDoc(ref(admin,"petStores",id),{active:false,updatedAt:stamp()}));
  await deny(deleteDoc(ref(user,"petStores",id)));
  const app=initializeApp({projectId},randomUUID());
  apps.push(app);
  const guest=getFirestore(app);
  connectFirestoreEmulator(guest,"127.0.0.1",Number(host.split(":")[1]));
  await deny(getDocs(directory(guest)));
});
test("stale edits fail and creation references remain immutable",async()=>{
  const id=await save(data);
  const previous=await load(id);
  const attempts=await Promise.allSettled(["أ","ب"].map(name=>save({...data,name},previous)));
  assert.equal(attempts.filter(r=>r.status==="fulfilled").length,1);
  const edited=await load(id);
  assert.equal(edited.creationAuditId,previous.creationAuditId);
  assert.equal((await read(admin,"moderationAudit",edited.auditId)).action,"editStore");
});
test("malformed audited writes denied",async()=>{
  const id=await save(data);
  for(const patch of [{location:{latitude:-95,longitude:2}},{name:" "},{address:""},{active:1},{adminId:admin.uid},
    {categories:["bad"]},{website:"file:///tmp"},{facebook:"https://facebook.com.evil.org/a"},{instagram:"https://evil.com/x"},{website:"https://example.org/bad path"},{creationAuditId:"fake"},{phone:"bad"}]){
    const batch=writeBatch(admin.db), key=randomUUID();
    batch.set(ref(admin,"moderationAudit",key),{adminId:admin.uid,targetId:id,subjectId:id,action:"editStore",reason:"اختبار",at:stamp()});
    batch.update(ref(admin,"petStores",id),{...patch,updatedAt:stamp(),auditId:key});
    await deny(batch.commit());
  }
});
test("new pet shop registrations and applications blocked, legacy profile retained",async()=>{
  const u=client();
  const legacy={uid:u.uid,email:u.uid+"@example.com",accountType:"professional",specialty:"pet_shop",
    name:"قديم",verificationStatus:"unverified",createdAt:stamp(),updatedAt:stamp()};
  await deny(setDoc(ref(u,"users",u.uid),legacy));
  await setDoc(ref(root,"users",u.uid),legacy);
  await updateDoc(ref(u,"users",u.uid),{name:"تعديل",updatedAt:stamp()});
  assert.equal((await read(u,"users",u.uid)).specialty,"pet_shop");
  await deny(setDoc(ref(u,"verificationRequests",u.uid),{specialty:"pet_shop",ownerId:u.uid,status:"pending"}));
  await deny(saveStore(u.db,u.uid,data));
});

test("admin can create, edit and clear optional public links with an audit",async()=>{
  const id=await save({...data,website:"http://Example.org:8080/path?ref=store&lang=ar#top",
    instagram:"https://www.instagram.com/my.pet/?igsh=YQ%3D%3D",facebook:"m.facebook.com/profile.php?id=42"});
  const created=await load(id);
  assert.equal(created.facebook,"https://m.facebook.com/profile.php?id=42");
  await save({...created,website:" https://example.org/متجر ",instagram:"instagram.com/second",
    facebook:"https://www.facebook.com/share/123/?ref=copy"},created);
  const edited=await load(id);
  assert.equal(edited.instagram,"https://instagram.com/second");
  await save({...edited,website:" ",instagram:"",facebook:""},edited);
  assert.equal((await load(id)).facebook,"");
});
