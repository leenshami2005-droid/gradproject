import {
  KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View, useWindowDimensions,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import AnimalMark from "../../../shared/components/AnimalMark";
import { AtmosphericBackground, FrostedCard } from "../../../shared/components/SageSurfaces";
import { ltr } from "../../../shared/theme/direction";
import { design, fonts, tone } from "../../../shared/theme/sage";

export default function AuthPage({ children, formStyle, compact = false }) {
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const small = compact || height < 680;

  return (
    <KeyboardAvoidingView style={styles.page} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <AtmosphericBackground />
      <ScrollView contentContainerStyle={[styles.content, {
        paddingTop: insets.top + design.gutter,
        paddingBottom: insets.bottom + design.gutter,
        paddingLeft: insets.left + design.gutter,
        paddingRight: insets.right + design.gutter,
      }]} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag" showsVerticalScrollIndicator={false}>
        <View style={styles.column}>
          <View accessible accessibilityLabel="رفق" style={[styles.brand, { marginBottom: small ? 14 : 32 }]}>
            <Text style={[styles.latin, small && styles.smallLatin]}>RIFQ</Text>
            <AnimalMark size={small ? 46 : 64} />
            <Text style={[styles.arabic, small && styles.smallArabic]}>رفق</Text>
          </View>
          <FrostedCard radius={design.panelRadius} style={styles.panel}>
            <View style={formStyle}>{children}</View>
          </FrostedCard>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: tone.ivory },
  content: { flexGrow: 1, justifyContent: "center" },
  column: { width: "100%", maxWidth: 478, alignSelf: "center" },
  brand: { ...ltr, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 10 },
  latin: { fontFamily: "Fredoka", fontSize: 32, letterSpacing: 3, color: tone.forest, flexShrink: 1 },
  arabic: { fontFamily: fonts.bold, fontSize: 42, color: tone.ink, writingDirection: "rtl", flexShrink: 1 },
  smallLatin: { fontSize: 24 },
  smallArabic: { fontSize: 32 },
  panel: { ...design.border, borderRadius: design.panelRadius, paddingHorizontal: design.gutter, paddingVertical: 22 },
});
