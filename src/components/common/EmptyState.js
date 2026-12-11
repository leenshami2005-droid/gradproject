import BaseCard from "./BaseCard";
import Copy from "./Copy";
import { styles } from "../../theme/petsTheme";

export default function EmptyState({ message, icon = "🐾" }) {
  return (
    <BaseCard style={styles.empty}>
      <Copy style={styles.heading}>{icon}</Copy>
      <Copy style={[styles.center, styles.muted]}>{message}</Copy>
    </BaseCard>
  );
}
