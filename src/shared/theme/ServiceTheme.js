import { createContext, useContext } from "react";
import { SafeAreaView } from "react-native-safe-area-context";
import { ArabicLayout } from "./AdminLayout";
import { AtmosphericBackground } from "../components/SageSurfaces";
import { controls, design, tone } from "./sage";

// Authenticated scenes opt in. Lists use translucent fills over a
// diffused backdrop so long feeds don't allocate a native blur per row.
export const PersonalServices = createContext(false);
export const glass = {
  card: {
    backgroundColor: "#FFFCF88C",
    borderWidth: 0,
    borderRadius: design.radius,
    boxShadow: design.shadow,
  },
  field: controls.field,
  control: { backgroundColor: tone.fallback },
  primary: controls.primary,
  warning: { backgroundColor: tone.warning },
  urgent: { backgroundColor: tone.sos },
  active: { backgroundColor: tone.sage },
  title: { color: tone.forest, fontFamily: "RifqBold" },
  sticky: { backgroundColor: "#FAF3EBF7" },
  clear: { backgroundColor: "transparent" },
};
const original = {};
export function useServiceTheme() {
  return useContext(PersonalServices) ? glass : original;
}

export function ServiceSurface({ children, style, ...props }) {
  const personal = useContext(PersonalServices);
  return (
    <SafeAreaView
      {...props}
      style={[style, personal && { backgroundColor: tone.ivory }]}
    >
      {personal && <AtmosphericBackground />}
      {children}
    </SafeAreaView>
  );
}

export function SignedInTheme({ children }) {
  return <PersonalServices.Provider value={true}>
    <ArabicLayout.Provider value={true}>{children}</ArabicLayout.Provider>
  </PersonalServices.Provider>;
}
