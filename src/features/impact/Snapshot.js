import { useCallback, useState } from "react";
import { useFocusEffect } from "@react-navigation/native";
import { doc, getDocFromServer } from "firebase/firestore";
import { auth, db, isPilot } from "../../config/firebase";
import Copy from "../../shared/components/Copy";
import Button from "../../shared/components/Button";
import { styles } from "../../shared/theme/rifqTheme";
import DemoSnapshot from "./DemoSnapshot";
import { impactSource, readImpact, watchMember, watchPublished } from "./impactSource";

const demo = __DEV__ && process.env.EXPO_PUBLIC_IMPACT_DEMO === "1";

export default function Snapshot({ path, refreshing = false, children }) {
  const uid = auth.currentUser?.uid;
  const source = impactSource(path, demo, uid);
  const [revision, retry] = useState(0);
  const [result, set] = useState();
  useFocusEffect(
    useCallback(() => {
      if (source === "demo" || refreshing) return;
      let live = true;
      const receive = value => {
        if (live) set({ ...value, path, revision });
      };
      let stop;
      if (source === "member") stop = watchMember(db, uid, receive);
      else if (source === "server" && isPilot) stop = watchPublished(db, path, receive);
      else if (source === "server")
        getDocFromServer(doc(db, path))
          .then(snapshot => receive(readImpact(path, snapshot)))
          .catch(() => receive({ error: true }));
      return () => {
        live = false;
        stop?.();
        set(undefined);
      };
    }, [path, revision, refreshing, source, uid]),
  );
  if (source === "demo") return <DemoSnapshot path={path}>{children}</DemoSnapshot>;
  if (source === "denied") return <Copy style={styles.error}>تعذّر التحقق من الحساب.</Copy>;
  const alignment = path === "impact/admin" ? undefined : styles.center;
  if (result?.path !== path || result.revision !== revision)
    return <Copy style={alignment}>جاري تحميل الإحصائيات...</Copy>;
  if (result.error)
    return (
      <>
        <Copy style={alignment}>تعذر تحميل الإحصائيات، حاول مرة أخرى</Copy>
        <Button label="إعادة المحاولة" onPress={() => retry(revision + 1)} />
      </>
    );
  if (result.empty) return <Copy style={alignment}>{source === "member"
    ? "لا توجد مساهمات موثّقة منشورة لحسابك بعد"
    : "كل أثر يبدأ بخطوة\nلا توجد بيانات كافية بعد"}</Copy>;
  return (
    <>
      <Copy style={[alignment, styles.muted, { fontSize: 14 }]}>حتى {result.date}</Copy>
      {children(result.data, result.stats)}
    </>
  );
}
