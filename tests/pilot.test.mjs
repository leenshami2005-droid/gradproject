import test from "node:test";
import assert from "node:assert/strict";
import {pilotConfig} from "../src/config/pilot.js";
import {accounts,dataset} from "../scripts/pilot/data.mjs";

test("pilot modes reject mixed settings and production targets",()=>{
  const hosted={mode:"hosted",projectId:"rifq-pilot-example",apiKey:"test",appId:"test"};
  assert.equal(pilotConfig({}),null);
  assert.equal(pilotConfig(hosted,"real").projectId,hosted.projectId);
  assert.equal(pilotConfig({mode:"local",local:true}).projectId,"demo-rifq-pilot");
  for(const overrides of [{demo:true},{projectId:"rifq-app-2026"},{local:true},{mode:null},{apiKey:"real"},{appId:""}])
    assert.throws(()=>pilotConfig({...hosted,...overrides},"real"));
});

test("pilot fixture links distinct participants, activities and chronological appointments",()=>{
  const run="abcd1234",anchor=Date.now();
  const list=accounts(run,false);
  const state={accounts:list,run,admin:"operator",project:"rifq-pilot-example",anchor};
  const {docs}=dataset(state);
  assert.deepEqual(dataset(state).docs,docs);
  for(const key of ["email","uid","password"])assert.equal(new Set(list.map(a=>a[key])).size,20);
  for(const a of list){
    assert.ok(a.activities.length && a.activities.every(path=>docs.has(path)));
    assert.equal(docs.get("users/"+a.uid).verificationStatus,a.verificationStatus);
  }
  for(const [path,v] of docs){
    if(path.startsWith("veterinaryAppointments/")){
      assert.ok(v.createdAt<v.appointmentDateTime);
      if(v.completedAt)assert.ok(v.acceptedAt<v.appointmentDateTime && v.appointmentDateTime<=v.completedAt && +v.completedAt<=anchor);
    }
    if(path.includes("/offers/")){
      const report=docs.get(path.split("/offers/")[0]);
      assert.notEqual(v.helperId,report.ownerId);
      assert.ok(v.createdAt>=report.createdAt && (!report.resolvedAt || v.createdAt<=report.resolvedAt));
    }
  }
});
