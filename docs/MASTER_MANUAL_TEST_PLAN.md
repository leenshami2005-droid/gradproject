# RIFQ • Master manual acceptance plan

**Start here on a physical iPhone.** Run setup 1–5, then Q01–Q08. Stop if either Safari check fails. No Xcode, simulator, hosted Firebase project or deployment is needed. All 84 manual results are blank.

Run date ______  Tester ______  iPhone / iOS ______  Expo Go version ______  Branch helper-reliability  Build or working-tree date ______  Second device ______

## 1. Prepare the Mac and iPhone • 10–25 min

1. Use a trusted private Wi-Fi network with device-to-device connections enabled. Avoid guest networks, VPNs, port forwarding and public tunnels. Keep the Mac awake and charging. The emulators have privileged development endpoints and use cleartext HTTP. The relay limits source IPs but does not authenticate devices. Use only invented data.
2. Install [Expo Go](https://expo.dev/go) on the iPhone and check SDK 58 compatibility. If the available iOS client rejects SDK 58, record Blocked. Do not upgrade project packages during acceptance. On iPhone open Settings → Wi-Fi → ⓘ beside the connected network. Copy **IP Address** under IPv4, not Router or Wi-Fi Address. Allow Expo Go access under Settings → Privacy & Security → Local Network when prompted. See [Apple local network access](https://support.apple.com/en-us/102229).
3. The Mac runs the Expo development server. Expo Go runs on the phone. Open four Terminal tabs in the project folder. In each tab run the following. This Mac has Node 24 via nvm. If Node is missing, install the [Node 24 macOS package](https://nodejs.org/en/download) and reopen Terminal. With nvm but no version 24, run `nvm install 24` once.

```sh
cd /Users/altibbi/Desktop/gradproject
if [ -s "$HOME/.nvm/nvm.sh" ]; then
  source "$HOME/.nvm/nvm.sh"
  nvm use 24
fi
node -v
git branch --show-current
```

Expect Node 24 and helper-reliability. Stop if the branch differs. The existing project already has node_modules. If missing on a restored copy, restore the locked installation there with `npm ci` before the session. Do not run dependency repair or Git cleanup on this working tree.

4. In tab A select the Mac's existing Java runtime. If the first command points to a missing directory, install [Temurin JDK 21](https://adoptium.net/temurin/releases/?version=21) for your Mac and use `export JAVA_HOME=$(/usr/libexec/java_home -v 21)` instead. The CLI below runs via npx, so no global Firebase installation or login is required.

```sh
export JAVA_HOME="$HOME/Applications/PhpStorm.app/Contents/jbr/Contents/Home"
export PATH="$JAVA_HOME/bin:$PATH"
java -version
npx --yes firebase-tools@16.0.1 --version
lsof -nP -iTCP:9099 -iTCP:8080 -iTCP:8081 -sTCP:LISTEN
```

Expect Java 21 or newer. No listeners is good. If ports are occupied, close the old server from its own tab. Do not kill unknown processes. First-time downloads need internet. See [Firebase emulator prerequisites](https://firebase.google.com/docs/emulator-suite/install_and_configure).

## 2. Start isolated Firebase • tab A

```sh
npx --yes firebase-tools@16.0.1 emulators:start --only auth,firestore --project demo-rifq
```

Wait for **All emulators ready** with Authentication 127.0.0.1:9099 and Firestore 127.0.0.1:8080. The UI is disabled. The CLI loads the combined local rules. Do not continue after a rules error or a different project ID. Keep this running for the whole session. No import/export means that restarting erases the run. [Demo Firebase projects](https://firebase.google.com/docs/emulator-suite/connect_firestore) have no hosted project resources.

## 3. Connect the iPhone • tab B

```sh
export EXPO_PUBLIC_RIFQ_EMULATOR_HOST="$(ipconfig getifaddr en0)"
echo "Mac IPv4: $EXPO_PUBLIC_RIFQ_EMULATOR_HOST"
printf 'Type the iPhone IPv4 address from Settings, then Return: '
read -r phone
node scripts/iphone-emulators.mjs "$phone"
```

If the Mac address is empty or different from System Settings → Wi-Fi → Details → TCP/IP, check `networksetup -listallhardwareports`. Replace en0 with the Wi-Fi device in **both B and C**. For two phones, stop only B and rerun `node scripts/iphone-emulators.mjs "$phone" "SECOND_PHONE_IPV4"` with the second actual address. Only the Mac and specified addresses are accepted. Keep B open. Allow incoming connections for Node in macOS Firewall if prompted. Do not disable the firewall.

**Before Expo Go**, type the two printed HTTP URLs in iPhone Safari. Use the current Mac address each time. At review it was 192.168.1.91.

| Example URL | Expected response |
| --- | --- |
| http://192.168.1.91:9099/ | JSON containing authEmulator and ready true |
| http://192.168.1.91:8080/ | Ok |

Both must generate connections in B from the iPhone address. Use http explicitly. A browser cannot verify sign-in or private reads. The next steps check both.

## 4. Provision one local administrator • tab D

On a fresh run paste this once. Keep D open for the seed and checks. These literal loopback commands use an emulator-only privileged credential. Never replace their hosts with hosted URLs.

```sh
admin_uid=$(curl -fsS -H 'Content-Type: application/json' --data '{"email":"rifq-admin@example.com","password":"Local-demo-only-493!","returnSecureToken":true}' 'http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:signUp?key=demo-rifq-only' | node -pe 'JSON.parse(require("fs").readFileSync(0,"utf8")).localId')
test -n "$admin_uid" && test "$admin_uid" != undefined && curl -fsS -X PATCH -H 'Authorization: Bearer owner' -H 'Content-Type: application/json' --data '{"fields":{"active":{"booleanValue":true}}}' "http://127.0.0.1:8080/v1/projects/demo-rifq/databases/(default)/documents/administrators/$admin_uid"
echo "$admin_uid"
```

Expect a document under demo-rifq with active true and a nonempty UID. If EMAIL_EXISTS appears, recover the existing local UID using the helper below with `admin_uid=$(uid_for rifq-admin)`, then check the membership. Do not create a second administrator.

## 5. Launch and prove isolation • tab C

```sh
export EXPO_PUBLIC_RIFQ_LOCAL=1
export EXPO_PUBLIC_RIFQ_EMULATOR_HOST="$(ipconfig getifaddr en0)"
export REACT_NATIVE_PACKAGER_HOSTNAME="$EXPO_PUBLIC_RIFQ_EMULATOR_HOST"
echo "$EXPO_PUBLIC_RIFQ_LOCAL $EXPO_PUBLIC_RIFQ_EMULATOR_HOST"
test -n "$EXPO_PUBLIC_RIFQ_EMULATOR_HOST" && npx expo start --go --lan --port 8081 --clear
```

1. Confirm the printed line starts with 1 and matches B. Expect the QR address to use that Mac IP and 8081. In Safari try `http://192.168.1.91:8081/status` with your actual address and expect packager-status:running. Scan **this** QR with Camera → Open in Expo Go. Avoid old Recent Projects entries.
2. Use only the disposable administrator from step 4 first. Check both ports in B and the four Admin tabs. Confirm the first personal signup later appears in tab D. If any check fails, stop before adding data. Do not start the app with bare `npx expo start`. The regular configuration targets hosted Firebase. Local mode uses a distinct named app local-rifq, demo-rifq and a separate saved session. Never enter real credentials. [Expo variables](https://docs.expo.dev/guides/environment-variables/) are bundled and public. Restart C and reload after changing them.
3. **تعذّر التحقق من صلاحيات الحساب** means the membership read failed or no server-confirmed answer arrived in 15 seconds. Cached data is insufficient. A missing administrator document is normal for ordinary members. Do not grant them admin rights. Previously 127.0.0.1 meant the phone itself. If A works but Safari fails, compare both IPs, Wi-Fi isolation, firewall, HTTP scheme, VPN and B logs. If only Expo fails, check Local Network permission, the QR and SDK, then fully close Expo Go, restart C with both variables and rescan. If the emulators restarted, sign out of stale sessions and recreate local fixtures. If permission errors persist, check A for rules errors and verify the demo UID and project. Record the error instead of relaxing rules. A tunnel for Metro alone does not route Firebase.
4. **Live services** include Cloudinary unsigned uploads and image delivery, Unsplash avatars, Apple/Google maps, location lookup, WhatsApp, phone dialer, websites and Instagram. Firebase isolation does not intercept them. Never dial 911, contact strangers, share a real home location, upload real faces or credentials, or submit real medical data. Use approved disposable images and a controlled contact only. Mark external actions Blocked if unavailable. Cloudinary objects can survive removal, failed saves and emulator shutdown.

## Accounts and reusable data

| Code | Email | Name and purpose |
| --- | --- | --- |
| M | rifq-admin@example.com | Staff, provisioned above. Password Local-demo-only-493! |
| A | rifq-a@example.com | سلمى, pet and report owner |
| B | rifq-b@example.com | عمر, applicant and customer without pets |
| V | rifq-v@example.com | ليلى, veterinarian |
| R1 | rifq-r1@example.com | نور, rescue and dangerous response |
| R2 | rifq-r2@example.com | سامي, competing responder |

Use **Rifq-Test-624!** only for the five local signups. Register them through the app when prompted. Switch via حسابي → تسجيل الخروج, then تسجيل الدخول. Keep automatic date/time. T is today in Amman and T+1 is tomorrow. Use 0700000000 for validation-only data, never open it externally. Substitute a number you control before any external contact check. Use a public park on the map, منطقة تجريبية, شارع تجريبي, and five harmless numbered color images. Keep passwords, tokens and exact addresses out of evidence.

**Tab D helpers.** Paste once. These commands inspect disposable local data only. The owner credential bypasses rules, so use these for inventory and fixture preparation only. A successful inventory read never proves client access.

```sh
base='http://127.0.0.1:8080/v1/projects/demo-rifq/databases/(default)/documents'
rifq_show() {
  curl -fsS -H 'Authorization: Bearer owner' "$base/$1" | node -pe 'JSON.stringify(JSON.parse(require("fs").readFileSync(0,"utf8")),null,2)'
}
uid_for() {
  curl -fsS -H 'Authorization: Bearer owner' 'http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/projects/demo-rifq/accounts:batchGet' |
    node -pe 'JSON.parse(require("fs").readFileSync(0,"utf8")).users.find(u=>u.email===process.argv[1]+"@example.com").localId' "$1"
}
rifq_show "administrators/$admin_uid"
```

Use `rifq_show users`, `rifq_show "verificationRequests/$(uid_for rifq-v)"` or `rifq_show petStores` as needed. Use the last part of a document name as its ID. **Seed only after Q03** in D from the project root:

```sh
FIRESTORE_EMULATOR_HOST=127.0.0.1:8080 RIFQ_DEMO_ADMIN_UID="$admin_uid" node scripts/seed-pet-stores.mjs
```

Expect two published fictional stores and one draft. Repeating the script skips existing sample names. Other data is created by the cases below.

## Run order and timing

| Order | Group | Suggested time | Focus |
| --- | --- | --- | --- |
| 0 | Setup | 08:30–09:00 | Mac, Safari, local admin |
| 1 | Quick smoke | 09:00–09:30 | Five signups, reusable requests and A's fixtures |
| 2 | Critical end-to-end | 09:30–11:30 | Approvals, bookings, SOS, dangerous cases, Community |
| 3 | Security and cross-account | 11:45–13:00 | Moderation, privacy and restrictions |
| 4 | Full regression | 14:00–16:00 | Health, listings, store management and edge cases |
| 5 | UI and physical device | 16:00–16:45 | Layout, media, network and handoffs |

Allow extra time for first downloads, optional fixtures, clock boundaries and retests. If short on time, finish smoke and Critical rows with their prerequisites first. Group adjacent actions for the same person. Leave created records intact until their last use. For a failed prerequisite, note its ID and mark dependent cases Blocked.

**Navigation shortcuts.** Personal SOS is طلب مساعدة طارئة · SOS at the top of Home. Manage it via حسابي → بلاغاتي → حالات الإنقاذ SOS. The dangerous service is a separate Home tile and filter under بلاغاتي. Lost & Found has its own بلاغاتي inside the service. Adoption creation is under إعلاناتي. Use حسابي → حجوزاتي for visits, and tap a pet under حسابي for health entries. On professional accounts, return to Home after a decision to refresh. For owner-only or staff actions, locate the item by its test name. If an item appears stale, record the delay before refocusing.

**[2] means simultaneous independent sessions.** Use another allowlisted phone on the same Wi-Fi, scanning the same QR. One phone plus a second independent Expo Go device is sufficient. On one iPhone, sign out, switch, reopen and verify the saved state. For races, reserve first and retry from the second account. Record this as sequential evidence only. Mark the live/race case Blocked until actually simultaneous. Two tabs of the same Expo Go install do not isolate identities.

For each row, carry out numbered actions in order. Check one outcome only after testing. Use Notes for IDs, evidence, failed substeps and dependencies. No checked box means unrun.


## 1. Quick smoke testing

### Q01 · Emulator isolation and Admin login

**Priority** Critical · **Account** M<br>
**Preconditions** Setup complete, newly scanned QR.<br>
**Steps** 1. Open both Safari URLs again. 2. Sign in as M. 3. Check tab B logs, dashboard, التوثيق, البلاغات and حسابي. 4. Sign out.<br>
**Expected** Both endpoints answer. Four staff tabs appear without ordinary signup. No membership error. Login returns after sign-out.<br>
**Actual result** ____________________

- [ ] Pass
- [ ] Fail
- [ ] Blocked

**Notes** ____________________

### Q02 · Personal signup and validation

**Priority** Critical · **Account** A<br>
**Preconditions** Fresh emulator.<br>
**Steps** 1. Try empty login and a wrong password for M. 2. Tap إنشاء حساب → حساب شخصي. Try mismatched passwords. 3. Register A correctly, tapping submit twice. 4. Deny GPS. Run rifq_show users in D.<br>
**Expected** Arabic validation, one matching local profile, personal Home with SOS and services. No staff controls or location dependency.<br>
**Actual result** ____________________

- [ ] Pass
- [ ] Fail
- [ ] Blocked

**Notes** ____________________

### Q03 · Empty directory and sample preparation

**Priority** High · **Account** A<br>
**Preconditions** No stores seeded.<br>
**Steps** 1. Scroll Home → متاجر الحيوانات. 2. Observe loading then empty state. 3. Run the D seed twice. 4. Reopen the directory and inspect rifq_show petStores.<br>
**Expected** Empty text before seeding. Three total documents, exactly two visible, no fake distance or inactive listing.<br>
**Actual result** ____________________

- [ ] Pass
- [ ] Fail
- [ ] Blocked

**Notes** ____________________

### Q04 · Personal profile and first pet

**Priority** Critical · **Account** A<br>
**Preconditions** Personal profile loaded.<br>
**Steps** 1. حسابي → edit name. Cancel once, save سلمى اختبار. 2. Add لوز, قط, شيرازي, approximate age سنتان, weight 4 and healthy status. 3. Open the pet, inspect three empty health sections. 4. Restart from the same QR.<br>
**Expected** Name and one pet persist. No reminders, vaccines or medical history yet. No duplicate after restart.<br>
**Actual result** ____________________

- [ ] Pass
- [ ] Fail
- [ ] Blocked

**Notes** ____________________

### Q05 · Second personal session

**Priority** Critical · **Account** B<br>
**Preconditions** Sign A out.<br>
**Steps** 1. Attempt signup with A’s email. 2. Use B’s email instead. 3. Open حسابي, pets, حجوزاتي and بلاغاتي. 4. Sign out.<br>
**Expected** Duplicate email rejected. B starts without A’s private records or pets. Keep B petless.<br>
**Actual result** ____________________

- [ ] Pass
- [ ] Fail
- [ ] Blocked

**Notes** ____________________

### Q06 · Veterinarian registration and application

**Priority** Critical · **Account** V<br>
**Preconditions** At login.<br>
**Steps** 1. Choose حساب مهني. Check only doctor and rescuer options. 2. Choose طبيب بيطري. Try missing clinic and pin, then use عيادة الاختبار and a public pin. 3. Post text V-before in المجتمع. 4. In حسابي open verification. Try blanks and letters only. Submit ن-١٢٣ and C-001 twice. Restart.<br>
**Expected** Clinic and pin required. Professional Home, unbadged post, no helper score or document upload. One pending application persists. No approval control.<br>
**Actual result** ____________________

- [ ] Pass
- [ ] Fail
- [ ] Blocked

**Notes** ____________________

### Q07 · Rescuer onboarding

**Priority** Critical · **Account** R1 then R2<br>
**Preconditions** Use separate signups.<br>
**Steps** 1. Choose حساب مهني → منقذ حيوانات. Open استكمال التسجيل المهني. 2. Try missing evidence, no categories and bad phone. 3. Enter the account name, validation number, ٣ years, dogs and snakes, optional جمعية تجريبية and reference TEST-R1 or TEST-R2. Submit and reopen.<br>
**Expected** Both reach three rescuer tabs. Invalid forms fail, valid forms become pending. No document upload, self-approval or dangerous case access.<br>
**Actual result** ____________________

- [ ] Pass
- [ ] Fail
- [ ] Blocked

**Notes** ____________________

### Q08 · Initial review and dashboard

**Priority** Critical · **Account** M<br>
**Preconditions** Three pending requests.<br>
**Steps** 1. Refresh Home and compare the six counts with D and the queues. 2. In التوثيق inspect V and both rescuers. 3. Try blank rejection reason then reject V and R1 with تصحيح تجريبي. 4. Approve R2 with dogs only.<br>
**Expected** Five user profiles plus Auth-only M, three pending before decisions. Decisions require confirmation. R2 gains dogs only. Reasons and actions appear in سجل القرارات.<br>
**Actual result** ____________________

- [ ] Pass
- [ ] Fail
- [ ] Blocked

**Notes** ____________________


## 2. Critical end-to-end workflows

### E01 · Correct professional applications

**Priority** Critical · **Account** V then R1<br>
**Preconditions** Q08 rejections.<br>
**Steps** 1. V reads reason, retries unchanged numbers, then changes C-001 to C-002 and submits. 2. R1 reads reason and changes evidence to TEST-R1-B. Resubmit. 3. As R1 check البلاغات الخطرة.<br>
**Expected** Unchanged licenses fail. Corrected applications pending once each. R1 has no approved permission.<br>
**Actual result** ____________________

- [ ] Pass
- [ ] Fail
- [ ] Blocked

**Notes** ____________________

### E02 · Approval and incomplete clinic

**Priority** Critical · **Account** A → M → A<br>
**Preconditions** V still has no services.<br>
**Steps** 1. Search العيادات البيطرية for الاختبار as A. 2. M approves V, then R1 with snakes and dogs selected. 3. A repeats search.<br>
**Expected** V remains absent before approval and while incomplete afterward. M sees verified states and audit entries.<br>
**Actual result** ____________________

- [ ] Pass
- [ ] Fail
- [ ] Blocked

**Notes** ____________________

### E03 · Publish eligible clinic

**Priority** Critical · **Account** V<br>
**Preconditions** Approved.<br>
**Steps** 1. Reopen حسابي. Check badge and locked request. 2. Edit name to ليلى اختبار. Open إدارة العيادة. Set public address, tomorrow and two following days, 10:00–12:00, one examination service and validation WhatsApp. Save twice. 3. Post V-after and restart.<br>
**Expected** One searchable clinic after sync. Greeting, clinic and verification persist. Later post has professional badge. No veterinarian reliability row.<br>
**Actual result** ____________________

- [ ] Pass
- [ ] Fail
- [ ] Blocked

**Notes** ____________________

### E04 · Directory and form validation

**Priority** High · **Account** A<br>
**Preconditions** E03. GPS denied.<br>
**Steps** 1. Find V by partial name then clinic. Apply a service and a nonsense search, clear it. 2. Open details → حجز موعد. Select then clear لوز. Try missing date, time, invalid number and empty أخرى reason. 3. Select T+1.<br>
**Expected** Search and filters work, empty state clears, hours, badge, address and image fallback appear. Invalid booking fails. 10:00, 10:30, 11:00 and 11:30 available in Amman.<br>
**Actual result** ____________________

- [ ] Pass
- [ ] Fail
- [ ] Blocked

**Notes** ____________________

### E05 · Slot race [2]

**Priority** Critical · **Account** A + B<br>
**Preconditions** Same unreserved T+1 10:00 visible. One phone can submit A then inspect B’s grid.<br>
**Steps** 1. Choose the same service and slot on both, use validation numbers, B without a pet. 2. Count down and submit together. 3. Check both histories and D with rifq_show veterinaryAppointments.<br>
**Expected** Only one pending request and one corresponding reservation. Loser sees conflict and refreshed availability. If sequential, continue with the single winner.<br>
**Actual result** ____________________

- [ ] Pass
- [ ] Fail
- [ ] Blocked

**Notes** ____________________

### E06 · Rejection and reservation release

**Priority** Critical · **Account** V then winner<br>
**Preconditions** One pending request. If E05 skipped, A books that slot once.<br>
**Steps** 1. V checks Home count, calendar and request details. Cancel rejection dialog, then confirm rejection. 2. Winner opens حسابي → حجوزاتي. Reopen clinic.<br>
**Expected** Dismissal has no effect. Rejection remains in history, pending count falls, 10:00 is free again.<br>
**Actual result** ____________________

- [ ] Pass
- [ ] Fail
- [ ] Blocked

**Notes** ____________________

### E07 · Pet and petless requests

**Priority** Critical · **Account** A then B<br>
**Preconditions** T+1 free.<br>
**Steps** 1. A books 10:00 with لوز, note اختبار and local digits ٠٧٠٠٠٠٠٠٠٠. Double-tap. Open حجوزاتي from success, then pet tasks. 2. B books 10:30 without an animal. 3. B cancels once with dialog dismissed, then confirms.<br>
**Expected** A has one pending visit and no clinic task yet. B can book without pets. Only B’s slot frees. No cross-account history.<br>
**Actual result** ____________________

- [ ] Pass
- [ ] Fail
- [ ] Blocked

**Notes** ____________________

### E08 · Acceptance and linked reminder

**Priority** Critical · **Account** V → A<br>
**Preconditions** A’s 10:00 pending.<br>
**Steps** 1. V opens request, checks note and pet summary, accepts. 2. A opens لوز → المواعيد والمهام القادمة then موعد عيادة. Reopen via حجوزاتي.<br>
**Expected** One accepted booking and one matching reminder, retained slot, correct times and contact options. V cannot see private medical history. A cannot mark the visit completed.<br>
**Actual result** ____________________

- [ ] Pass
- [ ] Fail
- [ ] Blocked

**Notes** ____________________

### E09 · Prepare owner fixtures

**Priority** High · **Account** A<br>
**Preconditions** A signed in. Keep these items for later.<br>
**Steps** 1. Home → طلب مساعدة طارئة · SOS. Try empty form. Create S1 حيوان مصاب and S2 حيوان مريض using their codes in descriptions, different public pins and validation contact. 2. Create a text post P1 and P2 in المجتمع. 3. Check حسابي → بلاغاتي.<br>
**Expected** Required fields validated. Two reports retained under SOS, absent from own help carousel. Both posts persist.<br>
**Actual result** ____________________

- [ ] Pass
- [ ] Fail
- [ ] Blocked

**Notes** ____________________

### E10 · Danger safety and submission

**Priority** Critical · **Account** A<br>
**Preconditions** E09.<br>
**Steps** 1. Open الإبلاغ عن حيوان خطر. Read safety text and 911 label without tapping. Try missing pin and phone digits in public description. 2. Create أفعى with description ثعبان تجريبي and general area الحديقة, private address بوابة تجريبية, public map pin and validation number. Omit photo. 3. Create كلب عدواني described as كلب تجريبي. Call these D1 and D2 in notes.<br>
**Expected** Guidance covers keeping away, children and pets, no risky photos, official help and no guaranteed response. Invalid entries fail. Both active in dangerous My Reports only.<br>
**Actual result** ____________________

- [ ] Pass
- [ ] Fail
- [ ] Blocked

**Notes** ____________________

### E11 · Community and SOS response

**Priority** Critical · **Account** B<br>
**Preconditions** A’s S1 and P1 visible.<br>
**Steps** 1. Find P1, like, unlike and like again. Add comment B1, edit it to B2. 2. Open S1 from Home. Offer transport, attempt duplicate, withdraw, offer again. 3. Inspect D1 visibility on ordinary feeds.<br>
**Expected** One final like, one edited comment, one B offer. No owner controls. Dangerous reports absent.<br>
**Actual result** ____________________

- [ ] Pass
- [ ] Fail
- [ ] Blocked

**Notes** ____________________

### E12 · Professional SOS and discovery

**Priority** Critical · **Account** V then R2 then R1<br>
**Preconditions** E10 active.<br>
**Steps** 1. V opens nearby emergencies → عرض الكل, offers veterinary help on S1. 2. R2 checks dangerous list. 3. R1 opens ordinary SOS and offers rescue on S1. Switch to dangerous and open D1.<br>
**Expected** V sees ordinary cases only. R2 sees dog but no snake. R1 sees both, with only approximate area, time, status and description before acceptance.<br>
**Actual result** ____________________

- [ ] Pass
- [ ] Fail
- [ ] Blocked

**Notes** ____________________

### E13 · Danger assignment race [2]

**Priority** Critical · **Account** R1 + R2<br>
**Preconditions** Both approved for dogs. One phone can claim as R1 and reopen as R2.<br>
**Steps** 1. Open D2 simultaneously. 2. Tap قبول المهمة together. 3. Check both حالاتي lists. 4. Winner opens the assigned task.<br>
**Expected** One winner, one current assignment, exact address and contact available to winner. D2 leaves other discovery lists. Sequential evidence cannot prove a race.<br>
**Actual result** ____________________

- [ ] Pass
- [ ] Fail
- [ ] Blocked

**Notes** ____________________

### E14 · Release and reassignment

**Priority** Critical · **Account** Winner → other rescuer<br>
**Preconditions** D2 assigned. If needed accept once first.<br>
**Steps** 1. Winner opens حالاتي → إدارة المهمة. Try empty release reason, then enter اختبار تبديل and confirm. 2. Check released history. 3. Other rescuer accepts D2. Compare firstAcceptedAt via rifq_show dangerReports before and after.<br>
**Expected** Reason mandatory. D2 returns to active once. New assignment replaces the old one without changing first acceptance. Former assignee loses private access.<br>
**Actual result** ____________________

- [ ] Pass
- [ ] Fail
- [ ] Blocked

**Notes** ____________________

### E15 · Professional outcome

**Priority** Critical · **Account** R1 and D2 assignee<br>
**Preconditions** D1 available and D2 reassigned.<br>
**Steps** 1. R1 accepts D1. Record current Home counts. 2. From حالاتي try closing without outcome. Choose تم التعامل مع الحالة بأمان with note تجربة and confirm once. 3. D2 assignee chooses referral to authorities. Try reopening both.<br>
**Expected** Final outcomes required and immutable. Only D1 increases safe count. Both enter completed history. No stars or SOS score changes. Referrals are separate.<br>
**Actual result** ____________________

- [ ] Pass
- [ ] Fail
- [ ] Blocked

**Notes** ____________________

### E16 · Mixed SOS closure

**Priority** Critical · **Account** A<br>
**Preconditions** Three S1 offers.<br>
**Steps** 1. Open S1 via بلاغاتي. Move to in progress. Start closure, select V, B and R1. Give B 4 stars plus private comment, leave R1 unrated. Cancel once then repeat and confirm. 2. Close S2 without assistance. 3. Reopen both.<br>
**Expected** V confirmation only, no vet comment or stars. One closure per case. No reopening or withdrawal afterward. Both retained in history and removed from discovery.<br>
**Actual result** ____________________

- [ ] Pass
- [ ] Fail
- [ ] Blocked

**Notes** ____________________

### E17 · Reporter tracking and cancellation

**Priority** Critical · **Account** A<br>
**Preconditions** D1 and D2 resolved.<br>
**Steps** 1. Check both outcomes in بلاغاتي → البلاغات الخطرة. 2. Create another dog report D3 described as متابعة. Create a fourth D4 described as إلغاء. 3. Cancel D4, check the final status and try repeating.<br>
**Expected** Results attributed to rescuers. Only an available report can be cancelled. D3 remains active. D4 cannot be assigned or reopened.<br>
**Actual result** ____________________

- [ ] Pass
- [ ] Fail
- [ ] Blocked

**Notes** ____________________

### E18 · Owner controls and moderation evidence

**Priority** High · **Account** A → B → A<br>
**Preconditions** P1 has B2 comment.<br>
**Steps** 1. A checks like/comment counts and tries editing B2. Add an A comment. 2. B reports P1 twice and reports P2 once with different reasons. 3. A edits P1 to P1 updated and deletes P2.<br>
**Expected** Only comment author can edit. One pending report per reporter per target, no automatic hiding or penalty. Deleted post disappears. A cannot see private reports.<br>
**Actual result** ____________________

- [ ] Pass
- [ ] Fail
- [ ] Blocked

**Notes** ____________________

### E19 · Helper results and new assignment

**Priority** Critical · **Account** B then R1<br>
**Preconditions** E16 and E17.<br>
**Steps** 1. Restart B, open Account and compare confirmed count and average. 2. R1 checks Account and حالاتي → مساعدات الإنقاذ SOS. Accept D3. 3. A opens D3.<br>
**Expected** Fresh B shows one confirmed assist and 4 average. R1 gains one confirmation without rating. A sees assigned professional details and contact, no cancel action.<br>
**Actual result** ____________________

- [ ] Pass
- [ ] Fail
- [ ] Blocked

**Notes** ____________________

### E20 · Admin moderation

**Priority** Critical · **Account** M<br>
**Preconditions** P1 edited, P2 deleted and D3 assigned.<br>
**Steps** 1. Open البلاغات → المجتمع, compare P1 reported copy and current version. Inspect P2 retained evidence. 2. Hide P1 with reason, dismiss P2 report. 3. Open البلاغات الخطرة, inspect D3 and history. 4. Check سجل القرارات.<br>
**Expected** Evidence survives edits and deletion. Hiding is distinct from report disposition. Admin can see assigned rescuer and decisions.<br>
**Actual result** ____________________

- [ ] Pass
- [ ] Fail
- [ ] Blocked

**Notes** ____________________

## Local privacy check for the security rows

In tab D paste the helper below after B has registered, before the password reset test. It signs in to **local Auth** as B and prints only the HTTP result of a read. It never uses the privileged owner credential. Use rifq_show separately to find IDs. Replace uppercase placeholders with actual IDs. Check a known existing target first. 200 means allowed, 403 means denied. A 404, failed token or 000 is inconclusive. Run the following in the original tab D so the earlier shell helpers are available. Never send tokens or logs containing them in a bug report.

```sh
rifq_as_b() {
  local token
  token=$(curl -fsS -H 'Content-Type: application/json' --data '{"email":"rifq-b@example.com","password":"Rifq-Test-624!","returnSecureToken":true}' 'http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=demo-rifq-only' | node -pe 'JSON.parse(require("fs").readFileSync(0,"utf8")).idToken') || return 1
  curl -sS -o /dev/null -w '%{http_code}\n' -H "Authorization: Bearer $token" "http://127.0.0.1:8080/v1/projects/demo-rifq/databases/(default)/documents/$1"
}
rifq_as_b "users/$(uid_for rifq-b)"
rifq_as_b "verificationRequests/$(uid_for rifq-v)"
```


## 3. Security and cross-account testing

### S01 · Membership and credential privacy

**Priority** Critical · **Account** B<br>
**Preconditions** Existing A, V and R1. D helpers ready.<br>
**Steps** 1. Run the two example reads above. 2. Run `rifq_as_b "verificationRequests/$(uid_for rifq-r1)"`, `rifq_as_b "users/$(uid_for rifq-a)"` and `rifq_as_b "administrators/$(uid_for rifq-admin)"`. 3. Inspect B’s navigation.<br>
**Expected** Own profile 200, all four other private reads 403. B cannot enter Admin. No license or evidence shown in public cards.<br>
**Actual result** ____________________

- [ ] Pass
- [ ] Fail
- [ ] Blocked

**Notes** ____________________

### S02 · Protected records

**Priority** Critical · **Account** B<br>
**Preconditions** In D use `rifq_show pets`, `rifq_show veterinaryAppointments`, `rifq_show dangerReports`, `rifq_show petStores` and `rifq_show moderationAudit` to find the required IDs.<br>
**Steps** 1. In D run rifq_as_b separately on pets/PET, veterinaryAppointments/VISIT, dangerReports/D3/private/details, petStores/DRAFT and moderationAudit/AUDIT. 2. Repeat on a published petStores/ID.<br>
**Expected** All private reads denied, published store readable. B cannot use another owner’s edit, delete or cancel controls.<br>
**Actual result** ____________________

- [ ] Pass
- [ ] Fail
- [ ] Blocked

**Notes** ____________________

### S03 · Community restoration

**Priority** High · **Account** B → M → B<br>
**Preconditions** P1 hidden.<br>
**Steps** 1. B searches by scrolling or reopens feed. 2. M opens P1 report, restores content and resolves report. 3. B checks updated post, like and B2, then deletes B2.<br>
**Expected** Hidden post absent. Restoration retains social history. Only B removes B2. Report stays reviewed, admin log records each decision.<br>
**Actual result** ____________________

- [ ] Pass
- [ ] Fail
- [ ] Blocked

**Notes** ____________________

### S04 · Dangerous assignment during revocation

**Priority** Critical · **Account** M → R1<br>
**Preconditions** D3 assigned to R1.<br>
**Steps** 1. M opens R1 review, revokes with reason. 2. R1 reopens Account and D3. Try access, outcome and a new claim. Release with reason توثيق. 3. Inspect history.<br>
**Expected** Revoked status, no new acceptance or precise data or completion. Release remains possible. History retained and D3 available again.<br>
**Actual result** ____________________

- [ ] Pass
- [ ] Fail
- [ ] Blocked

**Notes** ____________________

### S05 · Specialty restoration and edits

**Priority** Critical · **Account** M → R1 → M<br>
**Preconditions** R1 revoked.<br>
**Steps** 1. Restore R1 selecting dogs only. 2. R1 verifies only dogs approved. Change experience to four years and request review. 3. Verify pending and no discovery. 4. M approves dogs and snakes again.<br>
**Expected** No automatic return of snake permission. Re-review clears authority and verified badge pending approval. Only selected rights return.<br>
**Actual result** ____________________

- [ ] Pass
- [ ] Fail
- [ ] Blocked

**Notes** ____________________

### S06 · Admin hide and release

**Priority** Critical · **Account** R2 → M → R2 → M<br>
**Preconditions** D3 available.<br>
**Steps** 1. R2 accepts D3. 2. M hides D3 with reason, checks status and selects تحرير المهمة. 3. R2 checks released history and discovery. 4. M restores D3.<br>
**Expected** Hidden and in-progress are independent. Release keeps it hidden until restored. History and admin reasons remain. No success credited.<br>
**Actual result** ____________________

- [ ] Pass
- [ ] Fail
- [ ] Blocked

**Notes** ____________________

### S07 · Rescuer restriction

**Priority** Critical · **Account** R2 → M → R2 → M<br>
**Preconditions** Restored D3.<br>
**Steps** 1. R2 accepts again. 2. M restricts R2 for one day with reason. 3. R2 reopens D3, tries exact details, closing, release and reacceptance. 4. M lifts.<br>
**Expected** Restricted assignee loses sensitive reads and completion, can release with reason, cannot claim again until lifted.<br>
**Actual result** ____________________

- [ ] Pass
- [ ] Fail
- [ ] Blocked

**Notes** ____________________

### S08 · Clinic disablement and revocation

**Priority** Critical · **Account** M → V → A → M<br>
**Preconditions** E08 booking retained.<br>
**Steps** 1. M disables V’s clinic. 2. V changes clinic description and saves. 3. A checks directory and prior booking. 4. M revokes then restores verification while disabled. Recheck disabled status before enabling clinic separately.<br>
**Expected** No republication through edits or restoration alone. History survives. Enablement restores eligible listing. Staff decisions recorded.<br>
**Actual result** ____________________

- [ ] Pass
- [ ] Fail
- [ ] Blocked

**Notes** ____________________

### S09 · Prepare restricted-user controls

**Priority** High · **Account** B then A<br>
**Preconditions** No current restrictions. Use the same validation number for any new listings.<br>
**Steps** 1. B creates post PB, SOS SB and via التبني والرعاية → إعلاناتي → إضافة إعلان an available adoption listing قط تجريبي with age 8 months, gender, area, description and validation number. 2. A likes and comments on PB, posts PA, offers help on SB and submits a request for the listing. 3. A creates SOS SA.<br>
**Expected** Each prior action visible once. Keep these controls for the next three cases.<br>
**Actual result** ____________________

- [ ] Pass
- [ ] Fail
- [ ] Blocked

**Notes** ____________________

### S10 · Restriction durations

**Priority** Critical · **Account** M<br>
**Preconditions** A has existing actions.<br>
**Steps** 1. إدارة المستخدمين → A. Try blank reason. 2. Apply and lift 24 hours, seven days and 30 days in turn. 3. Set indefinite with reason اختبار مؤقت. Refresh restricted filter and history.<br>
**Expected** Empty reason fails. Expiry and lift recorded separately. A listed as restricted. B unaffected.<br>
**Actual result** ____________________

- [ ] Pass
- [ ] Fail
- [ ] Blocked

**Notes** ____________________

### S11 · Restricted actions

**Priority** Critical · **Account** A<br>
**Preconditions** S10 indefinite.<br>
**Steps** 1. Sign back in. Browse stores and public content. Try publishing or editing PA, adding a comment, new like on another post, reporting PB, creating SOS, dangerous, adoption and Lost & Found entries. 2. Try a new appointment at T+1 11:00.<br>
**Expected** Publishing denied with reason or restriction message. No partial content. Reads and booking remain available. Cancel the test booking after checking.<br>
**Actual result** ____________________

- [ ] Pass
- [ ] Fail
- [ ] Blocked

**Notes** ____________________

### S12 · Allowed cleanup and lift

**Priority** Critical · **Account** A → M → A<br>
**Preconditions** S09 existing actions.<br>
**Steps** 1. Unlike PB, delete own comment and PA, withdraw SB offer, cancel pending adoption request in طلباتي and close SA. 2. M lifts A’s restriction. 3. A creates P3 and a fresh SOS S3.<br>
**Expected** Own cleanup works. New publishing resumes after lift. Logs include staff identity, target, reason and time.<br>
**Actual result** ____________________

- [ ] Pass
- [ ] Fail
- [ ] Blocked

**Notes** ____________________

### S13 · SOS flag and hidden closure

**Priority** High · **Account** B → M → A → M<br>
**Preconditions** A’s S3 open.<br>
**Steps** 1. B offers, flags inaccurate location, reopens and attempts repeat. 2. M opens SOS report, hides it with reason. 3. A closes from بلاغاتي confirming B without stars. 4. M restores and dismisses flag.<br>
**Expected** One private flag, no automatic status or score change. Hidden case disappears from discovery. Restored case stays resolved. B gains a confirmation, average remains 4.<br>
**Actual result** ____________________

- [ ] Pass
- [ ] Fail
- [ ] Blocked

**Notes** ____________________

### S14 · Live household isolation [2]

**Priority** High · **Account** A + B<br>
**Preconditions** Both online. One phone can refocus after switching.<br>
**Steps** 1. A opens P3. B likes and comments, then removes both. 2. A edits P3 while B observes. 3. Sign out A and sign in B on the first device.<br>
**Expected** Focused listeners converge, refocus refreshes other lists. Counts agree. Previous account’s pet, tasks, contact settings and reports never leak.<br>
**Actual result** ____________________

- [ ] Pass
- [ ] Fail
- [ ] Blocked

**Notes** ____________________

### S15 · Stale staff decision [2]

**Priority** High · **Account** M twice<br>
**Preconditions** Two devices signed into the disposable admin.<br>
**Steps** 1. Open B on both. 2. Apply restriction on first. Attempt a different restriction on stale second view. 3. Refresh, check audit, then lift B.<br>
**Expected** Stale action rejected without overriding current decision. Only committed actions recorded. One phone can inspect log only.<br>
**Actual result** ____________________

- [ ] Pass
- [ ] Fail
- [ ] Blocked

**Notes** ____________________

### S16 · Administrative membership loss

**Priority** Critical · **Account** M<br>
**Preconditions** Keep D open with admin_uid. No other work in progress.<br>
**Steps** 1. Run the membership-off command below while M is signed in. Do not complete ordinary signup. 2. Restore immediately using the second command. 3. Sign out and back in if needed.<br>
**Expected** Admin screens disappear on removal. Restoration permits staff access. No user profile is created merely by changing membership.<br>
**Actual result** ____________________

- [ ] Pass
- [ ] Fail
- [ ] Blocked

**Notes** ____________________

**S16 only.** In D, first confirm `rifq_show "administrators/$admin_uid"` shows the intended disposable member. Run each line separately and observe between them.

```sh
curl -fsS -X PATCH -H 'Authorization: Bearer owner' -H 'Content-Type: application/json' --data '{"fields":{"active":{"booleanValue":false}}}' "$base/administrators/$admin_uid"
curl -fsS -X PATCH -H 'Authorization: Bearer owner' -H 'Content-Type: application/json' --data '{"fields":{"active":{"booleanValue":true}}}' "$base/administrators/$admin_uid"
```

## 4. Full regression testing

### R01 · Pet edit and date validation

**Priority** High · **Account** A<br>
**Preconditions** لوز saved.<br>
**Steps** 1. Edit weight and breed. Try empty name and future birth date. 2. Save a past DD-MM-YYYY birthday. Reopen. 3. Create temporary pet قمر, cat, age 1 year.<br>
**Expected** Future or blank required inputs fail. Correct birth date survives reload without day shift. Both pets separate.<br>
**Actual result** ____________________

- [ ] Pass
- [ ] Fail
- [ ] Blocked

**Notes** ____________________

### R02 · Vaccination lifecycle

**Priority** High · **Account** A<br>
**Preconditions** Open لوز → التطعيمات.<br>
**Steps** 1. Add Vax A dated T−7 with no next dose. 2. Edit next date to tomorrow then T+3. 3. Cancel deletion then confirm it.<br>
**Expected** History without reminder initially. One غداً entry then one rescheduled reminder. Deletion removes both. Clinic visit unaffected.<br>
**Actual result** ____________________

- [ ] Pass
- [ ] Fail
- [ ] Blocked

**Notes** ____________________

### R03 · Overdue vaccination

**Priority** High · **Account** A<br>
**Preconditions** Same pet.<br>
**Steps** 1. Add Vax B dated T−14 with next dose yesterday. Add Vax C dated T−5. 2. Restart. Open overdue reminder → إتمام. Record today’s dose, next T+7. 3. Edit old notes.<br>
**Expected** Newest first. متأخر survives restart. Old dose retained, exactly one future reminder. Editing old notes cannot reopen it.<br>
**Actual result** ____________________

- [ ] Pass
- [ ] Fail
- [ ] Blocked

**Notes** ____________________

### R04 · Medical follow-up

**Priority** High · **Account** A<br>
**Preconditions** لوز → الأمراض والسجل الصحي.<br>
**Steps** 1. Add حالة اختبار diagnosed yesterday, symptoms, treatment, قيد العلاج and follow-up today. 2. Check اليوم. Move to tomorrow then back. 3. Complete with تم الشفاء and optional T+5 review. Clear that date. 4. Create and delete a second condition with pending review.<br>
**Expected** History shows original and new review newest first. Only current due dates produce tasks. Cleared or deleted reviews disappear.<br>
**Actual result** ____________________

- [ ] Pass
- [ ] Fail
- [ ] Blocked

**Notes** ____________________

### R05 · Manual appointments

**Priority** High · **Account** A<br>
**Preconditions** لوز → المواعيد والمهام القادمة.<br>
**Steps** 1. Add يدوي أ tomorrow 15:30 with clinic and notes. Add يدوي ب tomorrow 09:00 and يدوي ج on T+2 without time. 2. Edit أ to 14:30. Delete ج. Complete ب. 3. Inspect pets/PET/appointments using D.<br>
**Expected** Nearest day and earlier time first among timed entries. Completed B remains stored and leaves tasks. Clinic visit is separate. No manual entry created by booking.<br>
**Actual result** ____________________

- [ ] Pass
- [ ] Fail
- [ ] Blocked

**Notes** ____________________

### R06 · Health negative inputs

**Priority** High · **Account** A<br>
**Preconditions** Any pet.<br>
**Steps** 1. Try missing title and date, future diagnosis or vaccination, same-day next dose, follow-up before diagnosis, missing status, 25:79 and elapsed manual time. 2. Cancel then save one valid record twice quickly.<br>
**Expected** Each invalid save is rejected or unavailable. Cancelling writes nothing. Rapid valid save creates one item.<br>
**Actual result** ____________________

- [ ] Pass
- [ ] Fail
- [ ] Blocked

**Notes** ____________________

### R07 · Private health isolation

**Priority** Critical · **Account** A then B<br>
**Preconditions** R03–R05. Get pet ID from rifq_show pets.<br>
**Steps** 1. Switch from لوز to قمر and back. 2. For vaccinations, medicalRecords and appointments, find a document with rifq_show pets/PET/COLLECTION. Run rifq_as_b pets/PET/COLLECTION/ID. 3. Check B’s Account.<br>
**Expected** Only A sees its own pet and records. Each B read is 403. B has no imported reminders.<br>
**Actual result** ____________________

- [ ] Pass
- [ ] Fail
- [ ] Blocked

**Notes** ____________________

### R08 · Accepted cancellation by both roles

**Priority** Critical · **Account** A → V → A<br>
**Preconditions** E08 accepted visit in future. Clinic enabled.<br>
**Steps** 1. A cancels accepted T+1 visit and books قمر at 10:30. 2. V accepts then cancels this second visit. 3. A checks history, slots, tasks and manual reminders.<br>
**Expected** Actor and status correct in both histories. Both clinic tasks removed, slots free. Personal reminders survive.<br>
**Actual result** ____________________

- [ ] Pass
- [ ] Fail
- [ ] Blocked

**Notes** ____________________

### R09 · Pet deletion and snapshot

**Priority** High · **Account** A → V → A<br>
**Preconditions** Temporary قمر and a free slot.<br>
**Steps** 1. Add a vaccine, diagnosis and manual appointment to قمر. Book it T+1 11:00. V accepts. 2. Record PET ID. Edit pet → delete, cancel once, then confirm. 3. Check D parent and three child collections. Reopen حجوزاتي.<br>
**Expected** Parent missing, all children empty, لوز untouched. Booking retains pet snapshot despite deletion. Retry cleanup if interrupted. Leave this booking for R10.<br>
**Actual result** ____________________

- [ ] Pass
- [ ] Fail
- [ ] Blocked

**Notes** ____________________

### R10 · Clinic hours and live edits

**Priority** High · **Account** V → A → V<br>
**Preconditions** R09 active booking.<br>
**Steps** 1. V tests blank/invalid phone, one-sided hours, equal and overnight times. Toggle days and services, add custom service, set 10:10–12:00. 2. A checks first T+1 slot and locked 11:00. 3. V removes that day then all services. Check directory as A. V restores E03 data.<br>
**Expected** Invalid configurations fail or remain unpublished. First possible slot 10:30. Reserved slot excluded. Removed days stop new slots. Incomplete clinic disappears while history remains. Restore republishes.<br>
**Actual result** ____________________

- [ ] Pass
- [ ] Fail
- [ ] Blocked

**Notes** ____________________

### R11 · Full calendar and timezone

**Priority** High · **Account** A and V<br>
**Preconditions** T+1 11:00 still locked.<br>
**Steps** 1. A reserves all other T+1 starts without pets. Check full day, closed days and last available dates. 2. Note Amman date/time. If permitted change phone timezone only, reopen. Restore automatic timezone. 3. Cancel extra requests.<br>
**Expected** No overlapping or past starts. Slots end within hours, within rolling 30 × 24 hours. Same Jordanian wall time after change. Closed clinic can still offer future dates.<br>
**Actual result** ____________________

- [ ] Pass
- [ ] Fail
- [ ] Blocked

**Notes** ____________________

### R12 · Timed visit and expiry

**Priority** Critical · **Account** V → A → V<br>
**Preconditions** Start this early if possible. Need two future half-hour starts today.<br>
**Steps** 1. V temporarily includes today and hours covering the next two starts. A books both with لوز. 2. V accepts first only. Check Home, try completing early. 3. Wait past both starts during other tests. Refresh. Complete first. Restore schedule.<br>
**Expected** Today and pending counts match. No early completion. Expired pending leaves pending count and cannot be accepted. Overdue accepted can complete once, task disappears, completed count rises. Do not alter clocks. Block if no time window.<br>
**Actual result** ____________________

- [ ] Pass
- [ ] Fail
- [ ] Blocked

**Notes** ____________________

### R13 · Lost and found creation

**Priority** High · **Account** A<br>
**Preconditions** Home → المفقود و المعثور عليها.<br>
**Steps** 1. Choose lost, create لوز with cat type, area, description, yesterday DD-MM-YYYY and contact. Try empty name, future date and bad number first. 2. Create found bird without a name. 3. Open بلاغاتي inside this service, edit lost description.<br>
**Expected** Invalid fields rejected. Own two entries appear in personal list, excluded from own discovery. Found name optional. Edits persist.<br>
**Actual result** ____________________

- [ ] Pass
- [ ] Fail
- [ ] Blocked

**Notes** ____________________

### R14 · Lost and found search and closure

**Priority** High · **Account** B → A → B<br>
**Preconditions** R13.<br>
**Steps** 1. B switches lost/found, filters cats and birds, searches by area, name, edited text and nonsense. Open both details. 2. A cancels then confirms closing the lost entry. 3. B refreshes.<br>
**Expected** Only matching active results. B has no edit or close action. Closed listing retained for A and absent for B. Found item unaffected.<br>
**Actual result** ____________________

- [ ] Pass
- [ ] Fail
- [ ] Blocked

**Notes** ____________________

### R15 · Adoption listing

**Priority** High · **Account** A<br>
**Preconditions** التبني والرعاية → إعلاناتي → إضافة إعلان.<br>
**Steps** 1. Choose لوز from pets, inspect copied details. Try invalid age, missing gender and bad number. 2. Select cat, gender, 24 months, area, description and validation number. Save, edit description in إعلاناتي. 3. Change pet breed separately.<br>
**Expected** Available listing editable by owner only. Snapshot independent from private pet. Owner cannot request own animal.<br>
**Actual result** ____________________

- [ ] Pass
- [ ] Fail
- [ ] Blocked

**Notes** ____________________

### R16 · Adoption request and cancellation

**Priority** High · **Account** B → A → B<br>
**Preconditions** R15 listing.<br>
**Steps** 1. B filters by cats and 1–3 years. Open لوز → طلب التبني. Fill name, number and message. Attempt duplicate. 2. B cancels in طلباتي, resubmits. 3. A rejects from received requests. B applies again.<br>
**Expected** One active request per pair. Rejection and cancellation permit replacement. Applicant sees status. No reservation yet.<br>
**Actual result** ____________________

- [ ] Pass
- [ ] Fail
- [ ] Blocked

**Notes** ____________________

### R17 · Adoption reservation and finalization

**Priority** Critical · **Account** A → B → A<br>
**Preconditions** Pending request.<br>
**Steps** 1. A accepts B via إعلاناتي and checks listing. 2. Cancel arrangement, check B’s status. B submits again. 3. A accepts then confirms adoption. B refreshes.<br>
**Expected** One winner. Reserved listing leaves available feed. Cancellation clears link. Final adoption remains in history with accepted applicant. No further editing or requests.<br>
**Actual result** ____________________

- [ ] Pass
- [ ] Fail
- [ ] Blocked

**Notes** ____________________

### R18 · Adoption hiding and competing applicants

**Priority** High · **Account** B → A → B<br>
**Preconditions** Use B’s available S09 listing. Optional third personal C for competition.<br>
**Steps** 1. A reapplies. B hides listing. 2. Repeat on another listing with direct adoption confirmation. 3. For competition, A and C apply to a fresh listing. B accepts one.<br>
**Expected** Hiding and direct adoption reject pending applications. One accepted applicant, other rejected. History retained. Record third-user portion Blocked if C unavailable.<br>
**Actual result** ____________________

- [ ] Pass
- [ ] Fail
- [ ] Blocked

**Notes** ____________________

### R19 · Store creation and validation

**Priority** High · **Account** M<br>
**Preconditions** إدارة متاجر الحيوانات from dashboard.<br>
**Steps** 1. Filter inactive, search افتراضي. Add متجر الفحص. Try empty name, missing map, no category, invalid phone and non-HTTPS link. 2. Pick public map pin, check address, set area حي تجريبي, select cats and care. Leave optional fields blank. Save twice.<br>
**Expected** Only one valid draft created, no location fabrication. Missing or malformed fields rejected. Omitted image allowed. Creation logged.<br>
**Actual result** ____________________

- [ ] Pass
- [ ] Fail
- [ ] Blocked

**Notes** ____________________

### R20 · Store publication and browsing

**Priority** High · **Account** M → A<br>
**Preconditions** R19 draft.<br>
**Steps** 1. M adds description, sample hours text تجريبي, optional controlled contacts, https://example.org/ and an approved Instagram profile if available. Select منشور and save. 2. A searches by name, area and العناية. Filter cats, fish and all. Open details.<br>
**Expected** Draft now visible. Categories intersect search. Missing photo falls back to store icon. Only valid provided contact actions appear. No open-now calculation, checkout or ratings.<br>
**Actual result** ____________________

- [ ] Pass
- [ ] Fail
- [ ] Blocked

**Notes** ____________________

### R21 · Store deactivation and audit

**Priority** Critical · **Account** M → A → M<br>
**Preconditions** R20 visible.<br>
**Steps** 1. Edit store → غير منشور → save, dismiss confirmation then verify visibility. Repeat and confirm. 2. A reloads. Inspect inactive record with rifq_as_b petStores/ID. 3. M republishes and checks سجل القرارات.<br>
**Expected** Dismissal preserves listing. Confirmed removal hides it and yields 403 for B. Admin history and creator link persist through republishing.<br>
**Actual result** ____________________

- [ ] Pass
- [ ] Fail
- [ ] Blocked

**Notes** ____________________

### R22 · Admin search and pagination

**Priority** Medium · **Account** M<br>
**Preconditions** Six baseline accounts. Optional volume run needs 11 profiles and 11 requests total.<br>
**Steps** 1. Try personal, professional, verified, restricted and nonsense searches, then name prefixes. 2. إدارة العيادات → search doctor and clinic separately. Test available, unavailable and disabled when applicable. 3. For volume add eleven pending rescuer signups with unique extra1–extra11@example.com and Q07 data. Use next then previous on users, pending requests and history.<br>
**Expected** Correct matches and clear empty state. Cursor pages have no duplicated or missing rows on unchanged data. Sparse filtered pages may have next. Mark volume portion Blocked if skipped.<br>
**Actual result** ____________________

- [ ] Pass
- [ ] Fail
- [ ] Blocked

**Notes** ____________________

### R23 · Community sharing privacy

**Priority** Critical · **Account** A → B → A → B<br>
**Preconditions** P3 visible. Use controlled number only.<br>
**Steps** 1. A opens حسابي → التواصل في المجتمع. Try malformed input. Save with sharing off. 2. B checks P3. A enables sharing and B reopens. 3. A disables, clears optional number. B checks again. Run rifq_as_b communityContacts/A_UID after disabling.<br>
**Expected** Off hides contact and denies private read. Enabled valid number allows contact on others’ posts. Stale action cannot retrieve disabled contact. Public post lacks email, clinical data and private number.<br>
**Actual result** ____________________

- [ ] Pass
- [ ] Fail
- [ ] Blocked

**Notes** ____________________

### R24 · Community paging [2]

**Priority** Medium · **Account** A + B<br>
**Preconditions** Second session for live boundary check.<br>
**Steps** 1. Create numbered text posts until more than 12 exist. 2. B scrolls and loads more. A adds a post then deletes one around the boundary. 3. B refreshes and compares IDs or unique text.<br>
**Expected** Newest order, no lasting duplicates or missing surviving posts. On one phone check sequential pagination separately.<br>
**Actual result** ____________________

- [ ] Pass
- [ ] Fail
- [ ] Blocked

**Notes** ____________________

### R25 · SOS deletion and flags

**Priority** High · **Account** A → B → A<br>
**Preconditions** Create five distinct active A cases with unique descriptions.<br>
**Steps** 1. B offers help and flags each once using false, incorrect location, misleading, abuse and other reasons respectively. 2. A retains one active, moves one to in progress and resolves one. Delete one from each status via بلاغاتي. 3. Inspect rifq_show sos/ID and sos/ID/offers.<br>
**Expected** No automatic score change. Soft-deleted entries leave discovery and owner list, with stored report and offers retained. Other helpers cannot read or withdraw after deletion.<br>
**Actual result** ____________________

- [ ] Pass
- [ ] Fail
- [ ] Blocked

**Notes** ____________________

### R26 · SOS safe closure limit

**Priority** Medium · **Account** A, B, V, R1, R2<br>
**Preconditions** One new A case, V verified.<br>
**Steps** 1. B, R1 and R2 each offer ordinary help. V offers veterinary help. 2. A selects all and adds comments for all three ordinary helpers. 3. Remove two comments and retry once.<br>
**Expected** Over-budget confirmation disabled, no partial results. Reduced selection fits. Veterinary confirmation stays unrated.<br>
**Actual result** ____________________

- [ ] Pass
- [ ] Fail
- [ ] Blocked

**Notes** ____________________

### R27 · Danger unsuccessful outcomes

**Priority** High · **Account** A → R1 → A<br>
**Preconditions** Both eligible, no restrictions.<br>
**Steps** 1. Create separate dog reports using unique text labels. 2. R1 accepts each and closes respectively with missing animal, danger gone, unable, false report and other. Include optional notes on one. 3. A checks reports and R1 checks history.<br>
**Expected** All closed once. Five completions but no new successful count, referral, SOS assist or rating. Notes and attribution correct.<br>
**Actual result** ____________________

- [ ] Pass
- [ ] Fail
- [ ] Blocked

**Notes** ____________________

### R28 · Password recovery

**Priority** High · **Account** B<br>
**Preconditions** Finish all rifq_as_b checks first. At login.<br>
**Steps** 1. Try نسيت كلمة المرور؟ with blank and malformed emails then B’s email. 2. In A terminal use the printed emulator reset URL on the Mac only if it points to localhost or 127.0.0.1. Set a fresh disposable password. 3. Try old then new password.<br>
**Expected** Validation and generic recovery response. Local action link works, old password rejected, new one opens B’s original profile. No real email required.<br>
**Actual result** ____________________

- [ ] Pass
- [ ] Fail
- [ ] Blocked

**Notes** ____________________


## 5. UI and physical-device testing

### U01 · Arabic layout and navigation

**Priority** High · **Account** A, V, R1, M<br>
**Preconditions** Use actual phone, normal then larger text.<br>
**Steps** 1. Cycle each role’s tabs, scroll to last card, open details and go back. 2. Inspect Arabic and English addresses, times, license digits, header arrow, alert alignment and bottom safe area. 3. Background and resume.<br>
**Expected** Arabic titles and greeting at reader’s right, actions reachable, numbers legible, no tab overlap, clipping, blank routes or previous account data. V clinic and compact counts visible. Restore text size.<br>
**Actual result** ____________________

- [ ] Pass
- [ ] Fail
- [ ] Blocked

**Notes** ____________________

### U02 · Keyboard and gestures

**Priority** Medium · **Account** A<br>
**Preconditions** Smallest available screen.<br>
**Steps** 1. In a long health entry type Arabic mixed with Latin, scroll with keyboard, change calendar month and year. 2. Open Community composer, comments, report and deletion dialog. Dismiss by cancel and try outside tap or iOS back gesture. 3. Drag a map and return.<br>
**Expected** Fields, confirm and cancel remain reachable. No accidental saves, navigation traps or stale keyboard over controls. Unsupported dismiss gestures do not submit.<br>
**Actual result** ____________________

- [ ] Pass
- [ ] Fail
- [ ] Blocked

**Notes** ____________________

### U03 · Location denied and accepted

**Priority** High · **Account** A then V<br>
**Preconditions** iPhone Settings → Privacy & Security → Location Services → Expo Go.<br>
**Steps** 1. Set Never, fully reload. Browse clinics and stores, search and manually pick an SOS pin. V checks nearby section. 2. Set While Using, enable Precise Location if comfortable. Reload Home, stores and clinic directory. 3. Compare two store distances. R1 can repeat on two eligible open reports.<br>
**Expected** Denied access allows browsing and manual pin selection. V can fall back to clinic. No invented distance. With permission nearest first, dangerous distances approximate. Restore original settings.<br>
**Actual result** ____________________

- [ ] Pass
- [ ] Fail
- [ ] Blocked

**Notes** ____________________

### U04 · Camera and gallery denial

**Priority** High · **Account** A<br>
**Preconditions** No upload needed.<br>
**Steps** 1. Choose a photo on a pet form, cancel. 2. Deny Expo Go camera access when prompted or in Settings. Retry and restore permission. 3. Select a harmless image then remove before saving.<br>
**Expected** Cancellation leaves form intact, denial gives feedback and preview removal works. No transfer before valid submission.<br>
**Actual result** ____________________

- [ ] Pass
- [ ] Fail
- [ ] Blocked

**Notes** ____________________

### U05 · Cloudinary upload and replacement

**Priority** High · **Account** A then M<br>
**Preconditions** Explicit permission to use configured live preset, disposable images only. Otherwise Blocked.<br>
**Steps** 1. Add a photo to لوز, save, restart and reopen. 2. Replace, save then remove, checking D pet data after each save. 3. Repeat add and replace in M’s test store and check as A.<br>
**Expected** Preview, actual image and fallback correct. Stored HTTPS URL and public ID change and clear. No binary photo in Firestore. Do not expect deletion from Cloudinary.<br>
**Actual result** ____________________

- [ ] Pass
- [ ] Fail
- [ ] Blocked

**Notes** ____________________

### U06 · Community image limits

**Priority** High · **Account** A → B<br>
**Preconditions** U05 authorization. Test only if the currently configured Cloudinary account and preset are approved for disposable uploads.<br>
**Steps** 1. Try empty post. Post an image alone. Create mixed post with five numbered portrait/landscape images. Attempt sixth, remove and reselect one. 2. B swipes and checks dots and order. 3. A edits text retaining photos, replaces one and removes another. B reopens.<br>
**Expected** Empty rejected, maximum five, correct order, unchanged references retained. Only author controls. If testing upload interruption, disable internet before submit and reconnect before retry. No duplicate post.<br>
**Actual result** ____________________

- [ ] Pass
- [ ] Fail
- [ ] Blocked

**Notes** ____________________

### U07 · Contact and map handoffs

**Priority** High · **Account** A, B, assigned rescuer<br>
**Preconditions** Replace validation-only numbers with controlled contacts in fresh fixtures. Never call emergency services.<br>
**Steps** 1. Use clinic and store directions, then SOS or assigned danger directions. Compare pin. 2. Open enabled WhatsApp from a listing, clinic, store and Community. Inspect target without sending. 3. Check approved website, Instagram and store phone. Cancel before calling. Try missing optional fields.<br>
**Expected** Correct coordinates and intended targets. Optional controls hidden when absent. Installed-app or browser fallback or clear error. Return preserves navigation. 911 text verified visually only.<br>
**Actual result** ____________________

- [ ] Pass
- [ ] Fail
- [ ] Blocked

**Notes** ____________________

### U08 · Loading and listener recovery

**Priority** Critical · **Account** A<br>
**Preconditions** Expo loaded, A and C terminals stay running.<br>
**Steps** 1. Stop relay B only with Ctrl+C. Reopen a data screen. Wait at least 15 seconds. 2. Try refresh. Restart B with the same phone address. 3. Retry or refocus and compare records.<br>
**Expected** Loading transitions to an error or known retained data. No invented success or elevated permissions. Recovery fetches current data without duplicate records.<br>
**Actual result** ____________________

- [ ] Pass
- [ ] Fail
- [ ] Blocked

**Notes** ____________________

### U09 · Membership failure recovery

**Priority** Critical · **Account** M<br>
**Preconditions** Local session saved and Expo reachable.<br>
**Steps** 1. Stop only B. Reload app through C, wait for profile or membership error. 2. Restore B, verify Safari, tap إعادة المحاولة or sign out and sign back in as M. 3. Switch to A.<br>
**Expected** No bypass while offline. Server-confirmed role returns after recovery. A never sees admin screens. Record which error appeared and delay.<br>
**Actual result** ____________________

- [ ] Pass
- [ ] Fail
- [ ] Blocked

**Notes** ____________________

### U10 · Interrupted booking and upload

**Priority** High · **Account** A<br>
**Preconditions** Prepared free future slot, no other pending writes.<br>
**Steps** 1. Stop B just before booking submit. Observe status. 2. Restore B and check حجوزاتي before retrying once if absent. 3. With upload authorization only, interrupt internet during a separate photo submission and repeat the same reconciliation.<br>
**Expected** No false confirmation. A pending operation may finish after reconnect. One booking and at most one saved post. A failed save can leave a remote image. Never retry blindly.<br>
**Actual result** ____________________

- [ ] Pass
- [ ] Fail
- [ ] Blocked

**Notes** ____________________

### U11 · Registration recovery

**Priority** High · **Account** Optional disposable extra identity<br>
**Preconditions** After baseline cases, with local Auth running.<br>
**Steps** 1. Use the D command below to create an Auth-only identity. 2. Sign in on the phone. Choose personal and complete the profile. Restart and check D users. 3. If a signup is interrupted during another run, restart, retry or sign back in with that same email.<br>
**Expected** Auth-only session requests missing profile data without a second Auth signup. Exactly one matching UID after recovery. Saved drafts remain per UID. Mark the interruption subcheck Blocked if not reproducible.<br>
**Actual result** ____________________

- [ ] Pass
- [ ] Fail
- [ ] Blocked

**Notes** ____________________

### U12 · Final relaunch and sign-out

**Priority** Critical · **Account** A then V then M<br>
**Preconditions** All pending writes reconciled.<br>
**Steps** 1. Fully close Expo Go, rescan current QR. 2. Check last signed-in state, sign out and switch among roles. Inspect V verification and retained appointments, A pets and M history. 3. Sign out before stopping services.<br>
**Expected** Role, history and private views consistent after restart. Back cannot reopen authenticated screens after sign-out.<br>
**Actual result** ____________________

- [ ] Pass
- [ ] Fail
- [ ] Blocked

**Notes** ____________________

**U11 only.** In D run once for an extra recovery identity. Sign in with recovery@example.com and the five-signup password.

```sh
curl -fsS -H 'Content-Type: application/json' --data '{"email":"recovery@example.com","password":"Rifq-Test-624!","returnSecureToken":true}' 'http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:signUp?key=demo-rifq-only' | node -pe 'JSON.parse(require("fs").readFileSync(0,"utf8")).localId'
```

## Evidence, limitations and safe shutdown

- Use separate automation results when a phone cannot perform a direct database attack. Earlier local checks recorded 106 unit tests, 58 Firestore emulator scenarios, mocked screen rendering and Android/iOS exports. This session checked local Auth and a server-confirmed Firestore membership listener via the Mac LAN address for admin and non-admin identities. No physical iPhone result is implied. Actual firewall, Expo Go SDK compatibility, device network access, media permissions, hardware keyboard behavior, screen fit, live subscription changes and external handoffs require manual checks.
- Client controls alone cannot prove enforcement. Direct forged writes, duplicate locks, role spoofing, changed ownership, missing paired records, audit tampering, unauthorized reads, restriction expiry and simultaneous commits need isolated rules tests. Keep these separate from manual evidence. For broader automated coverage after the manual session, stop A–C first. In the project directory with tab A’s Java environment, run `node --test tests/*.test.mjs` then `npx --yes firebase-tools@16.0.1 emulators:exec --only firestore --project demo-rifq 'node --test tests/*.emulator.mjs'`. Never point test runners at a shared session or hosted data. Some workflows have utility-level coverage only. In particular manually check adoption paired decisions, Lost & Found closure, legacy drafts, real upload failures and device navigation.
- The 15-second membership timeout can also result from a rejected listener. Do not change rules to clear it. Keep iPhone and Mac addresses stable. A separate phone is needed for true races. The app has no official emergency dispatch, automatic dangerous-case reassignment or independent verification of rescuer outcomes. Signed-in users may see numeric SOS receipts. Private comments must stay private. Weekly/monthly restrictions and expiry need elapsed time or a separate controlled emulator test.
- Current lint baseline has five unused-code warnings in AccountScreen and MyPetsScreen. A prior Expo Doctor run reported differences for Expo, React Native, react-native-screens, expo-blur and expo-status-bar. Do not apply automatic package fixes during this run.
- The combined local rules and index changes remain unpublished. The local index file contains 12 composite definitions and two overrides. Emulator success does not establish hosted index availability. No production state was inspected. Earlier instructions to publish via Console, use a real project, grant claims or run a default Expo session do not apply here.
- Preserve redacted evidence before shutdown. Sign out on every phone, close Expo Go, then Ctrl+C in C, B and finally A. Close D to discard shell variables. Stop the relay whenever leaving trusted Wi-Fi. The next fresh emulator run requires new fixtures. Uploaded media and screenshots are independent of emulator data.

## Reusable bug report

Copy this block into your private test notes. Never attach credentials, private contact details, IDs linked to real people, exact private locations or raw authentication responses.

```text
Bug ID ______     Related test ID ______     Date/time and timezone ______
Feature ______    Account type / alias ______    Device, iOS, Expo Go ______
Build / working-tree date ______    Session count and network ______
Preconditions and fictional record reference ______
Steps to reproduce
1.
2.
3.
Expected behavior ______
Actual behavior ______
Screenshot or console log (redacted) ______
Severity [ ] Critical  [ ] High  [ ] Medium  [ ] Low
Fix status [ ] Open  [ ] Investigating  [ ] Fixed  [ ] Deferred
Retest date/build ______     Retest result [ ] Pass  [ ] Fail  [ ] Blocked
Notes ______
```

Stop immediately for possible production access, private-data disclosure or destructive record corruption. Mark affected cases Blocked pending investigation. Keep the original failure when recording a retest.

**Run totals • 84 cases** Pass ____  Fail ____  Blocked ____  Unrun ____  Critical issues ____  Decision ____
