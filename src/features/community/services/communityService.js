import {completeListing} from "../../veterinarian/utils/clinic";
import { checkPublishing } from "../../admin/services/checkPublishing";
import { watchFeed } from "./communityFeed";
import { removePost, saveContact, setLike, submitReport } from "./communityWrites";
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocFromServer,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
} from "firebase/firestore";
import { auth, db } from "../../../config/firebase";
import { resolveImageForSave } from "../../../shared/services/cloudinaryImageService";
import { normalizeWhatsAppNumber } from "../../sos/utils/whatsappNumber";
import { whatsappContactUrl } from "../../lostFound/utils/lostFound";
import {
  prepareCommunityComment,
  prepareCommunityContact,
  prepareCommunityPost,
  prepareCommunityReport,
  uploadedImages,
} from "../utils/community";

const postsRef = collection(db, "communityPosts");

function currentUser() {
  const user = auth.currentUser;
  if (!user) throw new Error("يرجى تسجيل الدخول.");
  return user;
}

async function currentProfile(uid, post=false) {
  const profileSnapshot = await getDocFromServer(doc(db, "users", uid));
  const profile = profileSnapshot.data();
  if (!profileSnapshot.exists() || profile?.uid !== uid || typeof profile.name !== "string") {
    throw new Error("تعذّر تحميل ملف الحساب. حاول تسجيل الدخول مجددًا.");
  }
  const name = profile.name.trim();
  if (!name) throw new Error("أضف اسمًا إلى ملف حسابك قبل النشر.");
  return { ...(post?{authorRole:profile.specialty || "personal"}:{}),authorName: name, authorVerified: profile.accountType === "professional" &&
    profile.verificationStatus === "verified" && !profile.clinicDisabled };
}

async function authorPhotoUrl(user) {
  const { claims } = await user.getIdTokenResult();
  const photoUrl = claims.picture;
  return typeof photoUrl === "string" && photoUrl.length <= 2048 && /^https:\/\/\S+$/i.test(photoUrl)
    ? photoUrl
    : null;
}

function postRef(postId) {
  return doc(postsRef, postId);
}

function childCollection(postId, collectionName) {
  return collection(postRef(postId), collectionName);
}

function mapDocuments(snapshot) {
  return snapshot.docs.map(item => ({ ...item.data(), id: item.id }));
}

export function watchCommunityPosts(onPosts, onError, authorId) {
  return watchFeed(db, onPosts, onError, 12, authorId);
}

export function watchPostLikes(postId, onLikes, onError) {
  const uid = auth.currentUser?.uid;
  return onSnapshot(childCollection(postId, "likes"), snapshot => {
    onLikes({ count: snapshot.size, liked: Boolean(uid && snapshot.docs.some(item => item.id === uid)) });
  }, onError);
}

function orderedComments(postId) {
  return query(childCollection(postId, "comments"), orderBy("createdAt", "desc"));
}

export function watchPostCommentCount(postId, onCount, onError) {
  return onSnapshot(orderedComments(postId), snapshot => {
    onCount({ count: snapshot.size, latest: snapshot.docs[0]?.data() ?? null });
  }, onError);
}

export function watchPostComments(postId, onComments, onError) {
  return onSnapshot(orderedComments(postId), snapshot => onComments(mapDocuments(snapshot)), onError);
}

export function watchCommunityContact(uid, onContact, onError) {
  return onSnapshot(doc(db, "communityContacts", uid), snapshot => {
    if (!snapshot.exists()) {
      onContact({ whatsappNumber: "", allowWhatsApp: false });
      return;
    }
    const data = snapshot.data();
    onContact({
      whatsappNumber: typeof data.whatsappNumber === "string" ? data.whatsappNumber : "",
      allowWhatsApp: data.allowWhatsApp === true,
    });
  }, onError);
}

export function watchPostAuthorContact(uid, onContact, onError) {
  return onSnapshot(doc(db, "communityVisibility", uid), { includeMetadataChanges: true }, snapshot => {
    onContact(!snapshot.metadata.fromCache && snapshot.data()?.enabled === true);
  }, onError);
}

