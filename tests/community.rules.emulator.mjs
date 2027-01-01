import { watchFeed } from "../src/features/community/services/communityFeed.js";
import test, { after, before } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { initializeApp, deleteApp } from "firebase/app";
import { connectFirestoreEmulator, getFirestore, setLogLevel } from "firebase/firestore";
import { removePost, saveContact, setLike, submitReport } from "../src/features/community/services/communityWrites.js";
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  serverTimestamp,
  setDoc,
  updateDoc,
} from "firebase/firestore";

const host = process.env.FIRESTORE_EMULATOR_HOST;
assert.match(host ?? "", /^127\.0\.0\.1:\d+$/, "Local demo emulator only");
setLogLevel("silent");
const apps = [];
const run = randomUUID();
const assertFails = promise => assert.rejects(promise, { code: "permission-denied" });
const assertSucceeds = promise => promise;
function client(token) {
  const app = initializeApp({ projectId: "demo-rifq" }, randomUUID());
  apps.push(app);
  const db = getFirestore(app);
  connectFirestoreEmulator(db, "127.0.0.1", Number(host.split(":")[1]), token ? { mockUserToken: token } : {});
  return { firestore: () => db };
}
const admin = client("owner");
const alice = client({ sub: "alice", email: "alice@example.com" });
const bob = client({ sub: "bob", email: "bob@example.com" });
const anonymous = client();
after(() => Promise.all(apps.map(app => deleteApp(app))));

function profile(uid, name) {
  return {
    uid,
    name,
    email: `${uid}@example.com`,
    accountType: "personal",
    specialty: null,
    verificationStatus: "not_required",
    createdAt: new Date("2025-01-01T00:00:00.000Z"),
    updatedAt: new Date("2025-01-01T00:00:00.000Z"),
  };
}

function postData(overrides = {}) {
  return {
    authorId: "alice",
    authorName: "ليلى",
    authorPhotoUrl: null,
    text: "منشور من مجتمع رفق",
    images: [],
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
    ...overrides,
  };
}

async function createPost(context, id, data = postData()) {
  await assertSucceeds(setDoc(doc(context.firestore(), "communityPosts", id), data));
}

function nextSnapshot(reference, matches) {
  return new Promise((resolve, reject) => {
    let unsubscribe = () => {};
    const timeout = setTimeout(() => {
      unsubscribe();
      reject(new Error("Timed out waiting for the Firestore update."));
    }, 5000);
    unsubscribe = onSnapshot(reference, snapshot => {
      if (!matches(snapshot)) return;
      clearTimeout(timeout);
      unsubscribe();
      resolve(snapshot);
    }, error => {
      clearTimeout(timeout);
      unsubscribe();
      reject(error);
    });
  });
}

before(async () => {
    const database = admin.firestore();
    await deleteDoc(doc(database, "communityVisibility", "alice"));
    await deleteDoc(doc(database, "communityContacts", "alice"));
    await setDoc(doc(database, "users", "alice"), profile("alice", "ليلى"));
    await setDoc(doc(database, "users", "bob"), profile("bob", "سامي"));
    await setDoc(doc(database, "communityContacts", "legacy-contact"), {
      uid: "legacy-contact",
      whatsappNumber: "+962791234567",
      allowWhatsApp: true,
      updatedAt: new Date("2025-01-01T00:00:00.000Z"),
      privateEmail: "private@example.com",
    });
});

test("posts are authenticated, profile-bound, and owner-managed", async () => {
  await createPost(alice, `owner-post-${run}`,postData({authorRole:"personal"}));
  await assertFails(createPost(alice,`fake-role-${run}`,postData({authorRole:"veterinarian"})));
  await assertSucceeds(getDoc(doc(bob.firestore(), "communityPosts", `owner-post-${run}`)));
  await assertFails(getDoc(doc(anonymous.firestore(), "communityPosts", `owner-post-${run}`)));
  await assertFails(getDoc(doc(bob.firestore(), "users", "alice")));

  await assertFails(setDoc(doc(bob.firestore(), "communityPosts", "forged-post"), postData({
    authorId: "alice",
    authorName: "ليلى",
  })));
  await assertFails(setDoc(doc(bob.firestore(), "communityPosts", "spoofed-name"), postData({
    authorId: "bob",
    authorName: "ليلى",
  })));
  await assertFails(updateDoc(doc(bob.firestore(), "communityPosts", `owner-post-${run}`), { text: "تعديل غير مصرح" }));
  await assertFails(deleteDoc(doc(bob.firestore(), "communityPosts", `owner-post-${run}`)));
  await assertFails(updateDoc(doc(alice.firestore(), "communityPosts", `owner-post-${run}`), {
    likesCount: 999,
    updatedAt: serverTimestamp(),
  }));
  await assertSucceeds(updateDoc(doc(alice.firestore(), "communityPosts", `owner-post-${run}`), {
    text: "تعديل من صاحبة المنشور",
    updatedAt: serverTimestamp(),
  }));
  await removePost(alice.firestore(), `owner-post-${run}`);
});

