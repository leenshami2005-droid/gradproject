import { checkPublishing } from "../../admin/services/checkPublishing";
import { watchData } from "../services/watchData";
import createDataContext from "../../../shared/context/createDataContext";
import { resolveReport, submitFlag } from "../services/reliability";
import { auth, db } from "../../../config/firebase";
import { assistanceTypes, canOffer, mayOfferVeterinaryHelp, noteLimit } from "../utils/rescueOffers";
import { canChangeStatus, canDeleteReport, personalReportStatuses } from "../utils/rescueLifecycle";
import {
  collection, addDoc, serverTimestamp, query, where, doc, runTransaction,
} from "firebase/firestore";

const flagReport = () => (reportId, reason, explanation) =>
  checkPublishing().then(() => submitFlag(db, auth.currentUser?.uid, reportId, reason, explanation));

function reducer(state, action) {
  switch (action.type) {
    case "feed":
      return { ...state, [action.feed]: action.payload };
    case "report-deleted": {
      // The other feed may be unfocused and temporarily unsubscribed.
      const visible = report => report.id !== action.id;
      return {
        ...state,
        home: { ...state.home, reports: state.home.reports.filter(visible) },
        mine: { ...state.mine, reports: state.mine.reports.filter(visible) },
      };
    }
    case "open-details":
      return { ...state, details: { id: action.id } };
    case "update-details":
      if (state.details?.id !== action.id) return state;
      return { ...state, details: { ...state.details, ...action.payload } };
    case "close-details":
      return { ...state, details: null };
    default:
      return state;
  }
}

const addreport = () => async sosdata => {
  const user = auth.currentUser;
  if (!user) return false;
  try {
    await checkPublishing();
    await addDoc(collection(db, "sos"), {
      ...sosdata,
      imageUrl: sosdata.imageUrl ?? null,
      imagePublicId: sosdata.imagePublicId ?? null,
      status: "active",
      createdAt: serverTimestamp(),
      ownerId: user.uid,
    });
    return true;
  } catch {
    return false;
  }
};

// Each screen owns its subscription and returns the disposer from useFocusEffect.
function ownerReport(data) {
  return data?.status === "hidden" ? { ...data, status: data.priorStatus } : data;
}
const watchReports = dispatch => (feed = "home") => {
  const uid = auth.currentUser?.uid;
  if (!uid) return;
  const mine = feed === "mine";
  const reportsRef = collection(db, "sos");
  const feedQuery = mine
    ? query(reportsRef, where("ownerId", "==", uid), where("status", "in", [...personalReportStatuses, "hidden"]))
    : query(reportsRef, where("status", "in", ["active", "in_progress"]));
  const update = payload => dispatch({ type: "feed", feed, payload });

  update({ reports: [], loading: true });
  const operation = mine ? "list sos ownerId == self, status in active/in_progress/resolved" : "list sos status in active/in_progress";
  return watchData(feedQuery, operation, snapshot => {
    /** @type {Array<import("firebase/firestore").DocumentData & {id: string}>} */
    const reports = snapshot.docs.map(item => ({ ...ownerReport(item.data()), id: item.id }));
    if (mine) {
      reports.sort((a, b) => (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0));
    }
    update({ reports, loading: false, error: false });
  }, () => update({ reports: [], error: true }));
};

const changeStatus = () => async (id, next, helpers = [], reason) => {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error("Sign in required");
  if (next === "resolved") return resolveReport(db, uid, id, helpers, reason);
  const ref = doc(db, "sos", id);
  await runTransaction(db, async transaction => {
    const snapshot = await transaction.get(ref);
    if (!canChangeStatus(snapshot.data(), uid, next)) throw new Error("Invalid status change");
    transaction.update(ref, { status: next });
  });
};

const deleteReport = dispatch => async id => {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error("Sign in required");
  const ref = doc(db, "sos", id);
  await runTransaction(db, async transaction => {
    const snapshot = await transaction.get(ref);
    if (!canDeleteReport(ownerReport(snapshot.data()), uid)) throw new Error("Deletion unavailable");
    transaction.update(ref, { status: "deleted", deletedAt: serverTimestamp() });
  });
  dispatch({ type: "report-deleted", id });
};

