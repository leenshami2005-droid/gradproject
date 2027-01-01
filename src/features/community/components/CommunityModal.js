import { tone, design } from "../../../shared/theme/sage";
import { KeyboardAvoidingView, Platform, Modal, Pressable, StyleSheet, View } from "react-native";
import Copy from "../../../shared/components/Copy";
import { colors, styles as theme } from "../../../shared/theme/rifqTheme";

export default function CommunityModal({ visible, onClose, onDismiss, title, children, contentStyle }) {
  return (
    <Modal visible={visible} transparent onDismiss={onDismiss} animationType="fade" onRequestClose={onClose}>
      <KeyboardAvoidingView style={theme.fill} behavior={Platform.OS === "ios" ? "padding" : "height"}>
        <Pressable accessible={false}
          style={[theme.overlay, { paddingHorizontal: 14 }]} onPress={onClose}>
          <Pressable accessible={false} style={[styles.panel, contentStyle]} onPress={event => event.stopPropagation()}>
            <View style={styles.header}>
              <Copy bold style={[theme.heading, theme.fill]}>{title}</Copy>
              <Pressable accessibilityRole="button" accessibilityLabel="إغلاق" onPress={onClose}
                style={styles.close}>
                <Copy bold style={styles.closeText}>×</Copy>
              </Pressable>
            </View>
            {children}
          </Pressable>
        </Pressable>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  panel: {
    width: "100%", maxWidth: 560, maxHeight: "92%", padding: 18,
    borderRadius: design.panelRadius, backgroundColor: tone.ivory, boxShadow: design.shadow, gap: 14, ...theme.rtl,
  },
  header: { flexDirection: "row", alignItems: "center", gap: 8 },
  close: { width: 44, height: 44, borderRadius: 22, backgroundColor: tone.leafTint, alignItems: "center", justifyContent: "center" },
  closeText: { color: colors.muted, fontSize: 25 },
});
