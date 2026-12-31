import { useContext } from "react";
import { AdminLayout, ArabicLayout } from "../../../shared/theme/AdminLayout";
import { View, KeyboardAvoidingView, Platform, Pressable } from "react-native";
import { ServiceSurface, useServiceTheme } from "../../../shared/theme/ServiceTheme";
import SageScroll from "../../../shared/components/SageScroll";
import Copy from "../../../shared/components/Copy";
import { colors, styles } from "../../../shared/theme/rifqTheme";
import LineIcon from "../../../shared/components/LineIcon";

export default function VetPage({ title, onBack, children, arabic = true }) {
  const surface = useServiceTheme();
  const admin = useContext(AdminLayout);
  return <ArabicLayout.Provider value={arabic}><ServiceSurface style={styles.page}>
    <View style={[styles.header, styles.row, { gap: 8, paddingHorizontal: 12 }]}>
      <Pressable accessibilityRole="button" accessibilityLabel="رجوع" onPress={onBack} style={({ pressed }) => [styles.back, surface.control, { borderRadius: 22, alignItems: "center" }, pressed && styles.disabled]}>
        <LineIcon name="back" color={colors.ink} size={24} />
      </Pressable>
      <Copy bold style={[styles.fill, styles.heading, surface.title]}>{title}</Copy>
      <View style={{ width: 44 }} />
    </View>
    <KeyboardAvoidingView style={styles.fill} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <SageScroll keyboardShouldPersistTaps="handled" contentContainerStyle={[styles.content, (admin || arabic) && styles.rtl, { paddingHorizontal: 20, gap: 16 }]}>
        {children}
      </SageScroll>
    </KeyboardAvoidingView>
  </ServiceSurface></ArabicLayout.Provider>;
}
