import { controls, design, tone } from "./sage";
import { ltr, rtl } from "./direction";
import { StyleSheet } from "react-native";

export const colors = {
  paper: "#fcf8ed", ink: "#302820", muted: "#665e52", line: "#d8d0bf",
  green: "#56705b", gold: "#e8c483", red: "#a54843", sageTint: "#edf0e5",
  goldTint: "#f8efda", white: "#fff",
};

export const styles = StyleSheet.create({
  text: { color: tone.ink, fontFamily: "RifqRegular", fontSize: 16, textAlign: "right", writingDirection: "rtl" },
  bold: { fontFamily: "RifqBold" },
  title: { fontSize: 24, color: tone.forest },
  heading: { fontSize: 20, color: tone.forest },
  muted: { color: tone.muted },
  center: { textAlign: "center" },
  photoRow: { ...ltr, flexDirection: "row", alignItems: "center" },
  rtl,
  row: { flexDirection: "row", alignItems: "center", gap: 10 },
  fill: { flex: 1, minWidth: 0 },
  stack: { gap: 12 },
  page: { flex: 1, backgroundColor: colors.paper, ...rtl },
  content: { width: "100%", maxWidth: 580, alignSelf: "center", paddingHorizontal: 18, paddingTop: 12, paddingBottom: 28, gap: 14 },
  header: { width: "100%", maxWidth: 580, alignSelf: "center", paddingHorizontal: 18, minHeight: 60, ...rtl },
  headerSide: { width: 65, alignItems: "center" },
  back: { minWidth: 44, minHeight: 44, justifyContent: "center" },
  logo: { width: 60, height: 36 },
  card: { backgroundColor: "#FFFCF88C", borderRadius: design.radius, boxShadow: design.shadow, padding: 15, gap: 9 },
  elevated: { boxShadow: design.shadow },
  button: { ...controls.pill, ...controls.primary, minHeight: 50, borderRadius: design.radius },
  disabled: { opacity: 0.55 },
  white: { color: colors.white },
  input: { ...controls.field, minHeight: 50, borderWidth: 1, paddingHorizontal: 12, paddingVertical: 7 },
  multiline: { minHeight: 90, textAlignVertical: "top", ...rtl },
  description: { ...rtl, alignSelf: "stretch" },
  error: { color: colors.red },
  pill: { alignSelf: "flex-start", borderRadius: 100, paddingHorizontal: 11, paddingVertical: 3, backgroundColor: tone.leafTint, maxWidth: "100%" },
  tab: { minHeight: 44, justifyContent: "center", borderRadius: 17, borderWidth: 1, borderColor: tone.edge, backgroundColor: tone.fallback, paddingHorizontal: 13 },
  petImage: { width: "38%", minHeight: 125, alignSelf: "stretch", borderRadius: 13, backgroundColor: colors.sageTint, alignItems: "center", justifyContent: "center", overflow: "hidden" },
  petName: { fontSize: 24, color: tone.forest },
  image: { position: "absolute", top: 0, left: 0, width: "100%", height: "100%" },
  empty: { paddingVertical: 22, gap: 12 },
  overlay: { flex: 1, backgroundColor: "#172D23A3", justifyContent: "center", alignItems: "center", padding: 24 },
  dialog: { width: "100%", maxWidth: 390, padding: 20, borderRadius: design.panelRadius, backgroundColor: tone.ivory, gap: 12, ...rtl },
});
