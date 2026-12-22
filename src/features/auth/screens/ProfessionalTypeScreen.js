import { Pressable, StyleSheet, Text, View } from "react-native";
import AuthPage from "../components/AuthPage";
import { professionalSpecialties } from "../utils/registration";

export default function ProfessionalTypeScreen({ navigation }) {
  return (
    <AuthPage formStyle={styles.content}>
      <Pressable accessibilityRole="button" onPress={() => navigation.goBack()} style={styles.back}>
        <Text style={styles.backText}>رجوع</Text>
      </Pressable>
      <Text style={styles.title}>اختر نوع حسابك المهني</Text>
      {professionalSpecialties.map(item => (
        <Pressable key={item.id} accessibilityRole="button"
          onPress={() => navigation.navigate("signup", { accountType: "professional", specialty: item.id })}
          style={styles.row}>
          <View style={styles.copy}>
            <Text style={styles.rowTitle}>{item.label}</Text>
            <Text style={styles.subtitle}>{item.subtitle}</Text>
          </View>
          <View style={styles.iconWrap}><Text style={styles.icon}>{item.icon}</Text></View>
          <Text style={styles.chevron}>‹</Text>
        </Pressable>
      ))}
    </AuthPage>
  );
}

const styles = StyleSheet.create({
  content: { flexGrow: 1, justifyContent: "center", paddingHorizontal: 20, paddingVertical: 26, gap: 14 },
  back: { alignSelf: "flex-start", minHeight: 44, justifyContent: "center", paddingHorizontal: 8 },
  backText: { color: "#fff8ec", fontSize: 16, writingDirection: "rtl" },
  title: { color: "#fff8ec", fontSize: 25, lineHeight: 35, fontFamily: "RifqBold", textAlign: "center", writingDirection: "rtl", marginBottom: 8 },
  row: { minHeight: 108, width: "100%", padding: 14, gap: 9, flexDirection: "row-reverse", alignItems: "center", borderRadius: 22, backgroundColor: "#dce9d9" },
  copy: { flex: 1, alignItems: "flex-end" },
  rowTitle: { color: "#50382e", fontSize: 17, lineHeight: 26, fontFamily: "RifqBold", textAlign: "right", writingDirection: "rtl" },
  subtitle: { color: "#514238", fontSize: 13, lineHeight: 20, fontFamily: "RifqRegular", textAlign: "right", writingDirection: "rtl" },
  iconWrap: { width: 48, height: 48, borderRadius: 24, alignItems: "center", justifyContent: "center", backgroundColor: "#ffffff99" },
  icon: { fontSize: 24 },
  chevron: { color: "#56705b", fontSize: 25 },
});
