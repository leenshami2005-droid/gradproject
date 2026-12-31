import { useServiceTheme } from "../theme/ServiceTheme";
import { signOut } from "firebase/auth";
import { auth } from "../../config/firebase";
import { Alert, Pressable, View } from "react-native";
import { ltr, rtl } from "../theme/direction";
import { colors, styles } from "../theme/rifqTheme";
import Copy from "./Copy";
import LineIcon from "./LineIcon";

export default function LogoutButton({ onPress, darkPanel = false }) {
  const surface = useServiceTheme();
  return (
    <View style={[ltr, { alignSelf: "stretch", alignItems: "flex-start" }]}>
      <Pressable
        accessibilityRole="button"
        onPress={onPress}
        style={({ pressed }) => [
          styles.row,
          rtl,
          { minHeight: 44, paddingHorizontal: 6 },
          surface.card && { paddingHorizontal: 14, backgroundColor: "#F7D9CF99", borderRadius: 18 },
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

export function confirmLogout() {
  Alert.alert("تسجيل الخروج", "هل أنت متأكد من تسجيل الخروج؟", [
    { text: "إلغاء", style: "cancel" },
    {
      text: "تسجيل الخروج", style: "destructive",
      onPress: () => signOut(auth).catch(() => Alert.alert("خطأ", "تعذر تسجيل الخروج")),
    },
  ]);
}
