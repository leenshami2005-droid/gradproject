import LineIcon from "./LineIcon";
import BaseCard from "./BaseCard";
import Copy from "./Copy";
import { styles } from "../theme/rifqTheme";

export default function EmptyState({ message, icon = "🐾" }) {
  return (
    <BaseCard style={[styles.photoRow, styles.rtl, styles.empty]}>
      {icon === "🐾" ? <LineIcon name="paw" size={24} /> : <Copy style={styles.heading}>{icon}</Copy>}
      <Copy style={[styles.fill, styles.muted]}>{message}</Copy>
    </BaseCard>
  );
}
