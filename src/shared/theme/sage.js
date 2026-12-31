import { StyleSheet } from "react-native";

export const tone = {
  sage: "#ADBFA0",
  ivory: "#FAF3EB",
  peach: "#E7BFB0",
  sand: "#EAD6BD",
  forest: "#49634F",
  ink: "#253C30",
  muted: "#48594B",
  danger: "#923E34",
  sos: "#AC5044",
  light: "#FFFCF8",
  glass: "#FFFCF85C",
  fallback: "#FFFCF887",
  warning: "#F7D9CFCC",
  field: "#FFFCF8AB",
  edge: "#FFFCF8B8",
  leafTint: "#ADBFA04D",
  placeholder: "#667566",
  disabled: "#75796D",
};
export const design = {
  gutter: 18,
  gap: 12,
  radius: 20,
  blur: 32,
  fieldRadius: 15,
  panelRadius: 28,
  border: { borderWidth: 1, borderColor: tone.edge },
  duration: 270,
  shadow: "0px 5px 15px rgba(62,67,44,0.085)",
};
export const type = StyleSheet.create({
  hero: { fontSize: 30, color: tone.ink, textAlign: "center" },
  section: { fontSize: 22, color: tone.forest },
  title: { fontSize: 16, color: tone.ink },
  body: { fontSize: 15, color: tone.muted },
  caption: { fontSize: 13, color: tone.muted },
  button: { fontSize: 16, color: tone.forest, textAlign: "center" },
});
export const washes = [
  ["leaf", "16%", "31%", "84%", "37%", tone.sage, 0.67],
  ["dawn", "91%", "55%", "73%", "32%", tone.peach, 0.81],
  ["dune", "10%", "69%", "67%", "25%", tone.sand, 0.65],
  ["field", "56%", "89%", "87%", "32%", tone.sage, 0.64],
];

export const fonts = { regular: "RifqRegular", bold: "RifqBold" };
export const controls = StyleSheet.create({
  pill: {
    minHeight: 54,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 25,
    alignItems: "center",
    justifyContent: "center",
  },
  pillLabel: {
    textAlign: "center",
    color: tone.light,
    fontFamily: fonts.bold,
    fontSize: 16,
    writingDirection: "rtl",
  },
  primary: { backgroundColor: tone.forest },
  field: {
    backgroundColor: tone.field,
    borderRadius: design.fieldRadius,
    borderColor: "transparent",
  },
  pressed: { opacity: 0.78, transform: [{ scale: 0.98 }] },
});
