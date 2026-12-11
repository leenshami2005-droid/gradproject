import { Image, KeyboardAvoidingView, Platform, Pressable, ScrollView, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Copy from "../common/Copy";
import { styles } from "../../theme/petsTheme";

export default function PetPage({ title, action, onBack, children, hideLogo = false }) {
  return (
    <SafeAreaView style={styles.page}>
      <ScreenHeader title={title} action={action} onBack={onBack} hideLogo={hideLogo} />
      <KeyboardAvoidingView style={styles.fill} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
          {children}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function ScreenHeader({ title, action, onBack, hideLogo }) {
  return (
    <View style={[styles.row, styles.header]}>
      <View style={styles.headerSide}>
        <Pressable accessibilityRole="button" accessibilityLabel="رجوع" style={styles.back}
          onPress={onBack}>
          <Copy bold style={[styles.heading, styles.center]}>→</Copy>
        </Pressable>
      </View>
      <Copy accessibilityRole="header" bold style={[styles.title, styles.center, styles.fill]}>{title}</Copy>
      <View style={styles.headerSide}>
        {action ?? (!hideLogo && (
          <Image source={require("../../../assets/image.png")} style={styles.logo} resizeMode="contain" />
        ))}
      </View>
    </View>
  );
}
