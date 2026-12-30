import { Alert } from "react-native";
import { doc, getDocFromServer } from "firebase/firestore";
import { auth, db } from "../../../config/firebase";
import { activeRestriction, expiration } from "./moderation";

// Only call at publishing entry points. Rules recheck expiration at commit.
export async function checkPublishing() {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error("يرجى تسجيل الدخول.");
  const restriction = (await getDocFromServer(doc(db, "restrictions", uid))).data();
  if (activeRestriction(restriction)) {
    const message = restriction.reason + "\nمدة التقييد: " + expiration(restriction);
    Alert.alert("النشر مقيّد على حسابك", message);
    throw new Error("النشر مقيّد. " + message);
  }
}
