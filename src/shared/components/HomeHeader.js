import { tone, type } from "../theme/sage";
import { styles } from "../theme/rifqTheme";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";

export function HomeHeader({ avatar, onAccount }) {
  return (
    <View style={homeStyles.headerRow}>
      <TouchableOpacity accessibilityRole="button" accessibilityLabel="حسابي" onPress={onAccount} style={homeStyles.avatarWrap}>
        {avatar}
      </TouchableOpacity>

      <View style={homeStyles.headerIcons}>
        <TouchableOpacity style={homeStyles.iconButton}>
          <Text style={homeStyles.iconText}>🔔</Text>
        </TouchableOpacity>
        <TouchableOpacity style={homeStyles.iconButton}>
          <Text style={homeStyles.iconText}>⌕</Text>
        </TouchableOpacity>
      </View>

      <View style={homeStyles.appNameWrap}>
        <Text style={homeStyles.appName}>رفق</Text>
        <View style={homeStyles.appBadge}>
          <Text style={homeStyles.appBadgeText}>🐾</Text>
        </View>
      </View>
    </View>
  );
}

export const homeStyles = StyleSheet.create({
  headerRow: {
    ...styles.photoRow,
    width: "100%",
    justifyContent: "space-between",
    marginBottom: 20,
    paddingHorizontal: 18,
  },
  avatarWrap: {
    width: 42,
    height: 42,
    borderRadius: 21,
    overflow: "hidden",
    borderWidth: 2,
    borderColor: "#fff",
    backgroundColor: "#e2d7c7",
  },
  headerIcons: {
    flexDirection: "row-reverse",
    alignItems: "center",
  },
  iconButton: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: "#efe8df",
    alignItems: "center",
    justifyContent: "center",
  },
  iconText: {
    fontSize: 18,
  },
  appNameWrap: {
    flexDirection: "row-reverse",
    alignItems: "center",
    gap: 8,
  },
  appName: {
    ...type.hero,
    color: tone.forest,
    textAlign: "right",
    writingDirection: "rtl",
  },
  appBadge: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: tone.leafTint,
    alignItems: "center",
    justifyContent: "center",
  },
  appBadgeText: {
    fontSize: 18,
  },




  greeting: {
    alignSelf: "stretch",
    textAlign: "right",
    writingDirection: "rtl",
    fontSize: 30,
    fontWeight: "800",
    color: "#1e1a1a",
    lineHeight: 38,
    marginBottom: 6,
  },
});