test("image-only posts work and images are limited to five approved Cloudinary assets", async () => {
  const image = index => ({
    imageUrl: `https://res.cloudinary.com/cavu5idb/image/upload/community/photo-${index}.jpg`,
    imagePublicId: `community/photo-${index}`,
  });
  await createPost(alice, `image-only-${run}`, { ...postData(), text: "", images: [image(1)] });
  await createPost(alice, `five-images-${run}`, { ...postData(), images: [1, 2, 3, 4, 5].map(image) });
  await assertFails(setDoc(doc(alice.firestore(), "communityPosts", "six-images"), postData({
    images: [1, 2, 3, 4, 5, 6].map(image),
  })));
  await assertFails(setDoc(doc(alice.firestore(), "communityPosts", "foreign-image"), postData({
    images: [{ imageUrl: "https://example.org/photo.jpg", imagePublicId: "photo" }],
  })));
  await assertFails(setDoc(doc(alice.firestore(), "communityPosts", "missing-public-id"), postData({
    images: [{ imageUrl: image(7).imageUrl, imagePublicId: null }],
  })));
  await assertFails(setDoc(doc(alice.firestore(), "communityPosts", "empty-post"), postData({
    text: "  ",
  })));
});

test("likes are unique per UID and cannot be forged or deleted by another account", async () => {
  await createPost(alice, `liked-post-${run}`);
  const bobLike = doc(bob.firestore(), "communityPosts", `liked-post-${run}`, "likes", "bob");
  const aliceLikes = nextSnapshot(
    collection(alice.firestore(), "communityPosts", `liked-post-${run}`, "likes"),
    snapshot => snapshot.size === 1
  );
  await assertSucceeds(setDoc(bobLike, { userId: "bob", createdAt: serverTimestamp() }));
  const visibleLikes = await aliceLikes;
  assert.equal(visibleLikes.size, 1);

  await assertFails(setDoc(doc(bob.firestore(), "communityPosts", `liked-post-${run}`, "likes", "alice"), {
    userId: "alice",
    createdAt: serverTimestamp(),
  }));
  await assertFails(setDoc(bobLike, { userId: "alice", createdAt: serverTimestamp() }));
  await assertFails(deleteDoc(doc(alice.firestore(), "communityPosts", `liked-post-${run}`, "likes", "bob")));
  await assertFails(setDoc(doc(bob.firestore(), "communityPosts", `liked-post-${run}`, "likes", "bob"), {
    userId: "bob",
    createdAt: serverTimestamp(),
  }));
  await assertSucceeds(deleteDoc(doc(bob.firestore(), "communityPosts", `liked-post-${run}`, "likes", "bob")));
});

test("comments are profile-bound, readable in real time, and removable only by their author", async () => {
  await createPost(alice, `commented-post-${run}`);
  const bobComment = doc(bob.firestore(), "communityPosts", `commented-post-${run}`, "comments", "bob-comment");
  const aliceComments = nextSnapshot(
    collection(alice.firestore(), "communityPosts", `commented-post-${run}`, "comments"),
    snapshot => snapshot.size === 1
  );
  await assertSucceeds(setDoc(bobComment, {
    authorId: "bob",
    authorName: "سامي",
    text: "تعليق مفيد",
    createdAt: serverTimestamp(),
  }));
  const visibleComments = await aliceComments;
  assert.equal(visibleComments.size, 1);

  await assertFails(setDoc(doc(bob.firestore(), "communityPosts", `commented-post-${run}`, "comments", "forged"), {
    authorId: "alice",
    authorName: "ليلى",
    text: "انتحال هوية",
    createdAt: serverTimestamp(),
  }));
  await assertFails(setDoc(doc(bob.firestore(), "communityPosts", `commented-post-${run}`, "comments", "spoofed-name"), {
    authorId: "bob",
    authorName: "ليلى",
    text: "اسم مزيف",
    createdAt: serverTimestamp(),
  }));
  await assertFails(deleteDoc(doc(alice.firestore(), "communityPosts", `commented-post-${run}`, "comments", "bob-comment")));
  await assertSucceeds(deleteDoc(bobComment));
});

