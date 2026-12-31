// Mutating scenario for a disposable local emulator session only.
import assert from "node:assert/strict";
import {setTimeout as wait} from "node:timers/promises";
import {initializeApp,deleteApp} from "firebase/app";
import {connectAuthEmulator,getAuth,signInWithEmailAndPassword} from "firebase/auth";
import {connectFirestoreEmulator,getFirestore,getDocFromServer,doc,setDoc,collection,updateDoc,serverTimestamp} from "firebase/firestore";
import {changeBooking} from "../../src/features/appointments/services/bookings.js";
import {resolveReport} from "../../src/features/sos/services/reliability.js";
import {setLike} from "../../src/features/community/services/communityWrites.js";
import {watchPublished} from "../../src/features/impact/impactSource.js";
import {measure,publicSummary} from "../../src/features/impact/metrics.js";
import {publish,subscribe} from "./impact.mjs";
import {dataset} from "./data.mjs";

export async function exercise(state,root){
  assert.equal(state.project,"demo-rifq-pilot");
  const {docs,review}=dataset(state);
  const apps=[],stops=[],sessions={};
  let queue=Promise.resolve(),timer,problem;
  const commit=operation=>publish(root,review,state.run,operation);
  const schedule=()=>{
    clearTimeout(timer);
    timer=setTimeout(()=>{queue=queue.then(()=>commit()).catch(e=>{problem=e})},500);
  };
  async function until(test){
    for(let i=0;i<300;i++){
      if(problem)throw problem;
      if(test())return;
      await wait(100);
    }
    throw Error("Timed out waiting for live pilot metrics");
  }
  try{
    for(const a of state.accounts.filter(a=>["sara","omar","ali","vet","operator"].includes(a.key))){
      const app=initializeApp({projectId:state.project,apiKey:state.project},a.key);
      apps.push(app);
      const auth=getAuth(app);
      connectAuthEmulator(auth,"http://127.0.0.1:9099",{disableWarnings:true});
      await signInWithEmailAndPassword(auth,a.email,a.password);
      const db=getFirestore(app);
      connectFirestoreEmulator(db,"127.0.0.1",8080);
      sessions[a.key]={...a,db};
    }
    const {sara,omar,ali,vet,operator}=sessions;
    let admin,member,community;
    stops.push(watchPublished(operator.db,"impact/admin",v=>{if(v.data)admin=v.data}),
      watchPublished(omar.db,"impactMembers/"+omar.uid,v=>{if(v.data)member=v.data}),
      watchPublished(sara.db,"impact/public",v=>{if(v.data)community=v.data}),
      subscribe(root,schedule,e=>{problem=e}));
    await until(()=>admin&&community&&member);
    const before=measure(admin),initial=member.rescues;
    const sos=doc(collection(sara.db,"sos"));
    await setDoc(sos,{ownerId:sara.uid,caseType:"injured",status:"active",createdAt:serverTimestamp(),
      description:"تجربة الإنقاذ",whatsappNumber:"+12025550110",location:{latitude:31.95,longitude:35.91}});
    await until(()=>measure(admin).reports===before.reports+1);
    await setDoc(doc(omar.db,sos.path+"/offers/"+omar.uid),{helperId:omar.uid,helperName:omar.name,
      assistanceType:"transport",message:"سأساعد بالنقل",ratingEligible:true,createdAt:serverTimestamp()});
    await until(()=>measure(admin).answered===before.answered+1);
    await resolveReport(sara.db,sara.uid,sos.id,[{helperId:omar.uid}],"rescued");
    await until(()=>measure(admin).unknown===before.unknown+1);
    assert.equal(member.rescues,initial);
    await root.doc("pilotState/review").update({approve:["sos",sos.id]});
    await until(()=>member.rescues===initial+1&&community.rescues===before.rescues+1);
    console.log("Offer, resolution, independent verification and live member credit passed");
    const find=test=>[...docs].find(([path,d])=>test(path,d))[0];
    const listing=find((path,d)=>path.startsWith("adoptionListings/")&&d.status==="reserved");
    await updateDoc(doc(sara.db,listing),{status:"adopted",updatedAt:serverTimestamp()});
    await updateDoc(doc(ali.db,"lostFoundReports/pepper"),{status:"closed",outcome:"reunited",closedAt:serverTimestamp()});
    const visit=find((path,d)=>path.startsWith("veterinaryAppointments/")&&d.status==="accepted"&&d.appointmentDateTime<Date.now());
    await changeBooking(vet.db,vet.uid,visit.split("/")[1],"completed");
    await until(()=>community.care===before.care+1);
    assert.equal(community.adoptions,before.adoptions);
    assert.equal(community.reunions,before.reunions);
    await commit(["adoption",listing.split("/")[1]]);
    await commit(["reunion","pepper"]);
    await until(()=>community.reunions===before.reunions+1&&community.adoptions===before.adoptions+1&&measure(admin).reunions===community.reunions);
    assert.deepEqual(community,publicSummary(admin));
    for(let i=0;i<2;i++)await setLike(omar.db,omar.uid,"story1",true);
    assert.ok((await getDocFromServer(doc(omar.db,"communityPosts/story1/likes/"+omar.uid))).exists());
    console.log("Confirmed adoption, reunion, completed appointment, shared totals and idempotent likes passed");
  }finally{
    for(const stop of stops)stop();
    clearTimeout(timer);
    await queue;
    await Promise.all(apps.map(deleteApp));
  }
}
