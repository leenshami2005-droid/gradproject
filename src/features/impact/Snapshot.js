import { useCallback, useState } from "react";
import { useFocusEffect } from "@react-navigation/native";
import { doc, getDocFromServer } from "firebase/firestore";
import { db } from "../../config/firebase";
import Copy from "../../shared/components/Copy";
import Button from "../../shared/components/Button";
import { styles } from "../../shared/theme/rifqTheme";
import { demoSnapshot } from "./demo";
import { day } from "./metrics";

const demo = __DEV__ && process.env.EXPO_PUBLIC_IMPACT_DEMO === "1";

async function load(path) {
  if (demo) return { data: demoSnapshot(path) };
  const snapshot = await getDocFromServer(doc(db, path));
  if (!snapshot.exists()) return { empty: true };
  const { asOf, payload } = snapshot.data();
  return { data: JSON.parse(payload), date: day(asOf.toMillis()) };
}

export default function Snapshot({ path, refreshing = false, children }) {
  const [revision, retry] = useState(0);
  const [result, set] = useState();
  useFocusEffect(
    useCallback(() => {
      let live = true;
      if (!refreshing)
        load(path)
          .then((value) => {
            if (live) set({ ...value, path, revision });
          })
          .catch(() => {
            if (live) set({ path, revision, error: true });
          });
      return () => {
        live = false;
        set(undefined);
      };
    }, [path, revision, refreshing]),
  );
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
  if (result.empty) return <Copy style={alignment}>كل أثر يبدأ بخطوة{"\n"}لا توجد بيانات كافية بعد</Copy>;
  return (
    <>
      <Copy bold={demo} style={[alignment, styles.muted, { fontSize: 14 }]}>
        {demo ? "بيانات تجريبية للعرض" : "حتى " + result.date}
      </Copy>
      {children(result.data)}
    </>
  );
}
