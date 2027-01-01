# RIFQ | Veterinarian and rescuer product audit

## 1. Executive summary

1 January 2027 · Integrated mobile application · Read-only review

A new veterinarian supplies a clinic name and map point at signup. A second, private submission supplies the licenses and full clinic record. Approval can publish a version-2 listing. Either party can independently keep it out of the directory. Existing appointments survive. **The choice of edit screen changes the consequences of editing the same field.** Submitting the full form can also suspend professional actions unrelated to booking.

A rescuer applies after signup. Approval grants dangerous-animal access only for an explicitly approved subset. Ordinary SOS remains a separate voluntary activity. Assignment creates a durable case. An SOS offer has no equivalent task list. An owner selection, a rating and a two-party confirmation represent different events.

Scope covers 12 veterinarian and 10 rescuer screen destinations including four shared entry screens per role. Sections 3–11 give text wireframes in reading order. Section 12 counts 30 paths. Section 21 distinguishes reproducible code behavior from judgment and policy questions. No severity implies a production incident. Legacy exclusion is intentional.

## 2. Repository and deployment state

- `/Users/altibbi/Desktop/gradproject` · `integration/rifq-08adb69` · HEAD `9e651296f1a63243bf72d8d7ed3c127db81a5152`. The inspection includes the working copy. Pre-existing modified files under docs were clinic-visibility.md and firestore.rules, plus scripts/pilot/data.mjs, admin/screens/AdminDetails.js, admin/services/moderation.js, appointments/services/directory.js, veterinarian/screens/ClinicManagementScreen.js, veterinarian/utils/clinic.js and tests/{admin.emulator,appointments.test,veterinarian.emulator,veterinarian.test}.mjs. Feature paths are relative to `src/features`. Existing untracked docs/sos-concurrency.md remains separate.
- Read-only comparison of `rifq-app-2026` release `cloud.firestore`, ruleset `61c8893f-4a1b-4031-9b81-40e7a02eaa04`, updated 2027-01-01T14:52:49.441265Z. Single deployed source matched `docs/firestore.rules` byte for byte, SHA-256 `cbb34fc621deef6864de88f4df5855ae18b53ea585f1766c9a5a4ad843adefe4`. This establishes rule identity only. No production accounts, records, installed builds or indexes were inspected.
- Expo 58, existing React Navigation stacks and tabs. Evidence codes **S** source trace, **T** local automated test, **E** Firestore emulator, **L** live rules comparison, **D** device test outstanding. Unless tagged otherwise screen descriptions and tap paths are S. Quoted controls include accessibility names for icon-only buttons. Dynamic values are described by meaning.

## 3. Veterinarian screen-by-screen inventory

**Reading convention for both inventories.** Arrows give vertical order or the destination of a press. Shared signed-in surfaces use ivory/sage, rounded cards, dark text, green primary actions, muted explanatory copy and red warnings. Copy defaults to right-aligned RTL RifqRegular around 16 with bold headings, centered action labels and smaller captions. Physical rows and Arabic writing direction are set separately. AdminLayout uses RTL start on native and right on web, with Latin overrides for identifiers. A centered identity or numeric field can differ from surrounding copy. SageScroll pages scroll vertically. VetPage provides a back icon and title above the body. Sheet/modal controls belong to their overlay. No global floating AI or personal paw menu on these stacks.

### Shared entry and initialization | A1–A4

1. **login** · auth/screens/LoginScreen.js. AuthPage → «تسجيل الدخول» → «البريد الإلكتروني» → «نسيت كلمة المرور؟» beside «كلمة المرور» with visibility eye → error → «تسجيل الدخول» → «ليس لديك حساب؟» / «إنشاء حساب». Reset uses the same email, «جاري الإرسال...» then alert «إعادة تعيين كلمة المرور» / «إذا كان البريد الإلكتروني مرتبطاً بحساب، سيصلك رابط لإعادة تعيين كلمة المرور.» Empty submit gives «يرجى إدخال البريد الإلكتروني وكلمة المرور.» Other branches include «البريد الإلكتروني أو كلمة المرور غير صحيحة.» and «تم تعطيل هذا الحساب.» Busy controls prevent repeat presses. Auth success hands navigation to the profile gate.
2. **accountType** · auth/screens/AccountTypeScreen.js. «رجوع» → «إنشاء حساب» → «اختر نوع الحساب» → cards «حساب شخصي» / «لأصحاب الحيوانات ومحبيها والمتطوعين.» and «حساب مهني» / «للمهنيين العاملين في مجال الحيوانات.» Professional continues to A3. Personal bypasses it. Recovery can exit the session.
3. **professionalType** · auth/screens/ProfessionalTypeScreen.js + auth/utils/registration.js. «رجوع» → «اختر نوع حسابك المهني» → «طبيب بيطري» / «يشترط وجود عيادة بيطرية» or «منقذ حيوانات» / «للعاملين في إنقاذ الحيوانات». Selection carries role to A4. No rescue category choices here.
4. **signup** · auth/screens/SignupScreen.js:49–225. Compact scrollable AuthPage → back or sign-out → «إنشاء حساب جديد» / «انضم إلى مجتمع رفق» → selection summary → «الاسم» / «اكتب اسمك» → «البريد الإلكتروني» / `example@rifq.sa` → «كلمة المرور» and «تأكيد كلمة المرور» / «••••••••» with separate eyes → vet-only fields in section 4 → inline error → spinner or «إنشاء حساب» → «لديك حساب؟» / «تسجيل الدخول». Existing authenticated completion omits password pair, locks email and uses «استكمال التسجيل». Saved draft shows «استكمال التسجيل المحفوظ», locks identity and clinic choices and offers «إعادة المحاولة». The app distinguishes successful Auth creation from failed profile persistence.

AppNavigator and AuthContext resume the session, wait for the user record, handle missing registration and route by account type and specialty. An application-level restriction is distinct from Firebase Auth disablement. Login does not require approved credentials. Signed-in initialization, error and recovery branches are states of the shell.

### V1–V8

- **V1 VetHome** · veterinarian/screens/VeterinarianHomeScreen.js:22–67. Fixed photo/initials button «حسابي» and «رفق» with paw → scrollable Completion card when request ready → «المواعيد» / «كل المواعيد» → MetricStrip «مواعيد اليوم», «طلبات الحجز», «المكتملة» → feedback → compact cards for accepted today and up to two future requests → «الطوارئ القريبة». First metric tinted. The three values are Views with one-line scaling and narrow-width adaptation. Only the section link opens V6. Cards open V7. section 6 explains inline actions.
- **V2 Community** and **V3 Account** use the shared wireframes below. Vet account inserts clinic management.
- **V4 Verification** · veterinarian/screens/VerificationScreen.js:68–125. Fixed back «رجوع» + «توثيق الحساب» → keyboard-aware scrolling shield/status → «البيانات المطلوبة ·» with missing labels → decision reason → feedback → license and clinic form in section 4. Mismatch gives «بيانات الطلب غير متاحة. أعد فتح الصفحة أو تواصل مع الإدارة.» Revoked has no editable form.
- **V5 ClinicManagement** · veterinarian/screens/ClinicManagementScreen.js:21–66. «إدارة العيادة» → source feedback or preview card → map → schedule and contacts. Inline edit replaces the body under «تعديل العيادة». section 5 details both states.
- **V6 Appointments** · appointments/screens/AppointmentsScreen.js. «إدارة المواعيد» → two horizontal control rows → feedback and vertical cards. **V7 AppointmentDetails** · appointments/screens/AppointmentDetailsScreen.js. «تفاصيل الموعد» → appointment summary → owner and notes → WhatsApp → transitions. See section 6.
- **V8 Emergencies** · veterinarian/components/NearbyEmergencies.js, Emergencies screen. «طوارئ الحيوانات» → origin → all eligible reports → detail modal. See section 7.

### V3 / R3 · account/screens/AccountScreen.js and account/components/AccountView.js:36–100

«حسابي» → centered 82-unit photo/initials → name with pencil «تعديل الاسم» → selectable email → role and status pill → clinic name when present → pending/missing data and admin reason. Verified green shield depends on clinic eligibility once loaded for vets. Pending uses gold, rejection/revocation red, unverified muted. Application loading or failure can leave raw status. Pending shows «طلب التوثيق قيد المراجعة» or «تفاصيل الطلب غير متاحة. يرجى تقديم طلب جديد.»

