import AccountChoice from "../components/AccountChoice";
import { authStyles as styles } from "../components/authStyles";
import LogoutButton from "../../../shared/components/LogoutButton";
import { useContext } from "react";
import { Context as AuthContext } from "../context/AuthContext";
import { Alert, Pressable, Text } from "react-native";
import AuthPage from "../components/AuthPage";

const choices = [
  {
    type: "personal",
    title: "حساب شخصي",
    description: "لأصحاب الحيوانات ومحبيها والمتطوعين.",
    icon: "paw",
  },
  {
    type: "professional",
    title: "حساب مهني",
    description: "للمهنيين العاملين في مجال الحيوانات.",
    icon: "sparkles",
  },
];

export default function AccountTypeScreen({ navigation }) {
  const { state, exitRegistration } = useContext(AuthContext);
  function goBack() {
    if (!state.user) return navigation.goBack();
    exitRegistration().catch(() => Alert.alert("تعذّر تسجيل الخروج. يرجى المحاولة مرة أخرى."));
  }
  return (
    <AuthPage formStyle={styles.form}>
      {state.user ? <LogoutButton onPress={goBack} /> : <Pressable accessibilityRole="button" onPress={goBack} style={styles.back}>
        <Text style={styles.backText}>رجوع</Text>
      </Pressable>}
      <Text style={styles.title}>إنشاء حساب</Text>
      <Text style={styles.subtitle}>اختر نوع الحساب</Text>
      {choices.map(choice => (
        <AccountChoice key={choice.type} title={choice.title} description={choice.description}
          icon={choice.icon} warm={choice.type === "professional"}
          onPress={() => choice.type === "personal"
            ? navigation.navigate("signup", { accountType: "personal", specialty: null })
            : navigation.navigate("professionalType")} />
      ))}
    </AuthPage>
  );
}
