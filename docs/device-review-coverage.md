# RIFQ signed-in screen review

The local baseline is `44edc75` on `device-review-base`. Phase 2 builds on `afd527b`. This inventory records implementation coverage. Device checks remain separate below.

## Shared presentation

The existing Home palette, gradient and Arabic fonts carry through the signed-in theme. Long lists use translucent card fills and a single atmospheric background. The tab bar retains the existing frosted surface. SageScroll fades a background layer while leaving text opaque and respects reduced motion. MetricStrip adapts to narrow screens and large type. SearchField provides a shared RTL search input. PersonalTabs maps each professional and administrative destination to the existing icon set. The role navigators keep their own screens and events.

Common updates cover buttons, filter chips, text and numeric inputs, card spacing, badges, empty states, feedback and retry, photo selection, keyboard-aware forms, sheet panels, map controls and the red logout action. Native alerts and system permission, camera, gallery and map interfaces retain platform styling.

## Veterinarian

| Screen or flow | Presentation |
| --- | --- |
| Home | Profile shortcut and RIFQ wordmark, appointment summary, today’s appointments, pending requests and nearby emergencies. No greeting or clinic name in the header. |
| Appointment management and history | Scrollable day and status filters, elevated appointment cards, time above date, wrapping status and participant actions. |
| Appointment details | Shared time and status layout, pet snapshot, notes, WhatsApp, map and available decision controls. |
| Clinic management | Cover photo, clinic summary, map and readable address, workdays, hours, services and contact details. |
| Clinic editor | Grouped schedule and service fields, time selection dialog, custom services, photo and map picker. |
| Authenticated verification | Status block, license fields, validation and review or resubmission states. |
| Nearby emergencies and detail | Right-side photo, urgency cues and the shared SOS detail and assistance flow. |
| Account and community | Shared profile, clinic and verification links, contact settings, rescue inbox, feed and dialogs. |

## Rescuer

| Screen or flow | Presentation |
| --- | --- |
| Home | Verification state, assigned work and completed help, reliability, case shortcut, SOS and specialty-filtered dangerous reports. |
| Report discovery and details | Animal and status hierarchy, approximate distance, privacy notice, acceptance, authorized map and contact actions. |
| My Cases | Assigned, completed and released work, history and SOS receipts. Management stays on Home. |
| Assignment management | Outcome choices, notes, release reason and destructive confirmation. |
| Professional application and qualifications | Shared form controls, specialty choices, evidence, approval state and corrections. |
| Account, emergencies and community | Shared profile and privacy settings, verification, nearby SOS and community flows. |

## Administrator

| Screen or flow | Presentation |
| --- | --- |
| Home | Management rows with icons, moderation, users, stores, clinics, decision history and existing assistant placeholder. |
| Statistics | Background fade, responsive metric rows, wrapped filters and stacked custom dates on narrow displays. Existing chart colors, explanations, visibility tracking, counters and calculations remain in place. |
| Verification queue and review | Status chips, application cards, license and qualification details, approved specialties, reason fields and confirmation actions. |
| Users, clinics and member detail | Search, filtering, paging, account state and restriction controls. |
| Moderation and report detail | Existing community and SOS queues, evidence, current content, decisions and history. Dangerous reports remain outside these queues and statistics. |
| Store management | Directory, search, publication filters, add and edit forms, categories, photo, links, status and location selection. |
| Account | Centered identity, decision history, sign-out. |

The physical order from the right is الرئيسية، الإحصائيات، التوثيق، حسابي. Moderation remains accessible through Home.

## Personal

| Screen or flow | Presentation |
| --- | --- |
| Home | Approved composition retained, softer scroll fade and scrollable bottom clearance for the paw. Carousel, avatar, assistant and impact access retained. |
| Community impact | Continuous background, back control, Amman publication cutoff and separate chart coverage messages. Four original chart chapters retained. |
| Lost and Found | RTL segments, search, filters, photo cards, My Reports, lost and found creation, pet selection, manual fields, details, editing and closure confirmations. |
| Adoption and care | Listings, My Listings, requests sent and received, listing-specific requests, detail, animal entry, editing and confirmation controls share RTL layouts and surfaces. |
| Clinics and booking | Search, service filters, nearest-first order with valid coordinates, readable locations, detail, monthly calendar, live disabled reservations, optional pets and WhatsApp help. |
| My appointments | Status filters, appointment cards, details and actions share the professional appointment components. |
| Pet stores | Search, categories, proximity, imagery, detail, hours and contact actions. |
| Pets and health | Right-first account strip, My Pets, add, edit, delete confirmation, details, records, reminders, date picker and health dialogs. |
| Emergency and dangerous reports | Shared safety block, photo, location, contact, description, loading and retry. Dangerous reports retain 911, separate validation and private detail writes. Both histories remain under حسابي ← بلاغاتي. |
| SOS details and help | Report detail, offer selection, helper information, contact, reporting, closure, ratings and confirmations. |
| Community | Feed, My Posts, post detail actions, compose and edit, image selection, comments, reporting, deletion and contact settings. |
| Assistant | Sage chat panel, messages, suggestions and input. The existing local preview and animated animals are preserved. |
| Account | Avatar, profile editing, personal impact, account actions, pets, reliability, WhatsApp settings and logout. |

## Boundaries and verification

Splash, login, account choice, registration and password recovery are excluded. The personal Home composition, authentication, Firebase configuration, rules, publisher, calculations, transactions and role permissions were preserved. No new destinations or production records were created.

The device review found a run-time Metro request for expo-file-system after JPEG encoding. The shared service now imports File statically. It checks the original format, size, dimensions and common camera metadata signatures before fallback. Successful uploads keep imageUrl and imagePublicId. The browser encoder check used the installed Expo web encoder and intercepted the upload. Actual iOS encoding and Cloudinary delivery still require a device check.

See [the publication checks](device-review-impact.md) for the production dependency. No production readback or publisher execution was performed.

Isolated Chrome checks at 320, 375 and 430 CSS pixels exercised admin Home, statistics shell, review and account, Add Pet, Assistant, rescue choices, appointment information and adoption search. The harness isolated data, navigation, native safe areas and graphics. It checked page width, render errors and physical admin tab order. Separate checks exercised calendar navigation, Arabic label alignment and empty report validation. These checks do not establish native font metrics, map or keyboard behavior, live charts or authenticated production behavior.

## Physical iPhone checklist

1. Check safe areas, Arabic alignment, large text, reduced motion and the final Home row above the paw.
2. Browse each account’s tabs. Verify the four admin tabs from the right, moderation access and scrolling through the charts.
3. Open both report forms. Check the photo preview, location sheet, 911 visibility and history access. Test failed upload and retry only in an isolated environment.
4. Check clinic location denied and granted, month navigation, booked slots, optional pet deselection and the WhatsApp keyboard.
5. Open account editing, pet health dates, community comments, verification and case management. Check bottom actions with the keyboard open.
6. Compare the impact cutoff with the most recent successful authorized publication. Avoid creating records or confirming outcomes for testing in production.

Run from the experimental directory with `npx expo start --go --clear`.
