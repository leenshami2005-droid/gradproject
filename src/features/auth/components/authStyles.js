import { StyleSheet } from "react-native";
import { ltr } from "../../../shared/theme/direction";
import { controls, design, fonts, tone, type } from "../../../shared/theme/sage";

const copy = { fontFamily: fonts.regular, writingDirection: "rtl", textAlign: "right" };
const bold = { ...copy, fontFamily: fonts.bold };
export const authStyles = StyleSheet.create({
  form: { gap: 8 },
  title: { ...type.hero, ...bold, color: tone.ink, fontSize: 26 },
  subtitle: { ...type.body, ...copy, marginBottom: 6 },
  back: { alignSelf: "flex-end", minHeight: 44, justifyContent: "center", paddingHorizontal: 4 },
  backText: { ...type.body, ...bold, color: tone.forest },
  label: { ...type.title, ...bold, marginTop: 4 },
  inputContainer: {
    ...ltr, ...controls.field, ...design.border, paddingHorizontal: 12,
    flexDirection: "row", alignItems: "center", minHeight: 54,
  },
  input: {
    ...copy, ...type.title, flex: 1, minWidth: 0, minHeight: 50,
    paddingHorizontal: 4, paddingVertical: 8,
  },
  primary: { ...controls.pill, ...controls.primary, boxShadow: design.shadow, marginTop: 12 },
  primaryText: { ...controls.pillLabel, fontSize: 18 },
  disabled: { opacity: 0.6 },
  error: {
    ...copy, ...type.body, color: tone.danger, padding: 12, borderRadius: design.fieldRadius,
    backgroundColor: tone.warning, marginTop: 4,
  },
  prompt: { ...copy, ...type.body, textAlign: "center", marginTop: 10 },
  link: { ...bold, color: tone.forest, fontSize: 15, textDecorationLine: "underline" },
  passwordLabelRow: {
    ...ltr, flexDirection: "row", alignItems: "center", justifyContent: "space-between",
    flexWrap: "wrap", columnGap: 8, marginTop: 4,
  },
  forgotPassword: { ...bold, fontSize: 14, color: tone.forest, paddingVertical: 8, textDecorationLine: "underline" },
  selection: { padding: 14, gap: 3, backgroundColor: tone.leafTint, borderRadius: design.fieldRadius },
  selectionTitle: { ...bold, ...type.title },
  selectionDetail: { ...copy, ...type.body },
  pendingLabel: { ...bold, ...type.caption, color: tone.forest },
  locationButton: {
    ...controls.field, ...ltr, flexDirection: "row", alignItems: "center", minHeight: 54,
    paddingHorizontal: 14, gap: 10, borderWidth: 1, borderColor: tone.sage,
  },
  locationText: { ...bold, ...type.body, flex: 1, color: tone.forest },
});
