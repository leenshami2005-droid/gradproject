import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const source = path => readFileSync(new URL("../src/" + path + ".js", import.meta.url), "utf8");

test("account owns the community preference, author contact stays in the feed", () => {
  const feed = source("features/community/screens/CommunityPostsView");
  assert.doesNotMatch(feed, /CommunityContactSettingsModal|settingsVisible|>التواصل</);
  assert.match(feed, /onContact=\{contactAuthor\}/);
  assert.match(source("features/community/components/CommunityPostCard"), /تواصل عبر واتساب/);
  assert.match(source("features/account/components/AccountView"), /CommunitySettings uid=\{profile.uid\} Entry=\{Option\}/);
  const form = source("features/community/components/CommunityContactSettingsModal");
  assert.ok(form.includes("اسمح للمستخدمين بالتواصل معك عبر واتساب العيادة من المنشورات."));
  assert.equal(form.match(/<Switch\b/g)?.length, 1);
  assert.equal(form.match(/<Button\b/g)?.length, 1);
});

test("admin review gates permission, preference and directory display on publication eligibility", () => {
  const details = source("features/admin/screens/AdminDetails");
  assert.match(details, /حالة التوثيق · \{statusLabels\[p.verificationStatus\]/);
  const approval = details.slice(details.indexOf("{state.canPublish ?"), details.indexOf("</> : <Copy style={styles.muted}>{state.eligible"));
  assert.match(approval, /سماح الإدارة بالظهور · \{state.allowed/);
  assert.match(approval, /رغبة الطبيب في الظهور · \{state.shown/);
  assert.match(approval, /الظهور الفعلي في دليل العيادات · \{state.visible/);
  assert.ok(details.includes("يتطلب ظهور العيادة استكمال البيانات وتوثيق الحساب"));
});

test("both clinic actions inherit the same card-wide SectionAction dimensions", () => {
  const screen = source("features/veterinarian/screens/ClinicManagementScreen");
  const buttons = screen.match(/<SectionAction\b[^\n]+/g);
  assert.equal(buttons.length, 2);
  for (const button of buttons) assert.doesNotMatch(button, /style=/);
});
