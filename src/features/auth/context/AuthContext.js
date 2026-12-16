import createDataContext from "../../../shared/context/createDataContext";
import { auth } from "../../../config/firebase";
import { createUserWithEmailAndPassword, onAuthStateChanged, updateProfile } from "firebase/auth";

const initialState = {
  user: null,
  loading: true,
  signingUp: false,
  nameSaveFailed: false,
};

function authReducer(state, action) {
  switch (action.type) {
    case "signup_started":
      return { ...state, signingUp: true };
    case "auth_changed":
      // Firebase signs in the new user before the separate profile write completes.
      if (state.signingUp) return state;
      return {
        ...state,
        user: action.user,
        loading: false,
        nameSaveFailed: state.nameSaveFailed && state.user?.uid === action.user?.uid,
      };
    case "signup_finished":
      return { ...initialState, loading: false, user: action.user, nameSaveFailed: action.nameSaveFailed };
    case "name_saved":
      // updateProfile mutates the Firebase user. Publish a fresh context state.
      if (state.user?.uid !== action.user.uid) return state;
      return { ...state, user: action.user, nameSaveFailed: false };
    default:
      return state;
  }
}

const listenToAuth = dispatch => () =>
  onAuthStateChanged(auth, user => dispatch({ type: "auth_changed", user }));

const signup = dispatch => async (email, password, name) => {
  const displayName = name.trim();
  if (!displayName) throw new Error("Name required");
  dispatch({ type: "signup_started" });
  let nameSaveFailed = false;
  try {
    const { user } = await createUserWithEmailAndPassword(auth, email, password);
    try {
      await updateProfile(user, { displayName });
    } catch {
      // The account already exists. Let the user retry from Account.
      nameSaveFailed = auth.currentUser?.uid === user.uid;
    }
  } finally {
    dispatch({ type: "signup_finished", user: auth.currentUser, nameSaveFailed });
  }
};

const saveDisplayName = dispatch => async name => {
  const user = auth.currentUser;
  const displayName = name.trim();
  if (!user || !displayName) throw new Error("Signed-in user and name required");
  await updateProfile(user, { displayName });
  if (auth.currentUser === user) dispatch({ type: "name_saved", user });
};

export const { Context, Provider } = createDataContext(
  authReducer,
  { listenToAuth, signup, saveDisplayName },
  initialState
);