test("WhatsApp contact is private by default and inaccessible after opt-out", async () => {
  const contact = doc(alice.firestore(), "communityContacts", "alice");
  await assertFails(getDoc(doc(bob.firestore(), "communityContacts", "alice")));
  await assertFails(setDoc(doc(alice.firestore(), "communityPosts", "duplicated-phone"), postData({
    whatsappNumber: "+962791234567",
  })));
  await assertSucceeds(saveContact(alice.firestore(), "alice", {
    whatsappNumber: "+962791234567",
    allowWhatsApp: true,
    updatedAt: serverTimestamp(),
  }));
  await assertSucceeds(getDoc(doc(bob.firestore(), "communityContacts", "alice")));
  await assertFails(getDocs(collection(bob.firestore(), "communityContacts")));
  await assertFails(getDoc(doc(bob.firestore(), "communityContacts", "legacy-contact")));

  await saveContact(alice.firestore(), "alice", { whatsappNumber: "+962791234567", allowWhatsApp: false });
  const ownerContact = await assertSucceeds(getDoc(contact));
  assert.equal(ownerContact.data().allowWhatsApp, false);
  await assertFails(getDoc(doc(bob.firestore(), "communityContacts", "alice")));
  await assertFails(updateDoc(doc(bob.firestore(), "communityContacts", "alice"), {
    allowWhatsApp: true,
    updatedAt: serverTimestamp(),
  }));
  await assertFails(setDoc(doc(alice.firestore(), "communityContacts", "bad-contact"), {
    uid: "bad-contact",
    whatsappNumber: "123",
    allowWhatsApp: true,
    updatedAt: serverTimestamp(),
  }));
});

test("reports are pending, private to the reporter, and create-only once per post", async () => {
  await createPost(alice, `reported-post-${run}`);
  const bobReport = doc(bob.firestore(), "communityPosts", `reported-post-${run}`, "reports", "bob");
  await assertSucceeds(setDoc(bobReport, {
    reporterId: "bob",
    reason: "إساءة للحيوانات",
    explanation: "",
    status: "pending",
    createdAt: serverTimestamp(),
  }));
  await assertSucceeds(getDoc(bobReport));
  await assertFails(getDoc(doc(alice.firestore(), "communityPosts", `reported-post-${run}`, "reports", "bob")));
  await assertFails(setDoc(bobReport, {
    reporterId: "bob",
    reason: "معلومات مضللة",
    explanation: "",
    status: "pending",
    createdAt: serverTimestamp(),
  }));
  await assertFails(updateDoc(bobReport, { status: "approved" }));
  await assertFails(setDoc(doc(bob.firestore(), "communityPosts", `reported-post-${run}`, "reports", "another-id"), {
    reporterId: "bob",
    reason: "سبب غير معتمد",
    explanation: "",
    status: "pending",
    createdAt: serverTimestamp(),
  }));
});

