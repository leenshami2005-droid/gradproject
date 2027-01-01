import {test} from "node:test";
import assert from "node:assert/strict";
import {dangerLocation,qualifications,reportFields,result,outcomes} from "../src/features/rescuer/cases.js";
import {profileFields,completeProfile} from "../src/features/auth/utils/registration.js";
const form={fullName:"سامي",phone:"٠٧٩١٢٣٤٥٦٧",years:"١٢",specialties:["dogs","cats"],experience:"إنقاذ",evidence:"مرجع"};
test("registration stays unverified, private evidence outside user profile",()=>{
  const user=profileFields({uid:"a",email:"a@a.a"},{...form,name:"سامي",specialty:"rescuer",accountType:"professional"},Date.now);
  assert.ok(completeProfile(user,"a"));
  assert.equal(user.verificationStatus,"unverified");
  assert.equal(user.evidence,undefined);
  const data=qualifications({...form,approved:["dogs"]});
  assert.equal(data.approved,undefined);
  assert.equal(data.years,12);
  assert.equal(data.phone,"+962791234567");
});
test("invalid qualifications",()=>{
  for(const patch of [{fullName:" "},{experience:""},{phone:"123"},{years:"-1"},{years:""},{specialties:[]},
    {specialties:["dogs","dogs"]},{specialties:["sharks"]}]) assert.throws(()=>qualifications({...form,...patch}));
});
test("only coarse coordinates and safe summary fields are discoverable",()=>{
  const data={category:"dogs",description:"كلب",area:"عمان",address:"شارع الجامعة",location:{latitude:31.98,longitude:35.921},phone:form.phone};
  const {summary,details}=reportFields(data);
  assert.deepEqual(Object.keys(summary),["category","description","area","latCell","lngCell"]);
  assert.equal(details.longitude,35.921);
  for(const patch of [{location:null},{location:{latitude:91,longitude:0}},{location:{latitude:0,longitude:NaN}},{description:form.phone},{category:"invalid"}]) assert.throws(()=>reportFields({...data,...patch}));
});
test("only safe cases count, referrals independent",()=>{
  for(const code of Object.keys(outcomes)){
    assert.equal(result(code).successful,code==="safe");
    assert.equal(result(code).referred,code==="referred");
  }
  assert.throws(()=>result(""));
  assert.throws(()=>result("safe","x".repeat(501)));
});

test("geocoding fallback and private address never expose street or exact coordinates in discovery",()=>{
  const location={latitude:0,longitude:180};
  for (const address of [null,{}, {city:"عمان",street:"طريق 42"}, {city:"حي 2",formattedAddress:"Street 12"}]) {
    const data=dangerLocation(location,address);
    const {summary,details}=reportFields({...data,phone:form.phone,category:"dogs",description:"كلب"});
    assert.ok(details.address);
    assert.equal(details.latitude,0);
    assert.equal(summary.area,address?.city==="عمان"?"عمان":"الموقع محدد على الخريطة");
    if (address?.formattedAddress) assert.equal(details.address,address.formattedAddress);
  }
});
