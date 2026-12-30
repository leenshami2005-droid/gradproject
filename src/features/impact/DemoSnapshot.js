import { useMemo, useState } from "react";
import Copy from "../../shared/components/Copy";
import { styles } from "../../shared/theme/rifqTheme";
import records from "./demoData.json";
import { demoSnapshot } from "./demo";
import { day } from "./metrics";

// Keep the JSON import inside a component-only Fast Refresh boundary.
export default function DemoSnapshot({ path, children }) {
  const [today] = useState(() => day(Date.now()));
  const result = useMemo(() => {
    try {
      return { data: demoSnapshot(path, records, today) };
    } catch (error) {
      return { error: error.message };
    }
  }, [path, today]);
  return (
    <>
      <Copy bold style={[path === "impact/public" && styles.center, styles.muted, { fontSize: 14 }]}>
        بيانات تجريبية للعرض
      </Copy>
      {result.error ? <Copy style={styles.error}>راجع ملف demoData.json · {result.error}</Copy> : children(result.data)}
    </>
  );
}
