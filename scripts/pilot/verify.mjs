// Integration probe uses actual email/password sessions, never mock auth tokens.
import assert from "node:assert/strict";
import {initializeApp,deleteApp} from "firebase/app";
import {getAuth,connectAuthEmulator,signInWithEmailAndPassword} from "firebase/auth";
import {getFirestore,connectFirestoreEmulator,getDocFromServer,getDocsFromServer,query,collection,where,doc,setLogLevel,updateDoc} from "firebase/firestore";
import {directoryQuery} from "../../src/features/appointments/services/directory.js";
import {completeProfile} from "../../src/features/auth/utils/registration.js";
import {dashboard,reports} from "../../src/features/admin/services/queries.js";
import {measure,publicSummary,day,shift} from "../../src/features/impact/metrics.js";
import {dataset} from "./data.mjs";

export async function verify(state,root){
  assert.equal(state.project,"demo-rifq-pilot");
  setLogLevel("silent");
  const {docs}=dataset(state);
  const snapshot=await root.doc("impact/admin").get();
  const rows=JSON.parse(snapshot.get("payload"));
  const all=measure(rows),today=day(Date.now());
  assert.ok(all.rescues<=all.reports && all.contributions>=all.helpers);
  assert.ok(measure(rows,shift(today,-6),today).reports<measure(rows,shift(today,-89),today).reports);
  for(const a of state.accounts){
    const app=initializeApp({apiKey:"demo-rifq-pilot",projectId:state.project},a.key);
    try{
      const auth=getAuth(app);
      connectAuthEmulator(auth,"http://127.0.0.1:9099",{disableWarnings:true});
      const db=getFirestore(app);
      connectFirestoreEmulator(db,"127.0.0.1",8080);
      const {user}=await signInWithEmailAndPassword(auth,a.email,a.password);
      assert.equal(user.uid,a.uid);
      const read=path=>getDocFromServer(doc(db,path));
      const list=(path,...constraints)=>getDocsFromServer(query(collection(db,path),...constraints));
      const check=async(path,...conditions)=>assert.ok((await list(path,...conditions)).size,path);
      await assert.rejects(read("pilotState/review"),{code:"permission-denied"});
      await assert.rejects(updateDoc(doc(db,"pilotState/review"),{approve:["sos","anything"]}),{code:"permission-denied"});
      if(a.key==="operator"){
        assert.deepEqual(await dashboard(db),snapshot.get("stats").slice(0,6));
        for(const kind of ["sos","communityPosts"])assert.equal((await reports(db,{kind,filter:"pending"})).rows.length,1);
        assert.equal((await list("users")).size,20);
        assert.equal((await list("verificationRequests")).size,6);
        assert.ok((await read("impact/admin")).exists());
      }else{
        const profile=(await read("users/"+a.uid)).data();
        assert.ok(completeProfile(profile,a.uid));
        assert.equal(profile.verificationStatus,a.verificationStatus);
        if(a.specialty)assert.equal((await read("verificationRequests/"+a.uid)).get("status"),a.verificationStatus);
        if(a.key==="vet")await check("veterinaryAppointments",where("veterinarianId","==",a.uid));
        if(a.key==="sara"){
          await check("pets",where("ownerId","==",a.uid));
          await check("sos",where("status","in",["active","in_progress"]));
          assert.ok((await getDocsFromServer(directoryQuery(db))).size,"publicClinics");
          await check("communityPosts");
          await check("lostFoundReports",where("status","==","active"));
          await check("adoptionListings",where("status","==","available"));
          await check("veterinaryAppointments",where("ownerId","==",a.uid));
          for(const path of a.activities.filter(p=>p.includes("/vaccinations/")))assert.ok((await read(path)).exists());
          assert.deepEqual(JSON.parse((await read("impact/public")).get("payload")),publicSummary(rows));
          await assert.rejects(read("impactMembers/"+state.accounts[1].uid),{code:"permission-denied"});
          await assert.rejects(read("impact/admin"),{code:"permission-denied"});
        }
        const member=await read("impactMembers/"+a.uid);
        if(a.key==="omar")assert.equal(JSON.parse(member.get("payload")).rescues,3);
      }
      console.log("Login and data verified",a.key);
    }finally{await deleteApp(app)}
  }
  console.log("Seed documents",docs.size,"counts",snapshot.get("stats"),"response time ms",all.average);
}
