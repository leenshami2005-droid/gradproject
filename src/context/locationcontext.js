import createDataContext from "./createsatacontext";
import * as Location from "expo-location";

const reducer = (state, action) => {
  switch (action.type) {
    case "set-location":
      return {
        ...state,
        userLocation: action.payload,
      };

    default:
      return state;
  }
};

const getUserLocation = (dispatch) => async () => {
  try {
    const { status } =
      await Location.requestForegroundPermissionsAsync();

    if (status !== "granted") return false;

    const location = await Location.getCurrentPositionAsync();

    dispatch({
      type: "set-location",
      payload: {
        latitude: location.coords.latitude,
        longitude: location.coords.longitude,
      },
    });

    return true;
  } catch (err) {
    console.log(err.message);
    return false;
  }
};

const { Context, Provider } = createDataContext(
  reducer,
  { getUserLocation },
  { userLocation: null }
);

export {
  Context as LocationContext,
  Provider as LocationProvider,
};