Pencil inserts «الاسم» / «اكتب اسمك» (80) → «يظهر اسمك لصاحب البلاغ عند تقديم المساعدة.» → «حفظ الاسم» / «إلغاء». Saving locks both, displays «جارٍ الحفظ…», then collapses or keeps the inline error. Name updates flow through profile persistence and Auth display name. No email, photo or license editor here.

Then RescueInbox (section 7), vet-only «إدارة الحساب» → «إدارة العيادة», then «التوثيق» with one shield row. Depending on orphan, incomplete verified vet, unverified, pending, rejected or remaining status it reads «إرسال طلب جديد», «استكمال معلومات العيادة», «توثيق الحساب», «تعديل طلب التوثيق», «إعادة تقديم الطلب» or «عرض الملف المهني». Each opens V4 or R4.

«الإعدادات» → «السماح بالتواصل عبر المنشورات» Switch saves immediately, disabled until loaded or during save → «إعدادات رقم واتساب» opens the same community modal as V2. Failure «تعذّر تحميل إعدادات التواصل. افتح إعدادات الرقم للمحاولة مجددًا.» Then ContactUs → logout confirmation → «رفق · منصة رعاية وإنقاذ الحيوانات» / «الإصدار ٢.٤.٠ · صنع بكل حب للحيوانات». No separate settings, profile editor or notifications route.

**Support sheet** · src/shared/components/ContactUs.js. «إدارة رفق والدعم الفني» → loading/error or configured «واتساب ·» number and «البريد الإلكتروني ·» address opening wa.me and mailto. Missing channels disappear. Empty «قنوات التواصل غير متاحة حالياً». Admin-only «إدارة قنوات التواصل» writes validated optional channels, clearing removes a channel. This is independent of community consent.

### V2 / R2 · community/screens/CommunityPostsScreen.js → CommunityPostsView.js:39–245

FlatList header «المنشورات» (title hidden under mine) with «التواصل» → «الكل» / «منشوراتي» → dismissible feedback → scroll feed with «عرض المزيد» / «جارٍ التحميل…» and floating plus «إنشاء منشور». «جارٍ تحميل المنشورات», «لم تنشر أي منشور بعد» or «لا توجد منشورات بعد». Load failure offers «إعادة المحاولة». CommunityPlaceholderScreen is outside this path.

- CommunityPostCard → author, «موثق» when eligible, time, «خيارات المنشور», text and optional image sequence, «إعجاب» / «إلغاء الإعجاب», «التعليقات». Menu offers own «تعديل المنشور» / «حذف المنشور» or «الإبلاغ عن المنشور» for another author and «إلغاء». The other author’s avatar opens «عرض الملف الشخصي». Author surface shows identity, «طبيب بيطري» / «منقذ حيوانات» or fallback «عضو في رفق», conditional «تواصل عبر واتساب». No license evidence or full professional dossier. Delete prompt «هل أنت متأكد من حذف هذا المنشور؟ لا يمكن التراجع عن الحذف.» → destructive confirmation or cancel.
- CommunityComposerModal → «منشور جديد» / «تعديل المنشور» → «ما الذي تود مشاركته؟» / «شارك تجربتك مع مجتمع رفق» → «الصور» count, «اختياري · يمكنك إضافة حتى خمس صور» → «إضافة صورة», «المعرض» / «تغيير», «الكاميرا», «إزالة» → «نشر» / «حفظ التعديلات». Text up to 2,000 or image required. Saving state, close on success, «تعذّر نشر المنشور. حاول مرة أخرى.» on failure.
- CommunityCommentsModal → «التعليقات» → «جارٍ تحميل التعليقات» / «لا توجد تعليقات بعد» or author rows, own «تعديل», «حذف» → «حذف هذا التعليق؟» / «تأكيد الحذف» → «أضف تعليقاً...» → «إرسال التعليق» or «حفظ التعليق» / «إلغاء التعديل». Inline «تعذّر إرسال التعليق.»
- CommunityReportModal → «الإبلاغ عن منشور» → «جارٍ التحقق من البلاغ» → «اختر سبب الإبلاغ:» single selection, «توضيح إضافي (اختياري)» / «أضف تفاصيل تساعد فريق المراجعة» → «إرسال البلاغ» → «تم استلام بلاغك، وسيبقى قيد المراجعة.» Prior report suppresses repeat.
- CommunityContactSettingsModal → «إعدادات التواصل» → «جارٍ تحميل الإعدادات» → «رقم واتساب (اختياري)» → Switch «السماح بالتواصل عبر المنشورات» / «عند الإيقاف لن يتمكن الآخرون من قراءة رقمك من منشوراتك.» → «حفظ الإعدادات». Busy «جارٍ الحفظ...» or «تعذّر حفظ إعدادات التواصل.» Shared CommunityModal provides «إغلاق». Feed and settings refresh through subscriptions and focus.

## 4. Veterinarian registration and verification

A4 requires trimmed name (80), valid email, password of at least six characters and matching confirmation. Errors include «يرجى تعبئة جميع الحقول.», «يرجى إدخال بريد إلكتروني صحيح.», «كلمتا المرور غير متطابقتين.» and «البريد الإلكتروني مستخدم بالفعل.» Vet adds «اسم العيادة البيطرية» / «اكتب اسم العيادة» (required, 100) and «موقع العيادة على الخريطة» → pin «تحديد موقع العيادة» (valid latitude and longitude required). Confirmation replaces the button text with coordinates to five decimals. No license, hours, photo or phone at signup. Profile starts professional/veterinarian/unverified.

**LocationPickerScreen** · sos/screens:127–193. Slide modal → handle, «موقع العيادة البيطرية», close icon «إغلاق», initial «حدد مكان الحيوان بدقة ليتمكن الآخرون من مساعدته.» → map touch and marker «العيادة البيطرية» → «استخدام موقعي الحالي» → «العنوان المحدد» with locating, reverse lookup, «العنوان غير متاح لهذا الموقع.» or «اضغط على الخريطة لاختيار نقطة.» → «تأكيد الموقع». Denied permission leaves manual selection. Signup keeps coordinates only. Subsequent «تغيير الموقع» starts with «موقع العيادة» and «اضغط على الخريطة لتعديل الموقع.» and uses formatted address or city/district/street/name. Empty lookup retains address only for unchanged coordinates.

**Home Completion** · verification/Completion.js:12–62. «استكمل معلومات عيادتك لتتمكن من تقديم طلب التوثيق.» → missing names → «استكمال المعلومات». Complete unverified shows «غير موثق» → «تقديم طلب التوثيق». Pending «قيد المراجعة» → «تعديل الطلب». Missing pending request «لم نجد تفاصيل طلب التوثيق. أكمل بياناتك وأرسل طلباً جديداً للمراجعة.» → «إرسال طلب جديد». Rejected «مرفوض» with reason and resubmission. Revoked «مسحوب التوثيق» with no submission. Verified complete hides card. Verified incomplete «ملف عيادتك غير مكتمل. استكمل البيانات وأرسلها للمراجعة قبل نشرها.»

**V4 scrolling form** in order

