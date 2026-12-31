import { Image, KeyboardAvoidingView, Platform, Pressable, ScrollView, View } from "react-native";
import { ServiceSurface, useServiceTheme } from "../../../shared/theme/ServiceTheme";
import Copy from "../../../shared/components/Copy";
import { styles } from "../../../shared/theme/rifqTheme";

export default function PetPage({ title, action, onBack, children, hideLogo = false }) {
  return (
    <ServiceSurface style={styles.page}>
      <ScreenHeader title={title} action={action} onBack={onBack} hideLogo={hideLogo} />
      <KeyboardAvoidingView style={styles.fill} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
          {children}
        </ScrollView>
      </KeyboardAvoidingView>
    </ServiceSurface>
  );
}

function ScreenHeader({ title, action, onBack, hideLogo }) {
  const surface = useServiceTheme();
  return (
    <View style={[styles.row, styles.header]}>
      <View style={styles.headerSide}>
        <Pressable style={styles.back}
          onPress={onBack}>
          <Copy bold style={[styles.heading, styles.center]}>→</Copy>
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
