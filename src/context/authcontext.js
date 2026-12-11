import createDataContext from "./createsatacontext";
import { auth } from "../config/firebase";
import { onAuthStateChanged } from "firebase/auth";

const authReducer = (state, action) => {
  switch (action.type) {
    case "set_user":
      return {
        ...state,
        user: action.payload,
        loading: false
      };

    default:
      return state;
  }
};

const listenToAuth = (dispatch) => () => {
  return onAuthStateChanged(auth, (user) => {
    dispatch({
      type: "set_user",
      payload: user
    });
  });
};

const initialState = {
  user: null,
  loading: true
};

export const { Context, Provider } = createDataContext(
  authReducer,
  { listenToAuth },
  initialState
);