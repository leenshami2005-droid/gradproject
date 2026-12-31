import SageScroll from "../../../shared/components/SageScroll";
import LineIcon from "../../../shared/components/LineIcon";
import { ArabicLayout } from "../../../shared/theme/AdminLayout";
import { Image, KeyboardAvoidingView, Platform, Pressable, View } from "react-native";
import { ServiceSurface, useServiceTheme } from "../../../shared/theme/ServiceTheme";
import Copy from "../../../shared/components/Copy";
import { styles } from "../../../shared/theme/rifqTheme";

export default function PetPage({ title, action, onBack, children, hideLogo = false }) {
  return (
    <ArabicLayout.Provider value={true}><ServiceSurface style={styles.page}>
      <ScreenHeader title={title} action={action} onBack={onBack} hideLogo={hideLogo} />
      <KeyboardAvoidingView style={styles.fill} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <SageScroll keyboardShouldPersistTaps="handled" contentContainerStyle={[styles.content, styles.rtl]}>
          {children}
        </SageScroll>
      </KeyboardAvoidingView>
    </ServiceSurface></ArabicLayout.Provider>
  );
}

function ScreenHeader({ title, action, onBack, hideLogo }) {
  const surface = useServiceTheme();
  return (
    <View style={[styles.row, styles.header]}>
      <View style={styles.headerSide}>
        <Pressable accessibilityRole="button" accessibilityLabel="رجوع" style={[styles.back, surface.control, { borderRadius: 22, alignItems: "center" }]}
          onPress={onBack}>
          <LineIcon name="back" />
        </Pressable>
      </View>
      <Copy bold style={[styles.title, surface.title, styles.fill]}>{title}</Copy>
      <View style={styles.headerSide}>
        {action ?? (!hideLogo && (
          <Image source={require("../../../shared/assets/rifqLogo.png")} style={styles.logo} resizeMode="contain" />
        ))}
      </View>
    </View>
  );
}
