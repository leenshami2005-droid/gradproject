import { ArabicLayout } from "../../../shared/theme/AdminLayout";
import { useContext } from "react";
import { AdminLayout } from "../../../shared/theme/AdminLayout";
import { View, KeyboardAvoidingView, Platform, Pressable, ScrollView } from "react-native";
import { ServiceSurface, useServiceTheme } from "../../../shared/theme/ServiceTheme";
import { ltr } from "../../../shared/theme/direction";
import Copy from "../../../shared/components/Copy";
import { colors, styles } from "../../../shared/theme/rifqTheme";
import LineIcon from "../../../shared/components/LineIcon";

export default function VetPage({ title, onBack, children, rightAligned = false, arabic = false }) {
  const surface = useServiceTheme();
  const admin = useContext(AdminLayout);
  return <ArabicLayout.Provider value={arabic}><ServiceSurface style={styles.page}>
    <View style={[styles.header, styles.row, { gap: 8, paddingHorizontal: 12 }]}>
      <Pressable accessibilityRole="button" accessibilityLabel="رجوع" onPress={onBack} style={({ pressed }) => [styles.back, { alignItems: "center" }, pressed && styles.disabled]}>
        <LineIcon name="back" color={colors.ink} size={24} />
      </Pressable>
      <Copy bold style={[styles.fill, styles.heading, surface.title, rightAligned && !admin && ltr]}>{title}</Copy>
      <View style={{ width: 44 }} />
    </View>
    <KeyboardAvoidingView style={styles.fill} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={[styles.content, (admin || arabic) && styles.rtl, rightAligned && !admin && ltr, { paddingHorizontal: 20, gap: 16 }]}>
        {children}
      </ScrollView>
    </KeyboardAvoidingView>
  </ServiceSurface></ArabicLayout.Provider>;
}
