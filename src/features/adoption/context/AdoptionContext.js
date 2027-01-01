import { checkPublishing } from "../../admin/services/checkPublishing";
import {
  addDoc, collection, doc, getDocsFromServer, onSnapshot, query, runTransaction, serverTimestamp, where,
} from "firebase/firestore";
import { auth, db } from "../../../config/firebase";
import createDataContext from "../../../shared/context/createDataContext";
import { canApply, canDecide, canManage, listingFields, requestFields } from "../utils/adoption";

const listings = collection(db, "adoptionListings");
const requests = collection(db, "adoptionRequests");
const loading = { items: [], loading: true };

function reducer(state, action) {
  switch (action.type) {
    case "loading":
      return { ...state, [action.feed]: loading };
    case "loaded":
      return { ...state, [action.feed]: { items: action.items } };
    case "failed":
      return { ...state, [action.feed]: { items: [], error: true } };
    case "details":
      return { ...state, details: action.details };
    default:
      return state;
  }
}

function currentUid() {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error("يرجى تسجيل الدخول.");
  return uid;
}

const watchFeed = dispatch => (feed = "public") => {
  const uid = auth.currentUser?.uid;
  const failed = () => dispatch({ type: "failed", feed });
  if (!uid) {
    failed();
    return;
  }
  let source;
  switch (feed) {
    case "mine":
      source = query(listings, where("ownerId", "==", uid));
      break;
    case "sent":
      source = query(requests, where("applicantId", "==", uid));
      break;
    case "received":
      source = query(requests, where("ownerId", "==", uid));
      break;
    default:
      source = query(listings, where("status", "==", "available"));
  }
  dispatch({ type: "loading", feed });
  return onSnapshot(source, snapshot => {
    const docs = snapshot.docs;
    docs.sort((a, b) => (b.get("createdAt")?.toMillis() ?? 0) - (a.get("createdAt")?.toMillis() ?? 0));
    const items = docs.map(item => ({ ...item.data(), id: item.id }));
    dispatch({ type: "loaded", feed, items });
  }, failed);
};

const watchListing = dispatch => id => {
  dispatch({ type: "details", details: { id, loading: true } });
  const stop = onSnapshot(doc(listings, id), snapshot => {
    dispatch({ type: "details", details: { id, listing: snapshot.data() } });
  }, () => dispatch({ type: "details", details: { id, error: true } }));
  return () => {
    stop();
    dispatch({ type: "details", details: null });
  };
};

const saveListing = () => async (form, id) => {
  if (!id) await checkPublishing();
  const uid = currentUid();
  const fields = listingFields(form);
  // The form uses an empty preview string. Firestore expects null for both cleared references.
  if (!fields.imageUrl) {
    fields.imageUrl = null;
    fields.imagePublicId = null;
  }
  if (!id) {
    await addDoc(listings, {
      ...fields, ownerId: uid, status: "available", acceptedRequestId: "", createdAt: serverTimestamp(),
    });
    return;
  }
  const ref = doc(listings, id);
  await runTransaction(db, async transaction => {
    const listing = (await transaction.get(ref)).data();
    if (!canManage(listing, uid, "edit")) throw new Error("لم يعد التعديل متاحًا.");
    transaction.update(ref, { ...fields, updatedAt: serverTimestamp() });
  });
};

const apply = () => async (listingId, form) => {
  await checkPublishing();
  const applicantId = currentUid();
  const fields = requestFields(form);
  const listingRef = doc(listings, listingId);
  const requestRef = doc(requests, listingId + "_" + applicantId);
  await runTransaction(db, async transaction => {
    const listing = (await transaction.get(listingRef)).data();
    const previous = (await transaction.get(requestRef)).data();
    if (!listing || !canApply(listing, applicantId, previous)) {
      throw new Error("لديك طلب قائم أو أن الإعلان لم يعد متاحًا.");
    }
    transaction.set(requestRef, {
      ...fields, applicantId, listingId, ownerId: listing.ownerId, animalName: listing.name,
      status: "pending", createdAt: serverTimestamp(),
    });
    transaction.set(doc(listingRef, "internal", "inbox"), { submittedAt: serverTimestamp() });
  });
};

const decideRequest = () => async (id, decision) => {
  const uid = currentUid();
  const ref = doc(requests, id);
  await runTransaction(db, async transaction => {
    const request = (await transaction.get(ref)).data();
    if (decision === "accepted" || !canDecide(request, uid, decision)) {
      throw new Error("لم يعد هذا الطلب قابلًا للتغيير.");
    }
    transaction.update(ref, { status: decision, updatedAt: serverTimestamp() });
  });
};

const changeListing = () => async (id, next, winnerId = "", expectedStatus = "available") => {
  const uid = currentUid();
  const ref = doc(listings, id);
  await runTransaction(db, async transaction => {
    const listing = (await transaction.get(ref)).data();
    if (listing?.status !== expectedStatus || next === "edit" || !canManage(listing, uid, next)) {
      throw new Error("تغيّرت حالة الإعلان. راجع التفاصيل مجددًا.");
    }
    if (listing.status === "reserved") {
      if (next === "available") {
        const accepted = doc(requests, listing.acceptedRequestId);
        transaction.update(accepted, { status: "cancelled", updatedAt: serverTimestamp() });
        transaction.update(ref, { status: next, acceptedRequestId: "", updatedAt: serverTimestamp() });
      } else {
        transaction.update(ref, { status: next, updatedAt: serverTimestamp() });
      }
      return;
    }

    // قراءة الطابع الزمني تجعل المعاملة تُعاد إذا وصل طلب جديد أثناء جلب الطلبات.
    await transaction.get(doc(ref, "internal", "inbox"));
    const pending = await getDocsFromServer(query(requests,
      where("ownerId", "==", uid), where("listingId", "==", id), where("status", "==", "pending")
    ));
    const winner = pending.docs.find(item => item.id === winnerId);
    if (next === "reserved" && !canDecide(winner?.data(), uid, "accepted")) {
      throw new Error("لم يعد الطلب متاحًا للقبول.");
    }
    if (next !== "reserved" && winnerId) throw new Error("حالة غير صحيحة.");

    // تمنع القواعد تغيير طلب أُلغي أو رُفض أثناء العملية، فتفشل الكتابة بالكامل.
    for (const item of pending.docs) {
      const status = item.id === winnerId ? "accepted" : "rejected";
      transaction.update(item.ref, { status, updatedAt: serverTimestamp() });
    }
    transaction.update(ref, { status: next, acceptedRequestId: winnerId, updatedAt: serverTimestamp() });
  });
};

export const { Context: AdoptionContext, Provider: AdoptionProvider } = createDataContext(
  reducer,
  { watchFeed, watchListing, saveListing, apply, decideRequest, changeListing },
  { public: loading, mine: loading, sent: loading, received: loading, details: null }
);
