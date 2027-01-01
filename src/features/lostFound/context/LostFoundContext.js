import { checkPublishing } from "../../admin/services/checkPublishing";
import {
  addDoc, collection, doc, onSnapshot, query, runTransaction, serverTimestamp, where,
} from "firebase/firestore";
import createDataContext from "../../../shared/context/createDataContext";
import { auth, db } from "../../../config/firebase";
import { canManageReport, prepareReport } from "../utils/lostFound";

const reportsRef = collection(db, "lostFoundReports");
const loadingFeed = { reports: [], loading: true };

function reducer(state, action) {
  switch (action.type) {
    case "loading":
      return { ...state, [action.feed]: loadingFeed };
    case "reports":
      return { ...state, [action.feed]: { reports: action.reports } };
    case "failed":
      return { ...state, [action.feed]: { reports: [], error: true } };
    case "details":
      return { ...state, details: action.details };
    default:
      return state;
  }
}

const watchReports = dispatch => (feed = "public") => {
  const uid = auth.currentUser?.uid;
  function reportLoadError() {
    dispatch({ type: "failed", feed });
  }

  if (!uid) {
    reportLoadError();
    return;
  }

  dispatch({ type: "loading", feed });
  let reportsQuery;
  if (feed === "mine") {
    reportsQuery = query(reportsRef, where("ownerId", "==", uid));
  } else {
    reportsQuery = query(reportsRef, where("status", "==", "active"));
  }

  return onSnapshot(reportsQuery, snapshot => {
    const docs = snapshot.docs;
    docs.sort((first, second) => {
      const firstTime = first.get("createdAt")?.toMillis() ?? 0;
      const secondTime = second.get("createdAt")?.toMillis() ?? 0;
      return secondTime - firstTime;
    });

    const reports = docs.map(item => ({ ...item.data(), id: item.id })).filter(r => r.status !== "deleted");
    dispatch({ type: "reports", feed, reports });
  }, reportLoadError);
};

const watchReport = dispatch => id => {
  const reportRef = doc(reportsRef, id);
  dispatch({ type: "details", details: { id, loading: true } });

  const unsubscribe = onSnapshot(reportRef, snapshot => {
    const report = snapshot.data();
    dispatch({ type: "details", details: { id, report } });
  }, () => {
    dispatch({ type: "details", details: { id, error: true } });
  });

  return () => {
    unsubscribe();
    dispatch({ type: "details", details: null });
  };
};

const createReport = () => async form => {
  await checkPublishing();
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error("يرجى تسجيل الدخول.");
  const fields = prepareReport(form);
  await addDoc(reportsRef, {
    ...fields,
    kind: form.kind,
    ownerId: uid,
    status: "active",
    createdAt: serverTimestamp(),
  });
};

// نتحقق من المالك وحالة البلاغ داخل المعاملة حتى لا نعدّل بلاغًا أُغلق من جهاز آخر.
async function changeActiveReport(id, changes) {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error("يرجى تسجيل الدخول.");
  const reportRef = doc(reportsRef, id);
  await runTransaction(db, async transaction => {
    const snapshot = await transaction.get(reportRef);
    if (!canManageReport(snapshot.data(), uid)) {
      throw new Error("لا يمكنك تعديل هذا الإعلان أو إغلاقه.");
    }
    transaction.update(reportRef, changes);
  });
}

const updateReport = () => async (id, form) => {
  const fields = prepareReport(form);
  await changeActiveReport(id, { ...fields, updatedAt: serverTimestamp() });
};

const closeReport = () => async (id, outcome) => {
  await changeActiveReport(id, { status: outcome === "deleted" ? "deleted" : "closed", outcome: outcome === "deleted" ? "other" : outcome, closedAt: serverTimestamp() });
};

export const { Context: LostFoundContext, Provider: LostFoundProvider } = createDataContext(
  reducer,
  { watchReports, watchReport, createReport, updateReport, closeReport },
  { public: loadingFeed, mine: loadingFeed, details: null }
);
