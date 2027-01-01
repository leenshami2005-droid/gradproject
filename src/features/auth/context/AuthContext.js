import { syncClinic } from "../../appointments/services/directory";
import createDataContext from "../../../shared/context/createDataContext";
import { auth, db } from "../../../config/firebase";
import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  createUserWithEmailAndPassword, onAuthStateChanged, signOut, updateProfile,
} from "firebase/auth";
import {
  GeoPoint, doc, getDoc, getDocFromServer, onSnapshot, serverTimestamp, setDoc, updateDoc,
} from "firebase/firestore";
import { createRegistrationService, logProfileFailure } from "../services/registrationService";
import { observeProfile } from "../services/observeProfile";
import { isProfileForCurrentUser, normalizeRegistration } from "../utils/registration";

const initialState = {
  user: null,
  profile: null,
  profileStatus: "idle",
  profileError: false,
  profileAttempt: 0,
  signupDraft: null,
  signupPending: false,
  loading: true,
  signingUp: false,
  nameSaveFailed: false,
};

const registrationService = createRegistrationService({
  auth,
  storage: AsyncStorage,
  createUser: (email, password) => createUserWithEmailAndPassword(auth, email, password),
  updateAuthProfile: updateProfile,
  getProfile: async uid => {
    const snapshot = await getDocFromServer(doc(db, "users", uid));
    return snapshot.exists() ? snapshot.data() : null;
  },
  writeProfile: (uid, profile) => {
    const location = profile.clinic?.location;
    const data = location ? {
      ...profile,
      clinic: { ...profile.clinic, location: new GeoPoint(location.latitude, location.longitude) },
    } : profile;
    return setDoc(doc(db, "users", uid), data);
  },
  serverTimestamp,
});

function authReducer(state, action) {
  switch (action.type) {
    case "reload_profile":
      return { ...state, loading: true, profileStatus: "loading", profileError: false, profileAttempt: state.profileAttempt + 1 };
    case "signup_started":
      return { ...state, signingUp: true };
    case "auth_changed":
      if (state.signingUp && !state.user && action.user) return state;
      return {
        ...initialState, profileAttempt: state.profileAttempt,
        user: action.user,
        loading: Boolean(action.user),
        profileStatus: action.user ? "loading" : "idle",
      };
    case "profile_failed":
    case "profile_loaded":
      if (!isProfileForCurrentUser(state.user?.uid, action.uid) || state.signingUp) return state;
      return {
        ...state, loading: false, profile: action.profile ?? null,
        profileStatus: action.type === "profile_failed" ? "error" : "ready",
        profileError: action.type === "profile_failed",
        signupDraft: action.profile ? null : action.draft ?? state.signupDraft,
        signupPending: !action.profile,
      };
    case "signup_pending":
      return {
        ...state, user: action.user, profile: null, profileStatus: "ready", profileError: false,
        signupDraft: action.draft, signupPending: true, loading: false, signingUp: false,
      };
    case "signup_finished":
      return {
        ...state,
        user: action.user,
        profile: action.profile,
        profileStatus: "ready",
        profileError: false,
        signupDraft: null,
        signupPending: false,
        loading: false,
        signingUp: false,
        nameSaveFailed: false,
      };
    case "signup_failed":
      return { ...state, loading: false, signingUp: false };
    case "name_saved":
      if (state.user?.uid !== action.user.uid) return state;
      return { ...state, user: action.user, profile: action.profile ?? state.profile, nameSaveFailed: false };
    default:
      return state;
  }
}

const listenToAuth = dispatch => () => {
  let stopProfile = null;
  let activeUid = null;
  let disposed = false;
  const stopAuth = onAuthStateChanged(auth, user => {
    if (disposed || activeUid === user?.uid) return;
    activeUid = user?.uid ?? null;
    stopProfile?.();
    stopProfile = null;
    dispatch({ type: "auth_changed", user });
    if (!user) return;

    const ref = doc(db, "users", user.uid);
    stopProfile = observeProfile({
      uid: user.uid,
      registrationService,
      subscribe: (next, fail) => onSnapshot(ref, { includeMetadataChanges: true }, next, fail),
      readServer: () => getDocFromServer(ref),
      onLoaded: (profile, draft) => dispatch({ type: "profile_loaded", uid: user.uid, profile, draft }),
      onFailure: (operation, error, draft) => {
        logProfileFailure(operation, user.uid, error, draft);
        dispatch({ type: "profile_failed", uid: user.uid, draft });
      },
    });
  });

  return () => {
    disposed = true;
    stopProfile?.();
    stopAuth();
  };
};

const submitRegistration = retry => dispatch => async input => {
  const uid = auth.currentUser?.uid;
  dispatch({ type: "signup_started" });
  try {
    const profile = await (retry ? registrationService.retry(input) : registrationService.register(input));
    const user = auth.currentUser;
    if (user?.uid === profile.uid) dispatch({ type: "signup_finished", user, profile });
  } catch (error) {
    const user = auth.currentUser;
    if (retry && uid !== user?.uid) return;
    if (user) {
      const draft = await registrationService.loadPending(user.uid).catch(() => null);
      if (auth.currentUser?.uid !== user.uid) return;
      dispatch({ type: "signup_pending", user, draft: draft ?? normalizeRegistration(input) });
      const pendingError = new Error("تعذّر حفظ ملف الحساب.");
      pendingError.pendingProfile = true;
      pendingError.cause = error;
      throw pendingError;
    }
    dispatch({ type: "signup_failed" });
    throw error;
  }
};

const signup = submitRegistration(false);
const retrySignup = submitRegistration(true);
const reloadProfile = dispatch => () => dispatch({ type: "reload_profile" });
const exitRegistration = () => () => signOut(auth);

const saveDisplayName = dispatch => async name => {
  const user = auth.currentUser;
  const displayName = name.trim();
  if (!user || !displayName) throw new Error("أدخل اسمًا صحيحًا.");
  const previousName = user.displayName ?? "";
  await updateProfile(user, { displayName });
  let profile = null;
  try {
    const profileRef = doc(db, "users", user.uid);
    const snapshot = await getDoc(profileRef);
    if (snapshot.data()?.specialty === "veterinarian") {
      profile = await syncClinic(db, user.uid, { name: displayName });
    } else if (snapshot.exists()) {
      await updateDoc(profileRef, { name: displayName, updatedAt: serverTimestamp() });
      profile = { ...snapshot.data(), name: displayName };
    }
  } catch (error) {
    try {
      await updateProfile(user, { displayName: previousName });
    } catch {
      throw new Error("تعذّر مزامنة الاسم مع الملف الشخصي. تحقق من الاتصال وحاول مجددًا.");
    }
    throw error;
  }
  if (auth.currentUser === user) dispatch({ type: "name_saved", user, profile });
};

export const { Context, Provider } = createDataContext(
  authReducer,
  { listenToAuth, signup, retrySignup, reloadProfile, exitRegistration, saveDisplayName },
  initialState
);
