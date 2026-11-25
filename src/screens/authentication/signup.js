import { useState } from "react";
import {
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";

const SignupScreen = ({ navigation }) => {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordVisible, setPasswordVisible] = useState(false);
  const [confirmPasswordVisible, setConfirmPasswordVisible] = useState(false);

  return (
    <View style={styles.safeArea}>
      <KeyboardAvoidingView
        style={styles.container}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <View style={styles.logoSection}>
          <Image
            source={require("../../../assets/image.png")}
            style={styles.logo}
            resizeMode="contain"
          />
        </View>

        <View style={styles.bottom}>
          <ScrollView
            contentContainerStyle={styles.form}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            <Text style={styles.title}>إنشاء حساب جديد</Text>
            <Text style={styles.subtitle}>انضم إلى مجتمع رفق</Text>

            <Text style={styles.label}>الاسم</Text>
            <View style={styles.inputContainer}>
              <TextInput
                accessibilityLabel="الاسم"
                autoComplete="name"
                autoCorrect={false}
                onChangeText={setName}
                placeholder="اكتب اسمك"
                placeholderTextColor="#a99c8b"
                returnKeyType="next"
                style={styles.input}
                textAlign="right"
                value={name}
              />
            </View>

            <Text style={styles.label}>البريد الإلكتروني</Text>
            <View style={styles.inputContainer}>
              <TextInput
                accessibilityLabel="البريد الإلكتروني"
                autoCapitalize="none"
                autoComplete="email"
                autoCorrect={false}
                keyboardType="email-address"
                onChangeText={setEmail}
                placeholder="example@rifq.sa"
                placeholderTextColor="#a99c8b"
                returnKeyType="next"
                style={styles.input}
                textAlign="right"
                textContentType="emailAddress"
                value={email}
              />
            </View>

            <Text style={styles.label}>كلمة المرور</Text>
            <View style={styles.inputContainer}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={
                  passwordVisible ? "إخفاء كلمة المرور" : "إظهار كلمة المرور"
                }
                onPress={() => setPasswordVisible((visible) => !visible)}
                style={styles.visibilityButton}
              >
                <Text style={styles.visibilityIcon}>
                  {passwordVisible ? "◉" : "◎"}
                </Text>
              </Pressable>
              <TextInput
                accessibilityLabel="كلمة المرور"
                autoCapitalize="none"
                autoComplete="new-password"
                onChangeText={setPassword}
                placeholder="••••••••"
                placeholderTextColor="#a99c8b"
                returnKeyType="done"
                secureTextEntry={!passwordVisible}
                style={styles.input}
                textAlign="right"
                textContentType="newPassword"
                value={password}
              />
            </View>

            <Text style={styles.label}>تأكيد كلمة المرور</Text>
            <View style={styles.inputContainer}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={
                  confirmPasswordVisible
                    ? "إخفاء تأكيد كلمة المرور"
                    : "إظهار تأكيد كلمة المرور"
                }
                onPress={() =>
                  setConfirmPasswordVisible((visible) => !visible)
                }
                style={styles.visibilityButton}
              >
                <Text style={styles.visibilityIcon}>
                  {confirmPasswordVisible ? "◉" : "◎"}
                </Text>
              </Pressable>
              <TextInput
                accessibilityLabel="تأكيد كلمة المرور"
                autoCapitalize="none"
                autoComplete="new-password"
                onChangeText={setConfirmPassword}
                placeholder="••••••••"
                placeholderTextColor="#a99c8b"
                returnKeyType="done"
                secureTextEntry={!confirmPasswordVisible}
                style={styles.input}
                textAlign="right"
                textContentType="newPassword"
                value={confirmPassword}
              />
            </View>

            <View style={styles.signupButton}>
              <Text style={styles.signupButtonText}>إنشاء حساب</Text>
              <Text accessibilityElementsHidden style={styles.buttonArrow}>
                ←
              </Text>
            </View>

            <Text style={styles.loginPrompt}>
              لديك حساب؟{" "}
              <Text
                accessibilityRole="button"
                onPress={() => navigation.goBack()}
                style={styles.loginAction}
              >
                تسجيل الدخول
              </Text>
            </Text>
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </View>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "rgb(248, 239, 207)",
  },
  container: {
    flex: 1,
    alignItems: "center",
    backgroundColor: "rgb(248, 239, 207)",
  },
  logoSection: {
    flex: 1,
    width: "100%",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 20,
  },
  logo: {
    flex: 1,
    width: "100%",
  },
  bottom: {
    borderColor:"rgb(80, 56, 46)",
    borderWidth:2,
    flex: 2,
    width: "100%",
    borderTopLeftRadius: 80,
    borderTopRightRadius: 80,
    overflow: "hidden",
    backgroundColor: "rgb(80, 56, 46)",
  },
  form: {
    flexGrow: 1,
    justifyContent: "center",
    paddingHorizontal: 24,
    paddingTop: 30,
    paddingBottom: 28,
    gap: 12,
  },
  title: {
    color: "#fff8ec",
    fontSize: 27,
    fontWeight: "800",
    textAlign: "center",
    writingDirection: "rtl",
  },
  subtitle: {
    color: "#d9c9b3",
    fontSize: 17,
    fontWeight: "600",
    textAlign: "center",
    writingDirection: "rtl",
    marginBottom: 10,
  },
  label: {
    color: "#fff8ec",
    fontSize: 17,
    fontWeight: "700",
    textAlign: "right",
    writingDirection: "rtl",
  },
  inputContainer: {
    minHeight: 65,
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgb(248, 239, 207)",
    borderRadius: 25,
    paddingHorizontal: 20,
  },
  input: {
    flex: 1,
    minHeight: 58,
    color: "rgb(80, 56, 46)",
    fontSize: 17,
    paddingHorizontal: 10,
    writingDirection: "rtl",
  },
  visibilityButton: {
    minWidth: 42,
    minHeight: 48,
    alignItems: "center",
    justifyContent: "center",
  },
  visibilityIcon: {
    color: "#8e816e",
    fontSize: 25,
  },
  signupButton: {
    minHeight: 72,
    flexDirection: "row-reverse",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#f6c650",
    borderRadius: 27,
    gap: 14,
    marginTop: 18,
  },
  signupButtonText: {
    color: "rgb(80, 56, 46)",
    fontSize: 23,
    fontWeight: "800",
    writingDirection: "rtl",
  },
  buttonArrow: {
    color: "rgb(80, 56, 46)",
    fontSize: 27,
    fontWeight: "700",
  },
  loginPrompt: {
    color: "#fff8ec",
    fontSize: 15,
    textAlign: "center",
    writingDirection: "rtl",
    marginTop: 4,
  },
  loginAction: {
    color: "#f6c650",
    fontWeight: "800",
  },
});

export default SignupScreen;