1. «أدخل الرقمين كما يظهران في الرخصتين. تراجع الإدارة بيانات العيادة والترخيص معاً.» → «رقم مزاولة المهنة», «رقم ترخيص العيادة» (same placeholders). Both trimmed, required, maximum 80, at least one Western/Arabic/Persian digit, letters, marks, numbers, spaces and limited punctuation. Filled fields use Latin style. «هذا الرقم مطلوب.» / «أدخل رقماً صالحاً يحتوي على خانة رقمية واحدة على الأقل.» → «تُستخدم الأرقام للتحقق فقط، ولا تظهر في ملف العيادة أو للمستخدمين الآخرين.»
2. If verified, «عند إرسال تعديل، يتوقف ظهور العيادة والحجز حتى الموافقة على البيانات الجديدة.» → «أكمل بيانات العيادة وحدّد الخدمات وأيام الدوام وساعاته. الصورة اختيارية.» → «صورة العيادة» optional ImagePickerField (aspect 2.2) → «إضافة صورة» / «تغيير الصورة» → «اختيار صورة من المعرض», «التقاط صورة», «إزالة الصورة» or «إلغاء». Error «تعذّر اختيار الصورة. حاول مرة أخرى.» Upload before write → «اسم العيادة *» (100) → «نبذة عن العيادة *» (multiline 500) → ClinicLocation → «العنوان *» (250, includes letter). Name and point repeat from signup, prefilled. Doctor name and email come from profile.
3. «أيام الدوام *» multi-select السبت، الأحد، الاثنين، الثلاثاء، الأربعاء، الخميس، الجمعة, at least one → «من الساعة» / «إلى الساعة» → «اختر الوقت» picker with scrolling «الساعة» 00–23 and «الدقيقة» 00–59, default 09:00, «تأكيد» / «إلغاء». One common same-day interval, zero-padded HH:mm, closing later. «مسح ساعات الدوام» clears both when either exists.
4. «الخدمات المتوفرة *» multi-select فحص عام، تطعيمات، علاج الإصابات، العمليات الجراحية، التعقيم، الأسنان، الفحوصات المخبرية، خدمات الطوارئ → «إضافة خدمة أخرى» / «إضافة الخدمة» inactive for blank input. Unique 1–12, maximum 60 each. Nonblank unadded text also joins the submitted set. «رقم واتساب العيادة *» / 07XXXXXXXX, 30 raw characters, normalized mobile required.
5. «إرسال طلب التوثيق» / «حفظ التعديلات» for pending / «إرسال التعديل للمراجعة» for verified, or «إلغاء». Lock prevents double save. License alert «راجع رقمي المزاولة وترخيص العيادة.» or «راجع معلومات العيادة» plus reason. Failed submission can show inline text and «تعذّر الحفظ». Success pops once if focused. No separate receipt page.

The original request supplies licenses and pending/rejected draft. Verified starts from current profile clinic. Editing pending preserves initial submission and checks version. Recovery recreates a missing pending record. Full submit compares serialized clinic and both licenses against the previous request. Exact match yields «عدّل بيانات الطلب قبل إرساله.» A changed verified submission moves the account to pending, removes listing and blocks badge. The old approved profile clinic remains until approval. Admin reviews the version, can reject with reason or approve and copy the submitted clinic. Revocation and restoration are audited decisions. Restoration checks completeness and uses existing clinic. Only approval sets the publication version. Restrictions run independently.

## 5. Veterinarian clinic management

V5 waits for application, listing and restriction. Card → optional cover (162 high, removed after image error) → clinic icon and 22-unit bold name → description or «لم تُضف نبذة عن العيادة بعد.» → status and missing list → «دليل العيادات · منشورة» / «دليل العيادات · غير منشورة» → «الحساب مقيّد» when applicable → «تم إيقاف ظهور عيادتك من قبل الإدارة» plus reason → preference button → edit links. Below, «موقع العيادة» / «فتح في الخرائط» with readable address and a static 132-high map at delta 0.008. «تعذّر فتح الخريطة.» on failure. Detail card «أيام الدوام», «ساعات الدوام» (من … إلى …), «الخدمات المتوفرة», «رقم الواتساب». Fallback «غير محددة», «لم تُضف خدمات بعد» or «غير محدد».

|Entry / changed data|Actual destination and effect|
|---|---|
|Account «عرض الملف المهني» for verified vet or V5 «تعديل بيانات العيادة والترخيص»|Same editable V4, including every routine field. Opening alone changes nothing.|
|«فتح طلب التوثيق» pending or «استكمال طلب التوثيق» before approval|V4. Revoked loses this V5 entry.|
|Name of clinic, description, WhatsApp, location/address, either license|Full review only. Changed submission suspends verification and public booking.|
|Image, services, working days, opening or closing time|V5 «تعديل الدوام والخدمات والصورة» for eligible vet → inline subset of ClinicForm, «حفظ التغييرات» → preview and «تم حفظ معلومات العيادة». Retains credentials, address and status. Same fields via V4 follow full review.|
|Display name or visibility preference|Separate operations, no license review. Projection follows current eligibility.|

The preference is an action button «إخفاء العيادة من دليل العيادات» / «إظهار العيادة في دليل العيادات». Ineligible shows a dimmed disabled show action with «يتطلب إظهار العيادة استكمال البيانات وتوثيق الحساب» or «يتطلب نشر العيادة مراجعة طلب التوثيق مجدداً.» Eligibility and version enable the preference even during an admin block or restriction. The button describes the preference. Actual visibility also needs the listing.

|Vet clinicVisible|Admin clinicDisabled|Public / new bookings assuming otherwise eligible|Existing appointments / professional status|
|---|---|---|---|
|true|false|Yes once projected|Unchanged|
|false|false|No|Unchanged|
|true|true|No|Unchanged|
|false|true|No, lifting either alone insufficient|Unchanged|

New approval → version 2 profile → allowed, unrestricted, complete, paired verified record → matching v2 projection → discoverable to signed-in users. Omitted preference defaults on for v2, omitted disable defaults off. Missing version never qualifies. Active restriction overrides both. Expiry alone does not manufacture a missing document. Verified session entry/foreground sync can restore eligible v2 publication. No legacy republishing during inspection. Directory search matches clinic name only, with separate service filter and distance sort where possible.

## 6. Veterinarian appointment workflows

Personal owner selects a published clinic, optional pet, visit and available time. Schedule uses fixed Amman UTC+3, today plus 30 dates, allowed weekdays, first half-hour boundary at or after opening, full 30 minutes before or at closing, future starts within 30 elapsed days. Reserved keys disappear. Atomic booking binds personal owner, pet snapshot, clinic, visit reason, WhatsApp and optional notes to one slot. Changed hours affect new availability. Existing bookings retain original date, time and snapshots. Hiding prevents even stale-screen creation. It does not cancel or block existing transitions.

V1 today includes all accepted today, even after start. Requests count future pending only. Completed counts all completed. V6 opens «كل الأيام» and «الطلبات الجديدة». Top horizontal strip appends previously unseen booking dates after the 31 calendar dates in source order. Second strip uses global counts even after selecting a day. «القادمة» and pending sort earliest first. «مضى وقتها» combines pending and accepted at or past start. «المكتملة» and «الملغاة والمرفوضة» are history, newest first like overdue. Intersection empty → «لا توجد مواعيد ضمن هذا الاختيار.»

Card → bold owner, pet name (species) · reason, pet image/fallback → h:mm ص/م and weekday D/M/YYYY → status pill with «· مضى الوقت» if overdue. Whole summary opens V7, full list adds «عرض التفاصيل». Compact accepted cards omit transitions. V7 repeats AppointmentInfo then clinic · د. veterinarian, optional «ملاحظات إضافية», «تواصل مع صاحب الحجز عبر واتساب» and actions. Pet snapshot conveys no general medical record access.

|Current|Vet action and guard|Result|
|---|---|---|
|«بانتظار الموافقة»|«قبول» immediately before start if verified and unrestricted|«مؤكد», slot retained|
|Pending including overdue|«رفض» → «هل تريد رفض طلب الحجز؟» → «رفض» or «تراجع»|«مرفوض», slot freed|
|Accepted including overdue|«إلغاء الموعد» → «هل تريد إلغاء الموعد؟» → confirm or back|«ملغي», slot freed|
|Accepted at/after start|«إكمال الموعد» immediately if verified and unrestricted|«مكتمل», historical slot retained|

Owner may cancel pending or accepted. Terminal states have no next action. Revoked, pending-review and restricted vets retain participant reads, rejection and cancellation. Accept/complete disappear. Operations serialize locally and recheck in Firestore. Success keeps current route, updates subscription and may remove the row from the selected group. Failure «تعذّر تحديث الموعد» / «تحقق من الاتصال وحالة الموعد ثم حاول مجدداً.» retries source. Focus listeners and a roughly 15-second clock drive changes. Server time decides boundary conflicts.

## 7. Veterinarian emergency assistance

Shared V1/V8 and R1/R6. NearbyEmergencies watches on focus. Device origin «المسافات من موقعك الحالي», fallback «المسافات من موقع العيادة» or «المسافة غير متاحة». Geographic distance sorted nearest first, rounded metres under 1 km, otherwise one decimal كم. No specialty radius. Non-owned active/in_progress, nondeleted reports only. First three on Home → «عرض الكل». Empty «جارٍ تحميل البلاغات…», «تعذّر تحميل البلاغات» or «لا توجد بلاغات طوارئ حالياً». Full rows show image/art, case type, status color, two-line address, date, distance and «عرض التفاصيل».

