import { SafeAreaView } from "react-native-safe-area-context";
import LineIcon from "../../../shared/components/LineIcon";
import Copy from "../../../shared/components/Copy";
import { styles } from "../../../shared/theme/rifqTheme";

export default function CommunityPlaceholderScreen() {
  return <SafeAreaView style={[styles.page, { justifyContent: "center", alignItems: "stretch", padding: 24, gap: 8 }]}>
    <LineIcon name="chat" size={32} />
    <Copy bold style={styles.heading}>المنشورات</Copy>
    <Copy style={styles.muted}>قريباً، مساحة لمشاركة الخبرات والقصص والنصائح.</Copy>
  </SafeAreaView>;
}
