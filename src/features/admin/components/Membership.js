import LogoutButton from "../../../shared/components/LogoutButton";
import { useEffect, useState } from "react";
import { ActivityIndicator, View } from "react-native";
import { doc, onSnapshot } from "firebase/firestore";
import { signOut } from "firebase/auth";
import { auth, db } from "../../../config/firebase";
import { colors, styles } from "../../../shared/theme/rifqTheme";
import Button from "../../../shared/components/Button";
import Copy from "../../../shared/components/Copy";

export default function Membership({ uid, children }) {
  const [access, setAccess] = useState("loading");
  const [attempt, retry] = useState(0);
  useEffect(() => {
    if (!uid) return;
    const timeout = setTimeout(() => setAccess("error"),15000);
    const stop = onSnapshot(doc(db,"administrators",uid),{includeMetadataChanges:true}, snapshot => {
      if (snapshot.metadata.hasPendingWrites || snapshot.metadata.fromCache) return;
      clearTimeout(timeout);
      setAccess(snapshot.data()?.active === true ? "admin" : "member");
    }, () => { clearTimeout(timeout); setAccess("error"); });
    return () => { clearTimeout(timeout); stop(); };
  },[uid,attempt]);
  if (uid && access === "loading") return <ActivityIndicator color={colors.green} style={styles.page} />;
  if (uid && access === "error") return <View style={[styles.page,styles.stack,{justifyContent:"center",padding:24}]}>
    <Copy>تعذّر التحقق من صلاحيات الحساب.</Copy>
    <Button label="إعادة المحاولة" onPress={() => { setAccess("loading"); retry(n => n+1); }} />
    <LogoutButton onPress={() => signOut(auth)} />
  </View>;
  return children(access === "admin");
}
