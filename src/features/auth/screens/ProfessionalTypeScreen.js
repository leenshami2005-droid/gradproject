import AccountChoice from "../components/AccountChoice";
import { authStyles as styles } from "../components/authStyles";
import { Pressable, Text } from "react-native";
import AuthPage from "../components/AuthPage";
import { professionalSpecialties } from "../utils/registration";

export default function ProfessionalTypeScreen({ navigation }) {
  return (
    <AuthPage formStyle={styles.form}>
      <Pressable accessibilityRole="button" onPress={() => navigation.goBack()} style={styles.back}>
        <Text style={styles.backText}>رجوع</Text>
      </Pressable>
      <Text style={styles.title}>اختر نوع حسابك المهني</Text>
      {professionalSpecialties.map(item => (
        <AccountChoice key={item.id} title={item.label} description={item.subtitle}
          icon={item.id === "veterinarian" ? "clinic" : "paw"} warm={item.id === "rescuer"}
          onPress={() => navigation.navigate("signup", { accountType: "professional", specialty: item.id })} />
      ))}
    </AuthPage>
  );
}
