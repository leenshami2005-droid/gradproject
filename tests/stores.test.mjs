import test from "node:test";
import assert from "node:assert/strict";
import {filterStores,storeFields,contacts} from "../src/features/stores/stores.js";
import {completeProfile,normalizeRegistration} from "../src/features/auth/utils/registration.js";

const first = {name:"تجريبي أ",area:"الشرق",address:"خيالي",location:{latitude:31,longitude:35},categories:["food","birds"],active:true};
const second = {...first,name:"تجريبي ب",area:"الغرب",location:{latitude:32,longitude:35},categories:["fish"],active:false};
test("search Arabic store names, areas and categories, intersect filters",()=>{
  const rows=[first,second];
  for (const text of ["تجريبي أ","الشرق","اغذية","الطيور"]) assert.deepEqual(filterStores(rows,text,""),[first]);
  assert.deepEqual(filterStores(rows,"","fish"),[second]);
  assert.deepEqual(filterStores(rows,"","fish",null,"active"),[]);
  assert.deepEqual(filterStores(rows,"","",null,"inactive"),[second]);
});
test("nearest first with permission and unchanged order without a location",()=>{
  const rows=[first,second];
  assert.deepEqual(filterStores(rows,"","",null),rows);
  const sorted=filterStores(rows,"","",second.location);
  assert.equal(sorted[0].distance,0);
  assert.ok(sorted[1].distance>110);
  assert.equal(first.distance,undefined);
});
test("optional contacts, validation, no unsafe links",()=>{
  assert.equal(storeFields(first).phone,"");
  assert.equal(contacts({website:"javascript:alert(1)"}).website,"");
  assert.equal(contacts({website:"https://example.org/demo"}).website,"https://example.org/demo");
  assert.equal(contacts({instagram:"https://instagram.com/demo/"}).instagram,"https://instagram.com/demo/");
  assert.equal(contacts({phone:"٠٦٠٠٠٠٠٠٠"}).phone,"+96260000000");
  assert.equal(contacts({whatsappNumber:"0700000000"}).whatsappNumber,"+962700000000");
  for(const patch of [{phone:"123"},{whatsappNumber:"bad"},{location:{latitude:91,longitude:5}},
    {instagram:"https://instagram.com.fake.org/x"},{name:" "},{categories:[]},{categories:["bad"]},{area:""}])
    assert.throws(()=>storeFields({...first,...patch}));
});
test("retired store specialty is accepted only for persisted profiles",()=>{
  const old={name:"سابق",uid:"a",accountType:"professional",specialty:"pet_shop",email:"a@example.org",
    createdAt:1,updatedAt:1,verificationStatus:"unverified"};
  assert.ok(completeProfile(old,"a"));
  assert.throws(()=>normalizeRegistration(old));
});

test("store links normalize shared URLs and optional fields",()=>{
  const links=storeFields({...first,website:" HTTP://Shop.Example.org:8080/فرع?lang=ar&v=2#info ",
    instagram:" www.Instagram.com/rifq.jo/?igsh=YQ%3D%3D&utm_source=qr ",
    facebook:"https://m.facebook.com/profile.php?id=123&ref=share"});
  assert.equal(links.website,"http://shop.example.org:8080/فرع?lang=ar&v=2#info");
  assert.equal(links.instagram,"https://www.instagram.com/rifq.jo/?igsh=YQ%3D%3D&utm_source=qr");
  assert.equal(links.facebook,"https://m.facebook.com/profile.php?id=123&ref=share");
  for(const key of ["facebook","instagram","website"]) {
    assert.equal(storeFields({...first,[key]:"  "})[key],"");
    for(const value of ["javascript:alert(1)","https://user@facebook.com/test","https://bad..site/a",
      "file:///tmp","https://example.org\\@instagram.com","https://example.org/%XZ","https://a.com:65536"])
      assert.throws(()=>storeFields({...first,[key]:value}));
  }
  for(const facebook of ["https://facebook.com.evil.org/x","https://instagram.com/me","https://facebook.com/l.php?u=x"])
    assert.throws(()=>storeFields({...first,facebook}));
});

test("admin store links survive editing and Arabic clipboard direction marks", () => {
  for (const website of ["https://example.com", "www.example.com"]) {
    for (const instagram of ["https://www.instagram.com/rifq.jo/", "https://instagram.com/rifq.jo"]) {
      const facebook = "https://www.facebook.com/rifq.jo";
      const data = storeFields({...first, website, instagram: " \u200f"+instagram+"\u200e ", facebook});
      assert.equal(data.instagram, instagram);
      assert.equal(data.facebook, facebook);
      assert.equal(data.website, website.startsWith("www") ? "https://"+website : website);
      assert.deepEqual(storeFields(data), data);
    }
  }
  for (const instagram of ["https://instagram.com.example.com/x", "https://instagram.com/x\u200fy"])
    assert.throws(() => storeFields({...first, instagram}));
});
