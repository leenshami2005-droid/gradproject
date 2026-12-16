import { useContext, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import AuthPage from "../components/AuthPage";
import PasswordToggle from "../components/PasswordToggle";

import { Context as AuthContext } from "../context/AuthContext";

const SignupScreen = ({ navigation }) => {
  const { signup } = useContext(AuthContext);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordVisible, setPasswordVisible] = useState(false);
  const [confirmPasswordVisible, setConfirmPasswordVisible] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSignup = async () => {
    if (loading) return;

    setError("");

    if (!name.trim() || !email.trim() || !password || !confirmPassword) {
      setError("يرجى تعبئة جميع الحقول");
      return;
    }

    if (password !== confirmPassword) {
      setError("كلمتا المرور غير متطابقتين");
      return;
    }

    if (password.length < 6) {
      setError("كلمة المرور يجب أن تكون 6 أحرف على الأقل");
      return;
    }

    setLoading(true);
    try {
      await signup(email.trim(), password, name);
    } catch (err) {
      switch (err.code) {
        case "auth/email-already-in-use":
          setError("البريد الإلكتروني مستخدم بالفعل");
          break;

        case "auth/invalid-email":
          setError("يرجى إدخال بريد إلكتروني صحيح");
          break;

        case "auth/weak-password":
          setError("كلمة المرور ضعيفة جداً");
          break;

        case "auth/network-request-failed":
          setError("يرجى التحقق من اتصالك بالإنترنت");
          break;

        case "auth/too-many-requests":
          setError("محاولات كثيرة، يرجى المحاولة لاحقاً");
          break;

        default:
          setError("حدث خطأ، يرجى المحاولة مرة أخرى");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthPage formStyle={styles.form} borderWidth={2}>
      <Text style={styles.title}>إنشاء حساب جديد</Text>
      <Text style={styles.subtitle}>انضم إلى مجتمع رفق</Text>

      <Text style={styles.label}>الاسم</Text>
      <View style={styles.inputContainer}>
        <TextInput
          autoComplete="name"
          maxLength={80}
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
        <PasswordToggle
          visible={passwordVisible}
          onPress={() => setPasswordVisible(visible => !visible)}
        />
        <TextInput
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
        <PasswordToggle
          field="تأكيد كلمة المرور"
          visible={confirmPasswordVisible}
          onPress={() => setConfirmPasswordVisible(visible => !visible)}
        />
        <TextInput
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

      {error === "" ? null : (
        <Text style={{ color: "red", textAlign: "center" }}>
          {error}
        </Text>
      )}
      <Pressable
        disabled={loading}
        onPress={handleSignup}
        style={styles.signupButton}
      >
        {loading ? (
          <ActivityIndicator size="small" color="#50382e" />
        ) : (
          <Text style={styles.signupButtonText}>إنشاء حساب</Text>
        )}
      </Pressable>

      <Pressable accessibilityRole="link" onPress={() => navigation.goBack()} hitSlop={8}>
        <Text style={styles.loginPrompt}>
          لديك حساب؟ <Text style={styles.loginAction}>تسجيل الدخول</Text>
        </Text>
      </Pressable>
    </AuthPage>
  );
};

const styles = StyleSheet.create({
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