test("deleting a post blocks client access to all child records", async () => {
  await createPost(alice, `deleted-parent-${run}`);
  const likes = collection(bob.firestore(), "communityPosts", `deleted-parent-${run}`, "likes");
  const comments = collection(bob.firestore(), "communityPosts", `deleted-parent-${run}`, "comments");
  const reports = collection(bob.firestore(), "communityPosts", `deleted-parent-${run}`, "reports");
  const like = doc(likes, "bob");
  const comment = doc(comments, "bob-comment");
  const report = doc(reports, "bob");

  await assertSucceeds(setDoc(like, { userId: "bob", createdAt: serverTimestamp() }));
  await assertSucceeds(setDoc(comment, {
    authorId: "bob",
    authorName: "سامي",
    text: "تعليق",
    createdAt: serverTimestamp(),
  }));
  await assertSucceeds(setDoc(report, {
    reporterId: "bob",
    reason: "محتوى غير مناسب",
    explanation: "",
    status: "pending",
    createdAt: serverTimestamp(),
  }));
  await assertSucceeds(getDoc(report));
  await removePost(alice.firestore(), `deleted-parent-${run}`);

  await assertFails(setDoc(doc(alice.firestore(), "communityPosts", `deleted-parent-${run}`), postData()));
  const deletedPost = await assertSucceeds(getDoc(doc(alice.firestore(), "communityPosts", `deleted-parent-${run}`)));
  assert.equal(deletedPost.exists(), false);
  await assertFails(getDoc(like));
  await assertFails(getDocs(likes));
  await assertFails(getDoc(comment));
  await assertFails(getDocs(comments));
  await assertFails(getDoc(report));
  await assertFails(setDoc(doc(bob.firestore(), "communityPosts", `deleted-parent-${run}`, "reports", "bob-2"), {
    reporterId: "bob",
    reason: "معلومات مضللة",
    explanation: "",
    status: "pending",
    createdAt: serverTimestamp(),
  }));

  let privilegedRecordCounts;
  {
    const database = admin.firestore();
    const [storedLikes, storedComments, storedReports] = await Promise.all([
      getDocs(collection(database, "communityPosts", `deleted-parent-${run}`, "likes")),
      getDocs(collection(database, "communityPosts", `deleted-parent-${run}`, "comments")),
      getDocs(collection(database, "communityPosts", `deleted-parent-${run}`, "reports")),
    ]);
    privilegedRecordCounts = [storedLikes.size, storedComments.size, storedReports.size];
  }
  assert.deepEqual(privilegedRecordCounts, [1, 1, 1]);
});

test("badge and avatar require real profile and Auth claims, even when editing", async () => {
  const id = randomUUID();
  const ref = doc(alice.firestore(), "communityPosts", id);
  await assertFails(setDoc(ref, postData({ authorVerified: true })));
  await assertFails(setDoc(ref, postData({ authorPhotoUrl: "https://example.org/fake.jpg" })));
  await createPost(alice, id);
  await assertFails(updateDoc(ref, { authorVerified: true, updatedAt: serverTimestamp() }));
  await assertFails(updateDoc(ref, { commentsCount: 1, updatedAt: serverTimestamp() }));
  await assertFails(deleteDoc(ref));
  const uid = randomUUID();
  const picture = "https://example.org/v.jpg";
  const vet = client({ sub: uid, picture });
  await setDoc(doc(admin.firestore(), "users", uid), {
    ...profile(uid, "طبيب"), accountType: "professional", specialty: "veterinarian", verificationStatus: "verified",
  });
  await createPost(vet, randomUUID(), postData({ authorId: uid, authorName: "طبيب", authorPhotoUrl: picture, authorVerified: true }));
  await assertFails(getDoc(doc(bob.firestore(), "verificationRequests", uid)));
  await assertFails(getDoc(doc(bob.firestore(), "users", uid)));
});

test("only a comment owner can edit text and no one can rewrite identity, time or badge", async () => {
  const id = randomUUID();
  await createPost(alice, id);
  const ref = doc(bob.firestore(), "communityPosts", id, "comments", "one");
  const other = doc(alice.firestore(), ref.path);
  const comment = { authorId: "bob", authorName: "سامي", text: "hello", createdAt: serverTimestamp() };
  await assertFails(setDoc(ref, { ...comment, authorVerified: true }));
  await setDoc(ref, comment);
  const edit = { text: "تعديل", updatedAt: serverTimestamp() };
  await assertFails(updateDoc(other, edit));
  for (const fields of [{ text: "   " }, { authorId: "alice" }, { createdAt: serverTimestamp() }, { authorVerified: true }]) {
    await assertFails(updateDoc(ref, { ...edit, ...fields }));
  }
  await updateDoc(ref, edit);
  assert.equal((await getDoc(other)).data().text, edit.text);
});

