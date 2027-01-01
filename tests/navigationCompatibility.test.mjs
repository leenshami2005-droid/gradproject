import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = path => readFileSync(new URL("../src/" + path + ".js", import.meta.url), "utf8");
const navigator = read("navigation/AppNavigator");
function screens(stack) {
  return [...navigator.matchAll(/<(\w+)\.Screen\s+name="([^"]+)"/g)]
    .filter(m => m[1] === stack).map(m => m[2]);
}

test("both home variants retain the same service destinations and restricted role entry points", () => {
  const home = screens("HomeStack");
  const cards = read("features/home/components/PersonalServices");
  for (const name of ["AnimalReport", "Adoption", "Clinics", "LostFound", "Stores"]) {
    assert.ok(home.includes(name), name);
    assert.ok(cards.includes('["' + name + '"'), name);
  }
  for (const name of ["ListingRequests", "AdoptionDetails", "LostFoundDetails", "MyLostFound", "Emergency"])
    assert.ok(home.includes(name), name);
  assert.deepEqual(screens("AdoptionTabs"), ["AdoptionListings", "MyAdoptions", "AdoptionRequests"]);
  for (const name of ["Admin", "Veterinarian", "Rescuer", "MyReports", "Impact", "Assistant"])
    assert.ok(screens("Stack").includes(name), name);
  assert.deepEqual(screens("AuthStack"), ["login", "accountType", "professionalType", "signup"]);
});

test("both paw menus reach impact and assistant and both tab bars respect cancelled presses", () => {
  for (const menu of ["PawMenu", "PersonalPawMenu"]) {
    const code = read("navigation/" + menu);
    for (const route of ["Impact", "Assistant"]) assert.ok(code.includes('route: "' + route + '"'));
    assert.match(code, /navigation\.navigate\(route\)/);
  }
  for (const bar of ["BubbleTabBar", "PersonalTabs"]) {
    const code = read("navigation/" + bar);
    assert.match(code, /canPreventDefault:\s*true/);
    assert.match(code, /!event\.defaultPrevented/);
    assert.match(code, /tabLongPress/);
  }
});

for (const [role, expected] of Object.entries({
  Admin: ["Dashboard", "Statistics", "Review", "AdminAccount"],
  Veterinarian: ["VetHome", "Community", "Account"],
  Rescuer: ["RescuerHome", "Community", "Account"],
})) {
  test(role + " keeps its original right-to-left tabs and authenticated destinations", () => {
    const source = read("navigation/" + role + "Navigator");
    const tabs = [...source.matchAll(/<Tabs\.Screen\s+name="([^"]+)"/g)].map(m => m[1]);
    assert.deepEqual(tabs, expected);
    assert.match(source, /<PersonalTabs /);
    assert.match(read("navigation/PersonalTabs"), /ltr, \{ flexDirection: "row-reverse"/);
    if (role === "Admin") {
      assert.match(source, /<Stack.Screen name="Reports"/);
      assert.match(read("features/admin/screens/AdminLists"), /navigation.navigate\("Reports"\)/);
      assert.doesNotMatch(source, /Danger/);
    }
    if (role === "Rescuer") {
      assert.match(source, /<Stack.Screen name="MyCases"/);
      assert.match(read("features/rescuer/Screens"), /navigation.navigate\("MyCases"\)/);
      assert.doesNotMatch(read("features/account/screens/AccountScreen"), /DangerList|MyCases/);
    }
  });
}

import { returnAfterSave } from "../src/shared/hooks/useReturnAfterSave.js";

test("failed submissions stay open and one focused success returns to the subscribed list", () => {
  let focused=true, pops=0;
  const navigation={isFocused:()=>focused,goBack:()=>pops++};
  const returned={current:false};
  assert.equal(returnAfterSave(navigation,returned,false),false);
  focused=false;
  assert.equal(returnAfterSave(navigation,returned,true),false);
  assert.equal(pops,0);
  focused=true;
  assert.ok(returnAfterSave(navigation,returned,true));
  assert.equal(returnAfterSave(navigation,returned,true),false);
  assert.equal(pops,1);
  for (const path of ["pets/screens/MyPetsScreen","lostFound/screens/LostFoundScreen","appointments/services/useAppointments","rescuer/Controls"])
    assert.match(read("features/"+path),/useFocusEffect/);
});

test("admin history has one account entry, four tabs and no duplicate clinic review screen", () => {
  const admin=read("navigation/AdminNavigator");
  assert.deepEqual([...admin.matchAll(/<Tabs.Screen name="(\w+)"/g)].map(m=>m[1]),["Dashboard","Statistics","Review","AdminAccount"]);
  assert.doesNotMatch(admin,/Assistant/);
  const lists=read("features/admin/screens/AdminLists");
  assert.equal(lists.match(/navigate\("History"\)/g).length,1);
  assert.match(lists.slice(lists.indexOf("function AdminAccount")),/navigate\("History"\)/);
  const details=read("features/admin/screens/AdminDetails");
  assert.doesNotMatch(details,/push\("Member"/);
  assert.match(details,/state.reviewable/);
});
