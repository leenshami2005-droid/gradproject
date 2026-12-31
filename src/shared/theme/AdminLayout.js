import { createContext } from "react";
import { Platform } from "react-native";

export const ArabicLayout = createContext(false);
export const AdminLayout = createContext(false);
// Native textAlign "right" is mirrored by an RTL paragraph in this RN version.
// Give each Arabic text leaf an explicit RTL direction, including inside modals.
export const adminText = {
  writingDirection: "rtl",
  ...Platform.select({web:{textAlign:"right"}, default:{direction:"rtl",textAlign:"start"}}),
};
export const adminLatin = { direction:"ltr",writingDirection:"ltr",textAlign:"right" };
