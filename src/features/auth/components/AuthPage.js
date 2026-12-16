import {
  Image, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, useWindowDimensions, View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

export default function AuthPage({ children, formStyle, borderWidth = 1 }) {
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const logoHeight = Math.min(300, Math.max(140, (height - insets.top - insets.bottom) / 3));

  return (
    <KeyboardAvoidingView style={[styles.page, { paddingTop: insets.top }]}
      behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag" showsVerticalScrollIndicator={false}>
        <View style={[styles.logoSection, { height: logoHeight }]}>
          <Image source={require("../../../shared/assets/rifqLogo.png")} style={styles.logo} resizeMode="contain" />
        </View>
        <View style={[styles.panel, {
          paddingBottom: insets.bottom, paddingLeft: insets.left, paddingRight: insets.right,
          borderWidth,
        }]}>
          <View style={formStyle}>{children}</View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: "rgb(248, 239, 207)" },
  content: { flexGrow: 1 },
  logoSection: { paddingHorizontal: 20, flexShrink: 0 },
  logo: { width: "100%", height: "100%" },
  panel: {
    flexGrow: 1, flexShrink: 0, borderTopLeftRadius: 80, borderTopRightRadius: 80,
    backgroundColor: "#50382e", borderColor: "#50382e",
  },
});