test("simultaneous likes are idempotent and duplicate reports have a single winner", async () => {
  const id = randomUUID();
  await createPost(alice, id);
  const a = alice.firestore(), b = bob.firestore(), b2 = client({ sub: "bob" }).firestore();
  await Promise.all([setLike(a, "alice", id, true), setLike(b, "bob", id, true), setLike(b2, "bob", id, true)]);
  const likes = collection(a, "communityPosts", id, "likes");
  assert.equal((await getDocs(likes)).size, 2);
  await Promise.all([setLike(b, "bob", id, false), setLike(b2, "bob", id, false)]);
  assert.equal((await getDocs(likes)).size, 1);
  const report = { reason: "أخرى", explanation: "" };
  const outcomes = await Promise.allSettled([b, b2].map(db => submitReport(db, "bob", id, report)));
  assert.equal(outcomes.filter(r => r.status === "fulfilled").length, 1);
  assert.equal((await getDoc(doc(b, "communityPosts", id, "reports", "bob"))).data().status, "pending");
  await assertFails(submitReport(a, "alice", id, report));
});

test("live consent exposes no number in the visibility flag and fails closed on unpaired writes", async () => {
  const a = alice.firestore(), b = bob.firestore();
  const visibility = doc(b, "communityVisibility", "alice");
  const phone = { whatsappNumber: "+962791234567" };
  await saveContact(a, "alice", { ...phone, allowWhatsApp: false });
  await assertFails(setDoc(doc(a, visibility.path), { enabled: true }));
  await assertFails(setDoc(visibility, { enabled: true }));
  await assertFails(saveContact(a, "alice", { whatsappNumber: "+962123456789", allowWhatsApp: true }));
  const enabled = nextSnapshot(visibility, snap => snap.data()?.enabled === true);
  await saveContact(a, "alice", { ...phone, allowWhatsApp: true });
  assert.deepEqual((await enabled).data(), { enabled: true });
  await assertFails(setDoc(doc(a, visibility.path), { enabled: true, ...phone }));
  await assertFails(getDoc(doc(anonymous.firestore(), visibility.path)));
  await saveContact(a, "alice", { whatsappNumber: null, allowWhatsApp: false });
  await assertFails(getDoc(doc(b, "communityContacts", "alice")));
});

test("live feed pagination survives a new post and a deletion at the first boundary", async () => {
  const ids = Array.from({ length: 5 }, () => randomUUID());
  for (const id of ids) await createPost(alice, id);
  const a = alice.firestore(), b = bob.firestore();
  let resolvePage, rejectPage, feed;
  function waitFor(expected, action) {
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error("Timed out waiting for feed")), 6000);
      resolvePage = rows => {
        if (rows.map(r => r.id).join() !== expected.join()) return;
        clearTimeout(timer);
        resolve();
      };
      rejectPage = error => { clearTimeout(timer); reject(error); };
      Promise.resolve(action()).catch(rejectPage);
    });
  }
  try {
    await waitFor([ids[4],ids[3]], () => {
      feed = watchFeed(b, rows => resolvePage(rows), error => rejectPage(error), 2);
    });
    const next = randomUUID();
    await waitFor([ids[4],ids[3],ids[2],ids[1]], () => feed.more());
    await waitFor([next,ids[4],ids[3],ids[2]], () => createPost(alice, next));
    await waitFor([next,ids[3],ids[2],ids[1]], () => removePost(a, ids[4]));
  } finally {
    feed?.stop();
  }
});

test("my posts paginates past newer posts by other authors and tracks changes", async () => {
  const ids = [randomUUID(), randomUUID(), randomUUID()];
  for (const id of ids) await createPost(alice, id);
  for (let i = 0; i < 3; i++) {
    await createPost(bob, randomUUID(), postData({ authorId: "bob", authorName: "سامي" }));
  }
  let feed;
  const a = alice.firestore();
  try {
    await new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error("Filtered feed timeout")), 6000);
      let page = 0;
      feed = watchFeed(a, (rows, more) => {
        try {
          assert.ok(rows.every(row => row.authorId === "alice"));
          if (!page++) {
            assert.equal(more, true);
            assert.deepEqual(rows.map(row => row.id), [ids[2], ids[1]]);
            feed.more();
          } else if (page === 2) {
            assert.deepEqual(rows.slice(0, 3).map(row => row.id), [...ids].reverse());
            removePost(a, ids[2]).catch(reject);
          } else if (rows[0]?.id === ids[1]) {
            clearTimeout(timer);
            resolve();
          }
        } catch (error) { clearTimeout(timer); reject(error); }
      }, reject, 2, "alice");
    });
  } finally { feed?.stop(); }
});
