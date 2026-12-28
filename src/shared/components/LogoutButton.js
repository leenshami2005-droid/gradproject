import { Pressable, View } from "react-native";
import { ltr, rtl } from "../theme/direction";
import { colors, styles } from "../theme/rifqTheme";
import Copy from "./Copy";
import LineIcon from "./LineIcon";

export default function LogoutButton({ onPress, darkPanel = false }) {
  return (
    <View style={[ltr, { alignSelf: "stretch", alignItems: "flex-start" }]}>
      <Pressable
        accessibilityRole="button"
        onPress={onPress}
        style={({ pressed }) => [
          styles.row,
          rtl,
          { minHeight: 44, paddingHorizontal: 6 },
          darkPanel && { backgroundColor: colors.paper, borderRadius: 12 },
          pressed && styles.disabled,
        ]}
      >
        <LineIcon name="logout" color={colors.red} size={19} />
        <Copy style={styles.error}>تسجيل الخروج</Copy>
      </Pressable>
    </View>
  );
}
