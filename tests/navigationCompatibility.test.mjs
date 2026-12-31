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