RescueDetailsModal → animated constrained scroll panel, X/backdrop → status, image, type («حالة حادث», «حيوان مصاب», «حيوان مريض»), description or «لا يوجد وصف إضافي», address, distance, date → «فتح الموقع في الخرائط ↗» → report actions and RescueOffers. «جارٍ تحميل عروض المساعدة…» or «تعذّر تحميل بيانات المساعدة. أعد فتح البلاغ للمحاولة مجددًا.» → «أستطيع المساعدة» → «كيف يمكنك المساعدة؟» radio cards «توفير وسيلة نقل», «المساعدة في الإنقاذ», «مساعدة بيطرية» (verified vets among these two roles), «توفير مستلزمات», «توفير مأوى مؤقت», «مساعدة أخرى» → «ملاحظة اختيارية (٢٠٠ حرف)» → «إرسال عرض المساعدة» disabled until selection or while busy, «عودة إلى التفاصيل». Unverified vet sees «تتاح المساعدة بصفة طبيب بيطري بعد توثيق الحساب.»

Success stays in detail with «عرض مساعدتك», type and note, «تواصل عبر واتساب» if valid or «لا يتوفر رقم واتساب صالح لهذا البلاغ.», «سحب عرض المساعدة» while open and ReportFlag. Failure «تعذّر حفظ التغيير. تحقّق من الاتصال وحالة البلاغ وحاول مجددًا.» Withdraw removes own offer. Closed detail says «هذا البلاغ لا يستقبل عروضًا جديدة.» To relocate an open offer the helper must recognize and reopen its report. There is no individual acceptance state or sent-offers list.

Owner sees «عروض المساعدة على بلاغك» and can select helpers at resolution. ReportActions → «الإنقاذ جارٍ» or «إغلاق البلاغ وتحديد النتيجة» → «من ساعد فعلاً في الإنقاذ؟» → «تأكيد المساعدة دون تقييم» or «التقييم (اختياري)» and «تعليق اختياري» → «تأكيد المساعدة وإغلاق البلاغ» / «إغلاق البلاغ دون مساعدة». Selection limits depend on the batch read budget. A withdrawn selection shows «سُحب أحد العروض المحددة ولن يُحتسب.» Selected vet offers of every type are confirmation-only, without stars/comments. Rescuers can receive optional 1–5 stars and private comments up to 500. Numeric results feed reliability separately from dangerous-case success. For selected helpers with outcomes rescued/resolved the service writes a vote with ownerYes true/false respectively. Account RescueInbox shows «تأكيد الإنقاذ» plus report context → «تأكيد النتيجة» → «هل قدّمت المساعدة وتم الإنقاذ بنجاح؟» / «لا يمكن تغيير إجابتك بعد إرسالها.» → «نعم» / «لا» / «رجوع». States «بانتظار التأكيد», «تمت العملية بنجاح», «لم تتم العملية بنجاح». Failure «تعذّر تسجيل الإجابة. تحقق من حالة الطلب والاتصال.» Missing/deleted source suppresses card. Unselected helpers get no corresponding vote. Closed reports drop out of nearby discovery.

## 8. Rescuer screen-by-screen inventory

A1–A4 from section 3 plus six signed-in destinations. Same typography, tab shell, error controls and modal behavior unless specified.

- **R1 RescuerHome** · rescuer/Screens.js:43–90. SageScroll contains avatar → Account and «رفق» with paw, application Feedback → Completion → MetricStrip «مسندة إليك» (in_progress), «حالات ناجحة» (successful), «مساعدات الإنقاذ» (ordinary confirmed count). Unavailable counts show —. Job Feedback → «موثوقية المساعد ·» average to one decimal «من ٥» or «لا توجد تقييمات بعد» → shield row «حالاتي» / «المكتملة ·» resolved count and «سجل المهام والمساعدات» → wrapping single-choice chips «حالات الإنقاذ SOS» default or «البلاغات الخطرة». First mounts section 7, second mounts discovery in section 11. No interactive metric. Header scrolls.
- **R2 Community** and **R3 Account** · same shared wireframes in section 3. RescuerScreen delegates Account, role «منقذ حيوانات». RescueInbox sits above verification. No clinic management, pet controls or separate case link there. Optional community number is independent of private mission phone.
- **R4 Application** · rescuer/Profile.js:50–90. «الملف المهني» → feedback → editable form or read-only profile in section 9.
- **R5 MyCases** · rescuer/Screens.js:22–42. «حالاتي» → «البلاغات الخطرة» default / «مساعدات الإنقاذ SOS». Danger → «المسندة» default / «المكتملة» / «المتروكة» → vertical history cards or «لا توجد حالات هنا». SOS → «مساعدة مؤكدة ·» stars «من ٥» or «دون تقييم», empty «لا توجد مساعدات مسجلة». Numeric receipts have no report, date, comment, contact or detail action. Home totals can include a historical baseline beyond these receipts.
- **R6 Emergencies** · shared «طوارئ الحيوانات» and modal in section 7. Rescuers may offer the five ordinary types regardless of specialty approval, subject to restrictions. The owner can see helper name, assistance type, message and reliability label. No stars/comments for veterinarian offers. ReportFlag after offering → «الإبلاغ عن مشكلة في البلاغ» → «ما المشكلة في هذا البلاغ؟» → «بلاغ كاذب», «موقع غير صحيح», «معلومات مضللة», «إساءة» or «أخرى» → «توضيح اختياري» up to 500 → «إرسال للمراجعة» / «إلغاء» → «تم إرسال ملاحظتك للمراجعة.» or «تعذّر الإرسال. تحقّق من الاتصال وحاول مجددًا.»

## 9. Rescuer registration and verification

A4 retains common mandatory fields only. Instruction «بعد إنشاء الحساب، اختر «استكمال التسجيل المهني» من الرئيسية لإرسال مؤهلاتك للمراجعة.» Actual Home says «استكمل معلوماتك المهنية لتتمكن من تقديم طلب التوثيق.» and «استكمال المعلومات». Starts unverified. No phone, experience or evidence required during Auth creation.

R4 back → «الملف المهني» → previous rejection/recovery text if applicable → «أدخل الاسم ورقم واتساب وسنوات الخبرة، واختر تخصصاً واحداً على الأقل.» → «الاسم الكامل *» prefilled from signup (100) → «رقم واتساب للمهمات *» phone pad (25 raw, normalized) → «سنوات الخبرة *» numeric (two digits, 0–99, Arabic/Persian digits normalized) → «تخصصات التعامل مع الحيوانات» multiple chips → «الجمعية أو المؤسسة (اختياري)» 120 → «صف خبرتك في الإنقاذ *» multiline 500 → «معلومات داعمة (اختياري)» text 250. No document upload. «إرسال للمراجعة» or «حفظ التعديلات». Required text trimmed. Errors include «أدخل سنوات الخبرة من 0 إلى 99», «أدخل رقم واتساب صالحاً», «اختر تخصصاً واحداً على الأقل». Saving locks submit and returns once on focused success. Failure retains form.

Unverified, paired pending and rejected can submit/edit. Pending without request can recover. Approved and revoked see a card with full name, selectable right-aligned LTR phone, «سنوات الخبرة ·», optional organization, «التخصصات ·», bold «التخصصات المعتمدة ·» or «لا يوجد», «الخبرة ·», «معلومات داعمة ·», «تاريخ الطلب ·», «آخر تعديل ·» and reason if present. Missing nonrecoverable request «بيانات الطلب غير متاحة. تواصل مع الإدارة.» Account display name and submitted full name can subsequently diverge. No post-approval self-service credential or specialty edit.

## 10. Rescuer specialty authorization

Requested chips «الكلاب», «القطط», «الأفاعي», «الزواحف الأخرى», «الحيوانات البرية», «حيوانات أخرى» map to dogs, cats, snakes, reptiles, wildlife, other. New applications start approved empty. Pending edits can change requested values only. Admin RescuerReview displays Profile then «تخصصات التدخل المعتمدة» / «راجع الخبرة واختر تخصصاً واحداً على الأقل للموافقة. يقتصر الوصول إلى البلاغات على ما تختاره.» Multiple wrapping Chip controls perform checkbox selection from known requested keys. None selected → «يرجى اعتماد تخصص واحد على الأقل» and positive decision absent. Incomplete pending → «بيانات الطلب ناقصة. يجب استكمالها قبل الموافقة.» Reject remains. Approval, correction and restoration require selection. Revocation clears approval. A nonempty approved set has no independent amendment route.

