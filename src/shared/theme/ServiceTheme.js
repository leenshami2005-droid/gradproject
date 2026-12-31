import { createContext, useContext } from "react";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  AtmosphericBackground,
  design,
  tone,
} from "../../features/home/components/Surfaces";

// Only personal service routes opt in. Lists use translucent fills over a
// diffused backdrop so long feeds don't allocate a native blur per row.
export const PersonalServices = createContext(false);
const glass = {
  card: {
    backgroundColor: "#FFFCF88C",
    borderWidth: 0,
    borderRadius: design.radius,
    boxShadow: design.shadow,
  },
  field: {
    backgroundColor: "#FFFCF8AB",
    borderRadius: 15,
    borderColor: "transparent",
  },
  control: { backgroundColor: tone.fallback },
  primary: { backgroundColor: tone.forest },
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
