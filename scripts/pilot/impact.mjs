import {compile} from "../impact-source.mjs";
import {publicSummary} from "../../src/features/impact/metrics.js";

const sources=["sos","sosClosures","adoptionRequests","adoptionListings","lostFoundReports","veterinaryAppointments"];
const operational=["users","verificationRequests","restrictions"];
const groups=["offers","results","reports","flags"];
const unpack = snap => ({
  ...Object.fromEntries(Object.entries(snap.data()).map(([k,v])=>[k,v?.toMillis?.()??v])),
  id:snap.id,
});
function queries(db){
  return Object.fromEntries([...sources,...operational,...groups].map(name=>[name,
    groups.includes(name)?db.collectionGroup(name):db.collection(name)]));
}

// Re-read a single consistent database version. Only the operator controls the
// review file. Never take approval or membership from user-supplied fields.
export async function publish(db,review,run,operation){
  return db.runTransaction(async tx=>{
    const guard=await tx.get(db.doc("pilotState/current"));
    if(guard.get("run")!==run) throw Error("Pilot ownership mismatch");
    const decisions=db.doc("pilotState/review");
    const stored=await tx.get(decisions);
    if(stored.exists){
      if(stored.get("run")!==run) throw Error("Review ownership mismatch");
      review=JSON.parse(stored.get("payload"));
      operation=operation??stored.get("approve");
    }
    if(!review || review.project!==db.projectId) throw Error("Missing or unrelated review");
    const source={}, raw={};
    await Promise.all(Object.entries(queries(db)).map(async ([name,q])=>{
      raw[name]=(await tx.get(q)).docs;
      source[name]=raw[name].map(unpack);
    }));
    const results=new Set(raw.results.map(d=>d.ref.path));
    const closures=new Map(source.sosClosures.map(c=>[c.reportId,c]));
    const pending=[];
    for(const r of source.sos){
      const c=closures.get(r.id);
      r.offers=raw.offers.filter(d=>d.ref.path==="sos/"+r.id+"/offers/"+d.id).map(d=>({
        ...unpack(d),confirmed:!!c && c.ownerId===r.ownerId && results.has("helperStats/"+d.id+"/results/"+c.id)
      }));
      if(r.status==="resolved" && !r.hidden && !Object.hasOwn(review.sos,r.id))
        pending.push(["sos",r.id,r.outcome,r.offers.filter(o=>o.confirmed).map(o=>o.id)]);
    }
    for(const a of source.adoptionListings)
      if(a.status==="adopted" && a.acceptedRequestId && !review.adoptions.includes(a.id)) pending.push(["adoption",a.id]);
    for(const r of source.lostFoundReports)
      if(r.status==="closed" && r.outcome==="reunited" && !review.reunions.flat().includes(r.id)) pending.push(["reunion",r.id]);

    if(operation){
      const [kind,...ids]=operation;
      if(!["sos","adoption","reunion"].includes(kind) || new Set(ids).size!==ids.length || !ids.length || !ids.every(id=>pending.some(([k,key])=>k===kind&&key===id))) throw Error("Choose pending records only");
      if(kind==="reunion") review.reunions.push(ids);
      else if(kind==="adoption") review.adoptions.push(...ids);
      else for(const id of ids){
        const [, ,outcome,helpers]=pending.find(([k,key])=>k===kind&&key===id);
        if(outcome==="rescued"&&!helpers.length) throw Error("Missing independently confirmed helper result");
        Object.defineProperty(review.sos,id,{value:{rescued:outcome==="rescued",helpers},enumerable:true});
      }
    }
    const {rows,members}=compile(source,review);
    const summary=publicSummary(rows);
    const count=predicate=>source.users.filter(predicate).length;
    const complaints=(name,parent)=>raw[name].filter(d=>d.ref.path===parent+"/"+d.ref.parent.parent?.id+"/"+name+"/"+d.id&&d.get("status")==="pending").length;
    const stats=[source.users.length,count(u=>u.specialty==="veterinarian"&&u.verificationStatus==="verified"),
      source.verificationRequests.filter(r=>r.status==="pending").length,
      complaints("reports","communityPosts"),complaints("flags","sos"),
      source.restrictions.filter(r=>r.expiresAt>Date.now()).length,
      count(u=>u.accountType==="personal"),count(u=>u.specialty==="veterinarian"),count(u=>u.specialty==="rescuer"),
      count(u=>u.verificationStatus==="verified"),count(u=>u.verificationStatus==="rejected")];
    const snapshots=new Map([["impact/admin",rows],["impact/public",summary],
      ...[...members].map(([uid,data])=>["impactMembers/"+uid,data])]);
    const old=(await Promise.all(["impact","impactMembers"].map(name=>tx.get(db.collection(name))))).flatMap(s=>s.docs);
    if(old.some(d=>d.get("pilotRun")!==run)) throw Error("Refusing to replace unrelated snapshots");
    const previous=new Map(old.map(d=>[d.ref.path,d.data()]));
    const payload=JSON.stringify(review);
    const candidates=JSON.stringify(pending.filter(([kind,id])=>!operation || kind!==operation[0] || !operation.slice(1).includes(id)));
    if(!stored.exists || stored.get("payload")!==payload || stored.get("candidates")!==candidates || operation)
      tx.set(decisions,{run,payload,candidates,approve:null});
    for(const [path,data] of snapshots){
      const payload=JSON.stringify(data);
      if(Buffer.byteLength(payload)>900000) throw Error("Snapshot limit");
      const prior=previous.get(path);
      const extra=path==="impact/admin"?{stats}:{};
      if(prior?.payload!==payload || JSON.stringify(prior?.stats)!==JSON.stringify(extra.stats))
        tx.set(db.doc(path),{pilotRun:run,payload,asOf:guard.readTime,...extra});
    }
    for(const d of old) if(!snapshots.has(d.ref.path)) tx.delete(d.ref);
    return {summary,stats,pending,review};
  },{maxAttempts:1});
}

export function subscribe(db,enqueue,fail){
  const stops=Object.values(queries(db)).map(q=>q.onSnapshot(enqueue,fail));
  stops.push(db.doc("pilotState/review").onSnapshot(s=>{if(s.get("approve"))enqueue()},fail));
  return ()=>stops.forEach(stop=>stop());
}
