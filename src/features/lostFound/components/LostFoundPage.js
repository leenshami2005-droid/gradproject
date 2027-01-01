import SageScroll from "../../../shared/components/SageScroll";
import { KeyboardAvoidingView, Platform, Pressable, StyleSheet, View } from "react-native";
import { ServiceSurface, useServiceTheme } from "../../../shared/theme/ServiceTheme";
import Copy from "../../../shared/components/Copy";
import { colors, styles as theme } from "../../../shared/theme/rifqTheme";
import Icon from "./LostFoundIcon";

export default function LostFoundPage({ title, onBack, children }) {
  const surface = useServiceTheme();
  return (
    <ServiceSurface edges={["top", "left", "right"]} style={[theme.page, styles.page]}>
      <KeyboardAvoidingView style={theme.fill} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <SageScroll keyboardShouldPersistTaps="handled" contentContainerStyle={[theme.content, styles.content]}>
          <View style={theme.row}>
            <Pressable accessibilityRole="button" accessibilityLabel="رجوع" onPress={onBack} style={[styles.back, surface.control]}>
              <Icon name="back" color={colors.ink} />
            </Pressable>
            <Copy bold style={[theme.title, surface.title, theme.fill]}>{title}</Copy>
          </View>
          {children}
        </SageScroll>
      </KeyboardAvoidingView>
    </ServiceSurface>
  );
}

const styles = StyleSheet.create({
  page: { backgroundColor: "#f5f0e7" },
  content: { maxWidth: 680, ...theme.rtl },
  back: {
    width: 44, height: 44, borderRadius: 22, backgroundColor: "#e9d9cf",
    alignItems: "center", justifyContent: "center",
  },
});