Verified legacy with absent/empty approvals receives «حسابك موثّق. تواصل مع الإدارة لتصحيح تخصصات الإنقاذ حتى تصلك البلاغات المناسبة.» Admin can explicitly correct after reviewing prior history. Verified legacy evidence can satisfy a missing narrative in completeRescuer without being copied. No wildcard. Both records must be verified. Client intersects approved, known and requested. Rules require matching category in both arrays, active rights and a visible report. E confirmed empty and unrequested grants denied, legacy corrections and scoped queries. There is no parallel pending change with old rights retained.

## 11. Rescuer report and case workflows

1. **Discovery** · DangerList. Checks restriction, then «الوصول إلى البلاغات متوقف بسبب تقييد الحساب.» or «طلب التوثيق قيد المراجعة.» / «يرجى توثيق حسابك للوصول إلى البلاغات.» / «حسابك موثّق، لكن تخصصات الإنقاذ لم تُحدّد بعد. تواصل مع الإدارة لتصحيحها.» Eligible sees «المسافات تقريبية من موقعك» or «المسافة غير متاحة. الترتيب حسب الأحدث.» Active, nonhidden, matching category only. No radius cutoff. Approximate center uses (cell + 0.5)/50 per axis. Rows show category («أفعى», «كلب عدواني», «قط عدواني», «حيوان بري», «زواحف أخرى», «أخرى»), «متاح», description, approximate area, «نحو … كم», «تاريخ البلاغ ·» and when returned «عاد البلاغ للبحث عن منقذ بعد التخلي عن المهمة.» Empty «لا توجد بلاغات حالياً».
2. **Take** · tap summary → slide «تفاصيل البلاغ» → same public summary without private image, precise location or phone → «عند القبول ستظهر بياناتك المهنية ورقم واتساب للمبلّغ. تابع المهمة من حالاتي.» → «قبول المهمة». Transaction rechecks role through rules, application, availability and hidden state. One winner. Success closes modal, alert «تم إسناد المهمة إليك» / «افتح حالاتي للتواصل وعرض الموقع الدقيق.» Report leaves discovery. Stale «لم يعد البلاغ متاحاً أو تغيّرت صلاحياتك. ارجع إلى قائمة البلاغات.»
3. **Work** · R5 assigned history → «إدارة المهمة ←» → «تفاصيل البلاغ» → «قيد المعالجة» summary → optional photo, address → «فتح الموقع بالخرائط» (iOS «خرائط Apple», «خرائط Google», «إلغاء», otherwise Google) → «التواصل مع المبلّغ» via WhatsApp. Failure «تعذّر فتح الخرائط» or «تعذّر فتح واتساب.» Reporter sees professional snapshot and «التواصل مع المنقذ» during visible work.
4. **Release** · «التخلي عن المهمة» → «سبب التخلي عن المهمة» required, 500 → «تأكيد التخلي». Retains released history, clears assignment, restores active status preserving firstAcceptedAt. Another qualified acceptance creates a new job. No direct handoff. Even after loss of authorization, «التفاصيل غير متاحة. يمكنك التخلي عن المهمة إذا كانت لا تزال مسندة إليك.» Hidden report stays hidden. Audited administrative release exists at service/rules level.
5. **Finish** · current assignment with private details → «إغلاق الحالة» → «ما نتيجة الحالة؟» required single «تم التعامل مع الحالة بأمان», «تم تحويل الحالة إلى الجهات المختصة», «لم يتم العثور على الحيوان», «زال الخطر قبل الوصول», «تعذر التعامل مع الحالة», «بلاغ غير صحيح» or «أخرى» → «ملاحظات اختيارية» 500 → «تأكيد الإغلاق النهائي». Both records resolved. Only safe sets successful, only referred sets referred. No reporter vote for this workflow.
6. **Reporter cancellation** · owner only while active → «إلغاء البلاغ» → «تأكيد إلغاء البلاغ» → cancelled «ملغى» with «تاريخ الإلغاء ·». Unavailable while assigned. Release permits later cancellation. **History** sorted newest, «القبول ·», «النهاية ·», «سبب التخلي ·» or «بحسب المنقذ ·» and notes. Closed «مغلق» and «تم التخلي عن المهمة» cards are read-only.
7. Submit guards repeat presses. Successful end/cancel closes modal and listeners refresh current filter. User must switch filters to find history. Failure retains modal and Arabic reason or «تعذّر تنفيذ الطلب. تحقق من الاتصال والصلاحيات وتوفر الحالة.» Shared Feedback renders «جارٍ التحميل», «لم يعد هذا العنصر متاحاً.», «تعذّر تحميل البيانات. تحقّق من الاتصال.» and «إعادة المحاولة» as applicable.

## 12. Navigation maps

AppNavigator → admin membership precedence, otherwise AuthenticationStack or matching professional stack. PersonalTabs uses a physically LTR reversed row. Right to left «الرئيسية» house → «المنشورات» posts → «حسابي» account. Rounded sage inset strip, ivory selected tab, safe-area padding. Press emits tabPress, long press emits tabLongPress. Stack destinations cover tabs. Native headers hidden. Back returns to caller. Inline editors and modals have local close paths. No separate notification center. No observed developer menu within the professional routes.

- VetTabs → VetHome → Verification, Appointments → AppointmentDetails, direct AppointmentDetails, Emergencies or Account → ClinicManagement → inline edit or Verification.
- RescuerTabs → RescuerHome → Application, Emergencies, inline DangerList → Details or MyCases → Cases → Details/Work or Receipts. Avatar → Account → Application.
- Both → Community → composer/image chooser, options, comments, author/contact, report or delete confirmation. Account → name, vote, contact preferences, support sheet or logout. Home/full-list emergency cards → details → offer, withdrawal or flag. Map and messaging links leave the app.

**30 traced interaction paths.** Counts are explicit control presses from the named state, excluding scrolling, text entry, field focus, OS dialogs and passive alerts. Each assumes ready data, default filters and an enabled action unless specified. These are source counts, not timings.

|#|Start → control sequence|Taps|
|---|---|---:|
|1|Login with credentials → login|1|
|2|Login with email → forgot|1|
|3|Login → create → professional → vet → pick → map point → confirm → create|7|
|4|Login → create → professional → rescuer → create|4|
|5|Home → avatar → pencil → save name|3|
|6|Account → contact settings → switch → save|3|
|7|Account → تواصل معنا → available channel|2|
|8|Community → create → publish text|2|
|9|Community → comments → send|2|
|10|Community → like|1|
|11|Vet Home → complete → day → from → confirm 09:00 → to → select 10 → confirm → service → submit, typed address and saved point|9|
|12|Vet Account → pending edit → save changed text|2|
|13|Verified Account → clinic → preference|2|
|14|Verified Account → clinic → routine edit → toggle a service → save|4|
|15|Verified Account → professional file → submit changed description|2|
|16|Vet Home → all appointments → upcoming → today|3|
|17|Vet Home visible pending → accept|1|
|18|Vet Home visible pending → reject → confirm|2|
|19|Vet Home today → card → contact|2|
|20|Vet Home today → card → cancel → confirm|3|
|21|Vet Home elapsed accepted today → card → complete|2|
|22|Home → nearby card → offer → type → send|4|
|23|Home → same open card → withdraw|2|
|24|Account with vote → confirm result → yes/no|2|
|25|Rescuer Home → complete → one specialty → submit|3|
|26|Rescuer Home → danger → row → take|3|
|27|Rescuer Home → cases → assigned row → contact|3|
|28|Rescuer Home → cases → row → release → confirm after reason|4|
|29|Rescuer Home → cases → row → close → outcome → confirm|5|
|30|Rescuer Home → cases → SOS receipts|2|

## 13. Account status and permission matrices

Each row assumes a registered owner with a valid Auth session. **All rows** allow login, Home, own display-name editing, account settings, community reading, ordinary SOS discovery and reading own operational history. A failed Auth registration or disabled Auth user is outside these matrices. Incomplete describes missing fields. Restriction overlays any row. Community Y covers post, comment and like creation. Restricted cleanup such as removing a like or deleting owned content follows separate checks. Badge means eligibility for a current verified author claim. Old content depends on its stored flag and live badge block.

### Veterinarian

