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
  TouchableOpacity,
  View,
} from "react-native";

const LoginScreen = ({ navigation }) => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [passwordVisible, setPasswordVisible] = useState(false);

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
            <Text style={styles.label}>البريد الإلكتروني أو رقم الجوال</Text>
            <View style={styles.inputContainer}>
              <TextInput
                accessibilityLabel="البريد الإلكتروني أو رقم الجوال"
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

            <View style={styles.passwordLabelRow}>
              <Text style={styles.forgotPassword}>نسيت كلمة المرور؟</Text>
              <Text style={styles.label}>كلمة المرور</Text>
            </View>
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
                autoComplete="current-password"
                onChangeText={setPassword}
                placeholder="••••••••"
                placeholderTextColor="#a99c8b"
                returnKeyType="done"
                secureTextEntry={!passwordVisible}
                style={styles.input}
                textAlign="right"
                textContentType="password"
                value={password}
              />


            </View>

            <TouchableOpacity 
            onPress={()=>{navigation.navigate("inapp")}}
            style={styles.loginButton}>
              <Text style={styles.loginButtonText}>تسجيل الدخول</Text>
              <Text accessibilityElementsHidden style={styles.loginArrow}>
                ←
              </Text>
            </TouchableOpacity>
            <Text style={styles.signupPrompt}>
              ليس لديك حساب؟{" "}
              <Text
                accessibilityRole="button"
                onPress={() => navigation.navigate("signup")}
                style={styles.signupAction}
              >
                إنشاء حساب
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
    flex:1,
    width: "100%",
    
  },
  bottom: {
    borderColor:"rgb(80, 56, 46)",
    borderWidth:1,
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
    paddingTop: 42,
    paddingBottom: 28,
    gap: 16,
  },
  label: {
    color: "#fff8ec",
    fontSize: 18,
    fontWeight: "700",
    textAlign: "right",
    writingDirection: "rtl",
  },
  inputContainer: {
    minHeight: 76,
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgb(248, 239, 207)",
    borderRadius: 27,
    paddingHorizontal: 24,
  },
  input: {
    flex: 1,
    minHeight: 68,
    color: "rgb(80, 56, 46)",
    fontSize: 18,
    paddingHorizontal: 12,
    writingDirection: "rtl",
  },
  inputIcon: {
    color: "#9b8b76",
    fontSize: 25,
    marginLeft: 3,
  },
  passwordLabelRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 10,
  },
  forgotPassword: {
    color: "#f6c650",
    fontSize: 15,
    fontWeight: "700",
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
    fontSize: 26,
  },
  loginButton: {
    minHeight: 80,
    flexDirection: "row-reverse",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#f6c650",
    borderRadius: 28,
    gap: 16,
    marginTop: 32,
  },
  loginButtonText: {
    color: "rgb(80, 56, 46)",
    fontSize: 25,
    fontWeight: "800",
    writingDirection: "rtl",
  },
  loginArrow: {
    color: "rgb(80, 56, 46)",
    fontSize: 28,
    fontWeight: "700",
  },
  signupPrompt: {
    color: "#fff8ec",
    fontSize: 15,
    textAlign: "center",
    writingDirection: "rtl",
    marginTop: 4,
  },
  signupAction: {
    color: "#f6c650",
    fontWeight: "800",
  },
});

export default LoginScreen;