export async function getPostAuthorContact(uid,role) {
  const visible=await getDocFromServer(doc(db,"communityVisibility",uid));
  if(!visible.data()?.enabled) throw new Error("التواصل غير متاح حالياً.");
  if(role==="veterinarian" || !role){
    const clinic=await getDocFromServer(doc(db,"publicClinics",uid));
    if(role==="veterinarian" || clinic.exists()){
      const number=completeListing(clinic.data()) && normalizeWhatsAppNumber(clinic.data().whatsappNumber);
      if(!number) throw new Error("التواصل مع العيادة غير متاح حالياً.");
      return whatsappContactUrl(number);
    }
  }
  let snapshot;
  try {
    snapshot = await getDocFromServer(doc(db, "communityContacts", uid));
  } catch (error) {
    if (error?.code === "permission-denied") {
      throw new Error("أوقف صاحب المنشور استقبال رسائل واتساب.");
    }
    throw error;
  }
  const data = snapshot.data();
  if (!snapshot.exists() || data.allowWhatsApp !== true) {
    throw new Error("أوقف صاحب المنشور استقبال رسائل واتساب.");
  }
  const phone = typeof data.whatsappNumber === "string" ? data.whatsappNumber : "";
  const whatsappNumber = normalizeWhatsAppNumber(phone);
  const url = whatsappNumber && whatsappContactUrl(whatsappNumber);
  if (!url) throw new Error("رقم واتساب الخاص بهذا الحساب غير صالح.");
  return url;
}

export async function saveCommunityContact({ phone, allowWhatsApp }) {
  const user = currentUser();
  const contact = prepareCommunityContact(phone, allowWhatsApp);
  await saveContact(db, user.uid, contact);
}

export async function createCommunityPost(text, images) {
  await checkPublishing();
  const user = currentUser();
  const fields = prepareCommunityPost(text, images);
  const author = await currentProfile(user.uid,true);
  const savedImages = await uploadedImages(fields.images, resolveImageForSave);
  const ref = doc(postsRef);
  await setDoc(ref, {
    authorId: user.uid,
    ...author,
    authorPhotoUrl: await authorPhotoUrl(user),
    text: fields.text,
    images: savedImages,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
}

export async function updateCommunityPost(postId, text, images) {
  await checkPublishing();
  const user = currentUser();
  const fields = prepareCommunityPost(text, images);
  const ref = postRef(postId);
  const snapshot = await getDocFromServer(ref);
  if (!snapshot.exists() || snapshot.data().authorId !== user.uid) {
    throw new Error("لا يمكنك تعديل هذا المنشور.");
  }
  const author = await currentProfile(user.uid,true);
  const savedImages = await uploadedImages(fields.images, resolveImageForSave);
  await updateDoc(ref, {
    ...author,
    authorPhotoUrl: await authorPhotoUrl(user),
    text: fields.text,
    images: savedImages,
    updatedAt: serverTimestamp(),
  });
}

export async function deleteCommunityPost(postId) {
  const user = currentUser();
  const ref = postRef(postId);
  const snapshot = await getDocFromServer(ref);
  if (!snapshot.exists() || snapshot.data().authorId !== user.uid) {
    throw new Error("لا يمكنك حذف هذا المنشور.");
  }
  await removePost(db, postId);
}

export async function setCommunityLike(postId, liked) {
  if (liked) await checkPublishing();
  return setLike(db, currentUser().uid, postId, liked);
}

export async function addCommunityComment(postId, text) {
  await checkPublishing();
  const user = currentUser();
  const comment = prepareCommunityComment(text);
  const author = await currentProfile(user.uid);
  await addDoc(childCollection(postId, "comments"), {
    authorId: user.uid,
    ...author,
    text: comment,
    createdAt: serverTimestamp(),
  });
}

export async function updateCommunityComment(postId, commentId, text) {
  await checkPublishing();
  currentUser();
  await updateDoc(doc(childCollection(postId, "comments"), commentId), {
    text: prepareCommunityComment(text), updatedAt: serverTimestamp(),
  });
}

export async function deleteCommunityComment(postId, commentId) {
  const user = currentUser();
  const ref = doc(childCollection(postId, "comments"), commentId);
  const snapshot = await getDocFromServer(ref);
  if (!snapshot.exists() || snapshot.data().authorId !== user.uid) {
    throw new Error("لا يمكنك حذف هذا التعليق.");
  }
  await deleteDoc(ref);
}

export async function getCommunityReport(postId) {
  const user = currentUser();
  const snapshot = await getDocFromServer(doc(childCollection(postId, "reports"), user.uid));
  return snapshot.exists();
}

export async function reportCommunityPost(postId, reason, explanation) {
  await checkPublishing();
  return submitReport(db, currentUser().uid, postId, prepareCommunityReport(reason, explanation));
}