No dangerous-case discovery, acceptance or management in any row. Existing appointment **limited** means read/contact and reject pending or cancel accepted. **Full** adds timely acceptance and completion. SOS **all** includes veterinary help. **Basic** means five ordinary types.

|State|Verification action|Community|SOS offer|Clinic tools|New booking / directory|Existing|Badge|
|---|---|---|---|---|---|---|---|
|Incomplete unverified|Complete then submit|Y|Basic|Preview|No|Limited|No|
|Complete unverified|Submit|Y|Basic|Preview|No|Limited|No|
|Pending|Edit or orphan recovery|Y|Basic|Review draft|No|Limited|No|
|Rejected|Revise and resubmit|Y|Basic|Review draft|No|Limited|No|
|Revoked|Admin restore only|Y|Basic|Preview|No|Limited|No|
|Verified incomplete|Full resubmission|Y|All|Preview|No|Full by verified status|Yes, Account can show غير مكتمل|
|Verified complete without v2|Review required for publication|Y|All|Routine if paired|No|Full|Yes|
|Approved eligible, both allow|Optional full review|Y|All|Routine and preference|Yes if listed|Full|Yes|
|Vet hidden|Same|Y|All|Same|No|Full|Yes|
|Admin hidden|Same|Y|All|Same|No|Full|Yes|
|Both hidden|Same|Y|All|Same|No|Full|Yes|
|Restricted|Underlying status|No|None|Private edits subject to status|No|Limited|Underlying status|

### Rescuer

No clinic directory, veterinary booking or appointment management in any row. Ordinary SOS offers never include professional veterinary assistance. **Release** includes reading assignment history and releasing one's in-progress job, without private reporter details or completion. **Work** requires current, visible assignment and matching category.

|State|Verification action|Community|SOS offer|Danger discovery / take|Existing case|Badge|
|---|---|---|---|---|---|---|
|Incomplete unverified|Complete then submit|Y|Basic|No|Release|No|
|Complete unverified|Submit|Y|Basic|No|Release|No|
|Pending including revised specialties|Edit or recover|Y|Basic|No|Release|No|
|Rejected|Revise then submit|Y|Basic|No|Release|No|
|Verified matching specialties|Read only|Y|Basic|Approved intersection|Work or release|Yes|
|Verified legacy missing approved|Admin correction|Y|Basic|No|Release|Yes|
|Verified empty approved|Admin correction|Y|Basic|No|Release|Yes|
|Revoked|Admin restore with selection|Y|Basic|No|Release|No|
|Restricted|Underlying status|No|None|No|Release|Underlying status|

Completeness is evaluated at application/review time. Live dangerous access checks verified statuses and category entitlement independently of the UI narrative checklist. Restriction does not remove professional verification. Administrative «تقييد الحساب» supports «٢٤ ساعة», «٧ أيام», «٣٠ يوماً», «حتى رفع التقييد». «رفع التقييد» ends it immediately. «إيقاف ظهور العيادة» / «السماح بظهور العيادة» only control administrator permission. «قبول التوثيق», «رفض التوثيق», «سحب التوثيق», «استعادة التوثيق» and «تصحيح تخصصات المنقذ» have distinct audited effects.

## 14. Firebase schema and business logic

Rule numbers below refer to docs/firestore.rules (L). S identifies service behavior. E coverage appears in section 18. Client validation aids entry. Firestore conditions govern client access. Cross-document getAfter checks require consistent committed state, including when the official service is bypassed.

|Documents and reads|Write path, binding and boundaries|Rules|
|---|---|---|
|users/{uid}, verificationRequests/{uid}, badgeBlocks/{uid}|Owner profile creation binds UID, token email, role, initial status and timestamps. Private application owner/admin, no public credential projection. Vet transaction writes ownerId, specialty, license pair, clinic, pending, rejectionReason null, submittedAt/updatedAt. Rescuer batch writes professional fields, specialties and empty approved. Pending edits compare versions. Privileged review changes status pair and block. Badge consumer waits for server snapshot.|269–332, 390–532, 1693–1756|
|administrators/{uid}, moderationAudit/{key}, restrictions/{uid}|Admin membership, action, subject, target, reason, server time, current version and auditId bind privileged writes. Restriction uses active/lifted and expiresAt. Admin transaction deletes listing on restriction, can republish on lift. Review checks stale edits. Reason required for negative decisions.|75–165, 235–332|
|publicClinics/{uid}|Owner/admin validated writes, field whitelist, fresh updatedAt, equality to profile and approved state. Name, clinician, location/address, image URL, description, WhatsApp, services and schedule only with IDs/version/time. Owner/admin inspection exception. Other signed-in get revalidates current listing. List requires visibilityVersion == 2. Anonymous denied. Client further filters completeListing. Session and edit transaction rereads profile, restriction, listing and applicable request.|569–625|
|veterinaryAppointments/{id}, clinicSlots/{uid}/slots/{YYYYMMDD_minute}, pets/{petId}|Participant-scoped appointment query. Transaction reads slot, projection, personal profile and optional pet. Null pet requires null snapshot. Otherwise exact owner, species, name and image, no deletingHealth. Service or «أخرى» with visitReason ≤120, phone, notes ≤500. Server validates calendar and reciprocal slot. Conflict «عذراً، تم حجز هذا الموعد، يرجى اختيار وقت آخر.» State-specific changed fields, actor/time and paired slot deletion. No appointment delete. Slot reads signed-in.|626–742|
|dangerReports/{id}, private/details beneath it|Personal unrestricted owner batch creates active summary and details. Category, description ≤250 and area ≤60 without digits, cell floor(coord × 50), assignment links null. Private coordinates match cells, address ≤300, phone, optional photo. Owner/admin or qualified current assignee get details. Discovery query category in approved, status active and hidden false. No general private listing.|1757–1829|
|dangerAssignments/{key}|Transaction binds fresh job to report and applicant fullName, phone, years and organization. Own rescuer query by rescuerId, admin history, reporter single linked job. Completion/release batch checks prior assignment and after-state. Only qualified nonhidden worker resolves. Release by worker or audited admin. Immutable ended jobs.|1770–1865|
|sos/{reportId}, offers/{helperId}, flags/{helperId} beneath it|Owner creates ordinary report through personal path. Open before/after, different helper UID, unrestricted create, role checks and timestamp. Immutable offer, owner list or helper own get. Withdrawal includes rule exception for hidden previously open report. One flag per helper with offer and valid reason.|825–985, 1061–1085|
|sos/{id}/closure/receipt, sosClosures/{key}/comments/{helperId}, helperStats/{uid}/results/{key}, sosVotes/{key_uid}|Owner batch resolves report, creates opaque binding and selected immutable results. Comments private, numeric aggregate separated from identity. Baseline plus results for totals, average over rated only. Owner/peer vote reads, one peer answer tied to resolved source.|986–1060, 1093–1113|
|communityPosts/{id} and likes, comments, reports subcollections|Signed-in feed. Authors bind UID and profile name, optional role must match, verification from professional status. Restricted creation/interaction denied. Own edits, tombstone deletion, personal like key, comments nonblank ≤500, report reasons «محتوى غير مناسب», «إساءة للحيوانات», «معلومات مضللة», «إعلان مزعج», «أخرى», explanation ≤500. Admin hide/archive separate.|332–373, 1460–1663|
|communityVisibility/{uid}, communityContacts/{uid}|Owner saves enabled and allowWhatsApp together. Signed-in consent get, no phone listing. Public phone get requires valid opt-in. AuthorSheet checks live clinic and consent. Vet contact fetches fresh clinic number. Other current roles use community phone.|1664–1685|
|configuration/contact|Signed-in single document read, active admin validates optional whatsapp and email fields. No professional write.|59–70|

Older clients explicitly sent false for administrator-hidden verified vets. Strict comparison with professional status formerly disagreed. Current validCommunityAuthor accepts that narrow false case. True requires professional verification. A voluntary hide alone never authorizes a false claim from a verified author. Current communityService reads profile status independent of visibility. AuthorName also checks badgeBlocks. The public author sheet can derive verified status from a current clinic. No blanket exemption for restrictions or identity.

## 15. Duplicate and unnecessary functionality

