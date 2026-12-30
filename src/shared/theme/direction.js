import { Platform } from "react-native";

// React Native Web maps writingDirection to CSS direction on containers.
export const rtl = Platform.select({
  web: { writingDirection: "rtl" },
  default: { direction: "rtl" },
});

export const ltr = Platform.select({
  web: { writingDirection: "ltr" },
  default: { direction: "ltr" },
});
