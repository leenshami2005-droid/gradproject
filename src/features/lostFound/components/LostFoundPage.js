import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Copy from "../../../shared/components/Copy";
import { colors, styles as theme } from "../../../shared/theme/rifqTheme";
import Icon from "./LostFoundIcon";

export default function LostFoundPage({ title, onBack, children }) {
  return (
    <SafeAreaView edges={["top", "left", "right"]} style={[theme.page, styles.page]}>
      <KeyboardAvoidingView style={theme.fill} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={[theme.content, styles.content]}>
          <View style={theme.row}>
            <Pressable accessibilityRole="button" accessibilityLabel="رجوع" onPress={onBack} style={styles.back}>
              <Icon name="back" color={colors.ink} />
            </Pressable>
            <Copy bold style={[theme.title, theme.fill]}>{title}</Copy>
          </View>
          {children}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  page: { backgroundColor: "#f5f0e7" },
  content: { maxWidth: 680, direction: "rtl" },
  back: {
    width: 44, height: 44, borderRadius: 22, backgroundColor: "#e9d9cf",
    alignItems: "center", justifyContent: "center",
  },
});
