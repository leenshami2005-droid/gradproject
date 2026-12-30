import LogoutButton from "../../../shared/components/LogoutButton";
import { useContext } from "react";
import { Context as AuthContext } from "../context/AuthContext";
import { Alert, Pressable, StyleSheet, Text, View } from "react-native";
import AuthPage from "../components/AuthPage";

const choices = [
  {
    type: "personal",
    title: "حساب شخصي",
    description: "لأصحاب الحيوانات ومحبيها والمتطوعين.",
    icon: "🐾",
    color: "#f6c650",
  },
  {
    type: "professional",
    title: "حساب مهني",
    description: "للمهنيين العاملين في مجال الحيوانات.",
    icon: "✦",
    color: "#dce9d9",
  },
];

export default function AccountTypeScreen({ navigation }) {
  const { state, exitRegistration } = useContext(AuthContext);
  function goBack() {
    if (!state.user) return navigation.goBack();
    exitRegistration().catch(() => Alert.alert("تعذّر تسجيل الخروج. يرجى المحاولة مرة أخرى."));
  }
  return (
    <AuthPage formStyle={styles.content}>
      {state.user ? <LogoutButton darkPanel onPress={goBack} /> : <Pressable accessibilityRole="button" onPress={goBack} style={styles.back}>
        <Text style={styles.backText}>رجوع</Text>
      </Pressable>}
      <Text style={styles.title}>إنشاء حساب</Text>
      <Text style={styles.subtitle}>اختر نوع الحساب</Text>
      {choices.map(choice => (
        <Pressable key={choice.type} accessibilityRole="button"
          onPress={() => choice.type === "personal"
            ? navigation.navigate("signup", { accountType: "personal", specialty: null })
            : navigation.navigate("professionalType")}
          style={[styles.card, { backgroundColor: choice.color }]}>
          <View style={styles.copy}>
            <Text style={styles.cardTitle}>{choice.title}</Text>
            <Text style={styles.description}>{choice.description}</Text>
          </View>
          <View style={styles.iconWrap}><Text style={styles.icon}>{choice.icon}</Text></View>
        </Pressable>
      ))}
    </AuthPage>
  );
}

const styles = StyleSheet.create({
  content: { flexGrow: 1, justifyContent: "center", paddingHorizontal: 22, paddingVertical: 28, gap: 14 },
  back: { alignSelf: "flex-start", minHeight: 44, justifyContent: "center", paddingHorizontal: 8 },
  backText: { color: "#fff8ec", fontSize: 16, writingDirection: "rtl" },
  title: { color: "#fff8ec", fontSize: 28, fontFamily: "RifqBold", textAlign: "right", writingDirection: "rtl" },
  subtitle: { color: "#d9c9b3", fontSize: 18, fontFamily: "RifqRegular", textAlign: "right", writingDirection: "rtl", marginBottom: 8 },
  card: { minHeight: 122, width: "100%", borderRadius: 24, padding: 18, flexDirection: "row-reverse", alignItems: "center", gap: 14 },
  copy: { flex: 1, gap: 7 },
  cardTitle: { color: "#50382e", fontSize: 21, fontFamily: "RifqBold", textAlign: "right", writingDirection: "rtl" },
  description: { color: "#514238", fontSize: 15, lineHeight: 23, fontFamily: "RifqRegular", textAlign: "right", writingDirection: "rtl" },
  iconWrap: { width: 52, height: 52, borderRadius: 26, backgroundColor: "#fff9ee99", alignItems: "center", justifyContent: "center" },
  icon: { fontSize: 26 },
});