- V4 combines review, submission and professional-file viewing. V5 repeats schedule, image and service editing. The distinction has material status effects (U01–U03). The routine route demonstrates that these operations can preserve verification.
- Home completion and Account verification converge. Avatar and Account tab converge. Community header and Account both open the same contact form, with an additional immediate switch. These are alternate entry points, with no independent settings route.
- Home, list and detail reuse appointment information. Detail adds notes, contact and clinic context. The list and detail repeat transitions. Current structure provides an independent function for each route. No evidence of a second registered clinic-review page.
- R1 discovery and R5 assigned/history use similar headings with different datasets. Numeric help receipts and Account votes concern separate records. Neither is an open-offer manager.

## 16. UX and UI inconsistencies

The register records observed triggers and uncertainty. In particular, clinic HH:mm uses Latin digits and a «٢٤ ساعة» dialog. Bookings use Western numerals with Arabic weekday and ص/م. SOS uses device-local ar-JO while admin formatted dates specify Asia/Amman. VetPage supplies ArabicLayout, standalone Verification styles its own license inputs. FormInput applies special direction to phone-pad within Arabic/admin context. These branches warrant device checks for caret placement, line breaks and mixed punctuation.

Support opens from «تواصل معنا» with «جارٍ التحميل…» or «تعذّر تحميل قنوات التواصل. أعد فتح النافذة للمحاولة.» External failure «تعذّر فتح وسيلة التواصل.» Logout «تسجيل الخروج» → «هل أنت متأكد من تسجيل الخروج؟» → «تسجيل الخروج» or cancel. Failure «خطأ» / «تعذر تسجيل الخروج». Community contact placeholder +9627XXXXXXXX. Other-author avatar «عرض الملف الشخصي» opens the author sheet, disabled for own post. The sheet shows public clinic name when available or applicable helper rating. Vet WhatsApp requires both consent and a current clinic.

## 17. Functional defects and security concerns

F01–F04 are deterministic code or routing mismatches. F05 is a schedule accepted by validation that generates no bookable time. No device reproduction is claimed. A01–A04 concern privacy, trust or retention boundaries. They do not establish unauthorized access in production. The emulator rejected the tested ownership, false-badge, stale-booking and specialty violations. No production data sampling was performed. The intermittent SOS concurrency observation stays in docs/sos-concurrency.md, outside these counts. A green run cannot establish that it has disappeared.

## 18. Functional test results

|Safe local operation|Result|
|---|---|
|`node --test tests/*.test.mjs`|153 passed, zero failed/skipped, 3.57 s|
|`FIRESTORE_EMULATOR_HOST=127.0.0.1:18785 node --test --test-concurrency=1 tests/{admin,community.rules,helperReliability,impact,outcomes,rescuer,stores,veterinarian}.emulator.mjs`|96 passed, zero failed/skipped, 65.55 s in isolated emulator|
|`npx tsc --noEmit`|Exit 0|
|`CI=1 npx expo lint`|Exit 0|

**249 passing tests** across both commands. Totals include adjacent regression coverage. Test titles describe fixtures and assertions, not physical interactions.

|Workflow|Evidence from this run|Boundary|
|---|---|---|
|Registration and return|T professional defaults, coordinates, draft restoration, duplicate in-flight creation, both redirect paths, failed submissions stay and focused save returns once|No live Auth, keyboard or stack animation|
|Verification|E review, rejection/resubmission, approval, revoke/restore, orphan recovery, pending edits and stale approvals. T eligibility and missing values|Admin chip rendering S|
|Clinic|T four combinations and defaults. E independent preferences, legacy denial, listing checks, full clinic and routine edits, restriction and stale booking batches|Disabled control S, public production population unknown|
|Appointments|E competing customers, participant scope, slot release/rebook, expiry, completion guard, preserve existing appointments, concurrent decisions. T schedule calculations|Per-button alerts and return refresh S|
|Rescuer review|E private submissions, correction, pending edits, approved lock, empty/unrequested denial and legacy corrections|Changed specialties after approval have no user flow|
|Danger|E private details, matching discovery, one winner, forged assignment denial, release/reassignment, cancellation, safe completion, hidden and restricted work, immutable history and admin release|Admin route gap independent of service tests|
|SOS|E vet offer and withdrawal, personal/rescuer ratings, confirmation-only vet, selected helper binding, private flags and votes|Tracking and closure presentation S. Intermittent race separate|
|Community and contact|E legacy/current author metadata, false claims, interactions, restrictions, optional configuration and WhatsApp opt-out|Messaging and email dispatch D|
|Shared reliability|T invalid input, role navigation and one-shot return. E direct permission failures. S local save locks, loading/empty/error states, focus listeners|No rendered interaction suite|

## 19. Unverified behavior and limitations

Text wireframes replace screenshots. No working mobile simulator, browser automation or React screen renderer was available for this run. No claim of visual clipping, platform direction failure, map usability, physical tap accuracy, camera/library behavior, network upload recovery, GPS precision, external intents, accessibility announcements or platform back gestures. Production indexes, runtime network latency, real-world data correctness and user adoption remain unknown. Tests used isolated fixtures. No watcher or publication process ran. The watcher-dependent impactPublication suite was excluded. No live user operations, migration, deployment, configuration changes or app edits.

## 20. Relevant source-code references

Feature paths below extend src/features. Section 21 uses these keys with line numbers or symbol names. Rules references use docs/firestore.rules. Source locations refer to the integrated working tree.

|Key|Files and components|
|---|---|
|NAV|src/navigation/AppNavigator.js:104–166, VeterinarianNavigator.js:23–52, RescuerNavigator.js:12–31, PersonalTabs.js:11–82, src/shared/hooks/useReturnAfterSave.js|
|AUTH|auth/screens/{Login,AccountType,ProfessionalType,Signup}Screen.js, auth/utils/registration.js, auth/context/AuthContext.js|
|ACC|account/screens/AccountScreen.js:60–100, account/components/AccountView.js:36–100, veterinarian/components/VeterinarianAccountView.js, src/shared/components/{ContactUs,LogoutButton}.js|
|UI|src/shared/components/{MetricStrip,FormInput,Copy,SageScroll}.js, src/shared/theme/{rifqTheme,AdminLayout}.js, veterinarian/components/VetPage.js|
|VH|veterinarian/screens/VeterinarianHomeScreen.js:11–67, verification/Completion.js:12–62|
|VF|veterinarian/screens/VerificationScreen.js:24–125, veterinarian/components/{ClinicForm,TimePicker,ClinicLocation,ClinicMap}.js, sos/screens/LocationPickerScreen.js|
|VM|veterinarian/screens/ClinicManagementScreen.js:21–66, veterinarian/utils/clinic.js:25–112, appointments/services/directory.js:7–60|
|REV|verification/utils/verification.js, verification/services/{submitVerification,editPending,recoverPending,useApplication}.js, admin/screens/AdminDetails.js, admin/services/moderation.js:8–158|
|AP|appointments/screens/{Appointments,AppointmentDetails}Screen.js, appointments/components/{AppointmentCard,Controls}.js, appointments/services/{bookings,useAppointments}.js, appointments/utils/schedule.js:5–91|
|RH|rescuer/Screens.js:20–90, Profile.js:19–90, Controls.js:10–69|
|RC|rescuer/Danger.js:22–194, cases.js:4–122|
|SOS|veterinarian/components/NearbyEmergencies.js, sos/components/{RescueDetailsModal,RescueOffers,ReportFlag}.js, sos/context/SOSContext.js, sos/services/{watchData,reliability}.js, sos/utils/{rescueOffers,reliability}.js, impact/Confirmations.js:18–84|
|COM|community/screens/CommunityPostsView.js:39–245, community/components/{CommunityPostCard,AuthorName,CommunityComposerModal,CommunityCommentsModal,CommunityContactSettingsModal,CommunitySettings,CommunityReportModal}.js, community/services/communityService.js:40–145|

## 21. Consolidated issue register

**5 confirmed functional mismatches, 24 usability concerns, 4 security or authorization concerns.** V veterinarian, R rescuer, B both. F indicates deterministic source evidence. U indicates potential usability impact. A flags an authorization or privacy boundary for review. High affects a core service or sensitive information, medium affects task reliability or clarity, low affects presentation or convenience. Each row gives the precondition and action, observed behavior, consequence and evidence. E beside S confirms the corresponding backend behavior only. No separate incident is implied by an overlapping UX observation.

