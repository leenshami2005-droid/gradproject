import test from "node:test";
import assert from "node:assert/strict";
import { evidence, verdict } from "../.github/rifq-impact/outcomes.mjs";
import { compile } from "../.github/rifq-impact/impact-source.mjs";
import { measure } from "../src/features/impact/metrics.js";
import { status } from "../src/features/impact/voteService.js";
const base=()=>({sos:[],sosVotes:[],reunionVotes:[],lostFoundReports:[],adoptionRequests:[],adoptionListings:[],veterinaryAppointments:[]});
const stats=s=>compile(s,evidence(s));
test("pending is neither a success nor failure and conflicts fail",()=>{
  for(const ownerYes of [true,false,undefined])for(const peerYes of [true,false,undefined]){
    const expected=[ownerYes,peerYes].includes(undefined)?"pending":ownerYes&&peerYes?"success":"failed";
    assert.equal(verdict({ownerYes,peerYes}),expected);
    assert.equal(status({ownerYes,peerYes}),expected);
  }
});
test("one rescue per report, separate confirmed credits and independent response",()=>{
  const s=base();
  const offers=["u","v"].map(id=>({id,helperId:id,createdAt:300,assistanceType:"rescue",confirmed:true}));
  s.sos=[{id:"r",ownerId:"a",createdAt:100,resolvedAt:400,status:"resolved",outcome:"rescued",offers,closureKey:"k"}];
  const read=()=>measure(stats(s).rows);
  assert.equal(read().rescues,0);
  assert.equal(read().average,200);
  assert.equal(read().rate,100);
  s.sosVotes=offers.map(o=>({id:"k_"+o.id,key:"k",reportId:"r",ownerId:"a",peerId:o.id,ownerYes:true,votedAt:500}));
  assert.equal(read().unsuccessful,0);
  for(const v of s.sosVotes)v.peerYes=false;
  assert.equal(read().unsuccessful,1);
  s.sosVotes[0].peerYes=true;
  assert.equal(read().helpers,1);
  assert.equal(stats(s).members.has("v"),false);
  s.sosVotes[1].peerYes=true;
  assert.equal(read().helpers,2);
  assert.equal(read().rescues,1);
  assert.equal(read().contributions,2);
  offers[0].confirmed=false;
  assert.equal(read().helpers,1);
  s.sos[0].status="deleted";
  assert.equal(stats(s).rows.length,0);
});
test("paired reunion, accepted adoption and verified care only",()=>{
  const s=base();
  s.lostFoundReports=["lost","found"].map((kind,i)=>({kind,id:kind,matchId:"pair",ownerId:i?"b":"a",status:"closed",outcome:"reunited",createdAt:100,closedAt:200}));
  s.reunionVotes=[{id:"pair",lost:"lost",found:"found",ownerId:"a",peerId:"b",ownerYes:true,peerYes:true,votedAt:200}];
  s.adoptionListings=[{id:"l",ownerId:"a",status:"adopted",acceptedRequestId:"req",updatedAt:300}];
  s.adoptionRequests=[{id:"req",listingId:"l",ownerId:"a",applicantId:"b",status:"accepted",updatedAt:100,votedAt:300,ownerYes:true,peerYes:true}];
  s.veterinaryAppointments=["completed","cancelled","pending","rejected","accepted"].map(status=>({id:status,status,ownerId:"a",veterinarianId:"v",acceptedAt:100,appointmentDateTime:200,completedAt:300}));
  const {rows,members}=stats(s);
  assert.equal(measure(rows).care,1);
  for(const id of ["a","b"])assert.deepEqual(members.get(id),{cases:0,rescues:0,adoptions:1,reunions:1});
  s.lostFoundReports[1].status="deleted";
  delete s.adoptionRequests[0].ownerYes;
  assert.equal(stats(s).members.size,0);
});