// Subscribe only while the details modal is open. Helpers read just their own document.
const watchDetails = (dispatch) => (id) => {
  const uid = auth.currentUser?.uid;
  if (!uid) return;
  const reportRef = doc(db, "sos", id);
  const offers = collection(reportRef, "offers");
  dispatch({ type: "open-details", id });
  const update = payload => dispatch({ type: "update-details", id, payload });
  let stopOffers;
  const stopReport = watchData(reportRef, "get " + reportRef.path, snapshot => {
    const report = ownerReport(snapshot.data());
    if (!report || report.status === "deleted") {
      update({ unavailable: true, removed: true });
      return;
    }
    update({ report, unavailable: false, removed: false });
    if (stopOffers) return;
    const failed = () => update({ offerError: true });
    if (report.ownerId === uid) {
      stopOffers = watchData(offers, "list " + offers.path, result => {
        update({ offerError: false, offers: result.docs.map(item => item.data()) });
      }, failed);
    } else {
      const own = doc(offers, uid);
      stopOffers = watchData(own, "get " + own.path, item => {
        update({ offerError: false, offers: item.exists() ? [item.data()] : [] });
      }, failed);
    }
  }, error => {
    // The report listener loses read access when another device deletes it.
    update({ unavailable: true, removed: error?.code === "permission-denied" });
  });

  return () => {
    stopReport();
    stopOffers?.();
    dispatch({ type: "close-details" });
  };
};

const offerHelp = () => async (id, assistanceType, note) => {
  await checkPublishing();
  const user = auth.currentUser;
  const message = note.trim();
  if (!user || !Object.hasOwn(assistanceTypes, assistanceType) || message.length > noteLimit) {
    throw new Error("Invalid offer");
  }

  const reportRef = doc(db, "sos", id);
  const offerRef = doc(reportRef, "offers", user.uid);

  await runTransaction(db, async transaction => {
    const report = await transaction.get(reportRef);
    if (!canOffer(report.data(), user.uid)) throw new Error("Offer unavailable");
    const existing = await transaction.get(offerRef);
    if (existing.exists()) throw new Error("Offer already exists");
    const profile = (await transaction.get(doc(db, "users", user.uid))).data();
    const veterinary = assistanceType === "veterinary";
    if (!profile || (veterinary && !mayOfferVeterinaryHelp(profile))) throw new Error("Verification required");
    const roleFields = profile.specialty === "veterinarian"
      ? { professionalRole: "veterinarian" }
      : { ratingEligible: true, ...(veterinary ? { personalCoordination: true } : {}) };
    if (profile.accountType==="professional") transaction.set(doc(db,"users",user.uid,"assistance",id),{createdAt:serverTimestamp()});
    transaction.set(offerRef, {
      ...roleFields,
      helperId: user.uid,
      helperName: profile.name, identityVersion:2,
      assistanceType,
      message,
      createdAt: serverTimestamp(),
    });
  });
};

const withdrawOffer = () => async id => {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error("Sign in required");
  const parent = doc(db, "sos", id);
  const ref = doc(parent, "offers", uid);
  await runTransaction(db, async transaction => {
    const report = await transaction.get(parent);
    if (!canOffer(report.data(), uid)) throw new Error("Withdrawal unavailable");
    const own = await transaction.get(ref);
    if (own.exists() && own.data().helperId === uid) {
      transaction.delete(ref);
      if (own.data().identityVersion===2) transaction.delete(doc(db,"users",uid,"assistance",id));
    }
  });
};

const { Context, Provider } = createDataContext(
  reducer,
  { addreport, watchReports, changeStatus, deleteReport, watchDetails, offerHelp, withdrawOffer, flagReport },
  { home: { reports: [], loading: true }, mine: { reports: [], loading: true }, details: null }
);

export { Context as SOSContext, Provider as SOSProvider };