|ID|Role / surface|Reproduction and current behavior|Consequence|Severity|Method and reference|
|---|---|---|---|---|---|
|F01|V signup map|Open first clinic picker without initial point. Title changes but default hint says «حدد مكان الحيوان بدقة ليتمكن الآخرون من مساعدته.»|Instruction identifies the wrong location target.|Medium|S AUTH SignupScreen:215–225, VF LocationPickerScreen:141|
|F02|R signup → Home|Follow «استكمال التسجيل المهني». New Home offers «استكمال المعلومات» instead.|Named next action does not exist.|Low|S AUTH SignupScreen:154–161, VH Completion:48–59|
|F03|B Account|Read footer «الإصدار ٢.٤.٠» against Expo app version 1.0.0.|Support receives inconsistent build identification.|Low|S ACC AccountView:100, app.json:5|
|F04|R assigned case / admin|With an unavailable assignee, locate «تحرير المهمة». AdminDanger is exported with no registered caller in src. Service supports release.|No integrated moderator path found to return a stranded job to discovery.|High|S/E RC Danger:132–136,194, NAV, REV moderation:95–105|
|F05|V hours → booking|Select 09:05–09:35 on every workday. Same-day validation passes. First candidate 09:30 ends 10:00, beyond closing.|A complete published clinic can have zero possible slots on every date despite a 30-minute shift.|High|S VM clinic:35–43, VF TimePicker:25–47, AP schedule:26–34, rules 578–596,630–643|
|U01|V Account|Open «عرض الملف المهني» while verified. Editable «توثيق الحساب» appears.|View wording masks a submission workflow.|Medium|S ACC AccountView:47–49, VF VerificationScreen:94–124|
|U02|V clinic|Change only services via V4 versus inline V5. Full submission can reset status and remove listing.|Identical intent can interrupt bookings, badge and appointment acceptance.|High|S/E VF ClinicForm:52–78, REV submitVerification:14–34|
|U03|V review|Save routine changes then reopen V4 unchanged. Comparison uses serialized previous request rather than current operational clinic.|Already saved differences or key order may appear to be a new review change.|Medium|S REV submitVerification:15–22, VF VerificationScreen:85–88|
|U04|V clinic|While admin-hidden or restricted, eligible v2 preference remains actionable alongside «غير منشورة».|Show can save intent without publishing. Hide can appear for an absent listing.|Medium|S/E VM ClinicManagementScreen:48–56, clinicState|
|U05|V review|Enter after signup. Coordinates were saved without reverse-geocoded address. Address still required.|Extra address entry or second map visit.|Low|S AUTH SignupScreen:219–225, VF ClinicLocation:27–35|
|U06|V review|Read missing list, license instructions, privacy text, review warning and full clinic instructions before editing.|Routine task context can be buried in repeated guidance.|Low|S VF VerificationScreen:68–119, ClinicForm:89–104|
|U07|V map|Inspect dense location on 132-high static map, delta 0.008, pointerEvents none.|Cannot zoom preview to check entrance. Visual readability unmeasured.|Low|S/D VF ClinicMap:5–11|
|U08|V hours|Press «مسح ساعات الدوام» after setting one or both required times.|Both values lost in draft. Save still needs both.|Low|S VF ClinicForm:128–151, VM requiredClinic|
|U09|V services|Type a custom value without pressing «إضافة الخدمة», then save.|Unconfirmed text can become a listed service.|Medium|S VF ClinicForm:52–59,155–170|
|U10|V Home|Tap tinted appointment metrics. Only «كل المواعيد» navigates and starts at pending.|Cannot jump to counted day or history.|Medium|S VH AppointmentSummary, UI MetricStrip:6–22, AP AppointmentsScreen:9–20|
|U11|V Home|Observe loading/error with empty rows. Summary computes zero before feedback. Failed request lookup suppresses Completion.|No work and unavailable data look similar. Verification prompt may disappear.|Medium|S VH VeterinarianHomeScreen:38–48, AP useAppointments:38–45|
|U12|V appointments|Select day with no pending while another day has pending. Chip count remains global alongside empty message.|Count and filtered results appear inconsistent.|Medium|S AP AppointmentsScreen:16–29|
|U13|V appointments|Look for older dates. Two horizontal strips hide indicators. Additional dates follow 31 days in snapshot order.|Older entries take scrolling and lack predictable chronology.|Medium|S AP AppointmentsScreen:17–27, Controls:38–42|
|U14|V today|Open accepted today after start. Home still counts it, list moves it to «مضى وقتها», compact card has no completion button.|Same visit appears in different groups and takes an extra press.|Medium|S AP schedule:73–90, AppointmentCard:80–94|
|U15|V appointment|View while restricted, revoked or restriction lookup failed. Accept and complete are filtered out silently.|Cannot distinguish blocked actions from a time or connectivity issue.|Medium|S/E AP useAppointments:63–73, AppointmentCard:14–21|
|U16|B SOS|Offer then dismiss. Nearby list has no sent filter. Closed unselected reports disappear.|Unable to systematically track open offers or distinguish nonselection from closure.|High|S SOS NearbyEmergencies:28–60, RescueOffers:77–122, NAV|
|U17|B SOS confirmation|Selected helper must find RescueInbox in Account. No related notification route. Missing parent hides vote.|Important confirmation may go unseen.|Medium|S SOS Confirmations:69–84, ACC AccountScreen:91–99|
|U18|R Home / MyCases|Home defaults SOS, MyCases defaults danger. Both use similar category controls.|Switching context changes the default activity.|Medium|S RH Screens:29–40,55–88|
|U19|R danger|Accept and acknowledge alert. Details close to discovery. Navigate through «حالاتي» and job row to reach map or contact.|Extra navigation during urgent response.|Medium|S RC Danger:123–128,150–155|
|U20|R history|Compare «حالات ناجحة», «المكتملة», «مغلق» and «المتروكة». All resolved count as completed, only safe counts successful.|Different totals lack visible definitions.|Medium|S RH Screens:60–85, RC cases:4–9,result|
|U21|R SOS history|Open two unrated receipts. Both show «مساعدة مؤكدة · دون تقييم» without date or report. Baseline can add to Home only.|Cannot identify a particular rescue or reconcile counts.|Medium|S RH Receipts, SOS reliability helperSummary|
|U22|R approval|Approved subset is explicit in R4, absent from R1 discovery. Valid subset but no matches gives generic empty text.|Unclear whether a category was approved or has no reports.|Medium|S RH Profile:25–26, RC Danger:181–187|
|U23|B Account|Use immediate consent switch, settings modal switch and Community header. Modal requires save, inline control writes directly.|Same preference has different persistence behavior.|Low|S COM CommunitySettings:25–56, CommunityContactSettingsModal:55–80|
|U24|B forms and dates|Compare standalone V4, VetPage phone inputs, HH:mm, booking ص/م and SOS device dates.|Mixed direction and time conventions can impede comparison away from Amman. Actual clipping unverified.|Low|S/D UI FormInput:9–18, VF TimePicker, AP schedule:15–20, SOS rescueOffers:54–66|
|A01|V community contact|Enable community contact with a different number from clinic. Author sheet uses clinic phone or hides button if no clinic. Opted-in communityContacts remains readable to signed-in users by UID.|An independently entered number can be shared beyond what the vet sees through the author sheet. Consent is required.|High|S/L COM CommunityPostCard:212–235, communityService:115–139, rules validPublicCommunityContact,1664–1684|
|A02|R assignment|Resolve an assigned report. Its assignmentId remains. Reporter single-get relies on that link even after closing or hiding, while contact action is suppressed.|Reporter retains access to assignment phone and notes beyond active contact UI. Previous released job loses the link.|Medium|S/L RC cases:finish, Danger:96–120, rules 1793–1800,1830–1864|
|A03|B SOS identity|Review helperName on offer creation. Rules bind helper ID and role but only constrain optional display name by type and length. Owner card displays supplied value.|Display-name authenticity is weaker than community identity validation. Role and ownership checks remain.|Medium|S/L SOS RescueOffers:22–34, rules 932–969,1468–1477|
|A04|V directory|Compare v2 query to direct get. List trusts the marker, get rebinds eligibility. Privileged out-of-band writes would need to maintain the same invariant.|Malformed privileged v2 data could expose stale public fields. No such record observed or client publication bypass established.|Medium|S/E/L VM directory:7–60, rules 572–623|

**Scope closure.** This document records observations for product review. No changes to application behavior, production records, security rules, statistics, publishers, navigation or infrastructure were made.

