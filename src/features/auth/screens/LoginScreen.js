import { tone } from "../../../shared/theme/sage";
import { authStyles as styles } from "../components/authStyles";
import { useState } from "react";
import { sendPasswordResetEmail, signInWithEmailAndPassword } from "firebase/auth";
import {
  ActivityIndicator,
  Alert,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import AuthPage from "../components/AuthPage";
import PasswordToggle from "../components/PasswordToggle";
import { auth } from "../../../config/firebase";

const LoginScreen = ({ navigation }) => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [passwordVisible, setPasswordVisible] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [resetLoading, setResetLoading] = useState(false);

  const handleLogin = async () => {
    if (loading || resetLoading) return;

    const trimmedEmail = email.trim();
    setError("");

    if (!trimmedEmail || !password) {
      setError("يرجى إدخال البريد الإلكتروني وكلمة المرور.");
      return;
    }

    setLoading(true);
    try {
      await signInWithEmailAndPassword(auth, trimmedEmail, password);
    } catch (err) {
      switch (err?.code) {
        case "auth/invalid-credential":
        case "auth/invalid-login-credentials":
          setError("البريد الإلكتروني أو كلمة المرور غير صحيحة.");
          break;
        case "auth/invalid-email":
          setError("يرجى إدخال بريد إلكتروني صحيح.");
          break;
        case "auth/user-not-found":
          setError("لا يوجد حساب بهذا البريد الإلكتروني.");
          break;
        case "auth/wrong-password":
          setError("كلمة المرور غير صحيحة.");
          break;
        case "auth/user-disabled":
          setError("تم تعطيل هذا الحساب.");
          break;
        case "auth/network-request-failed":
          setError("تعذّر الاتصال. تحقق من اتصال الإنترنت وحاول مرة أخرى.");
          break;
        case "auth/too-many-requests":
          setError("تم إجراء محاولات كثيرة. يرجى المحاولة لاحقًا.");
          break;
        default:
          setError("حدث خطأ غير متوقع أثناء تسجيل الدخول. يرجى المحاولة مرة أخرى.");
      }
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPassword = async () => {
    if (loading || resetLoading) return;

    setError("");

    if (!email.trim()) {
      setError("يرجى إدخال البريد الإلكتروني.");
      return;
    }

    setResetLoading(true);
    try {
      await sendPasswordResetEmail(auth, email.trim());
    } catch (err) {
      switch (err?.code) {
        case "auth/user-not-found":
        case "auth/user-disabled":
          break;
        case "auth/invalid-email":
          setError("يرجى إدخال بريد إلكتروني صحيح.");
          return;
        case "auth/network-request-failed":
          setError("تعذّر الاتصال. تحقق من اتصال الإنترنت وحاول مرة أخرى.");
          return;
        case "auth/too-many-requests":
          setError("تم إجراء محاولات كثيرة. يرجى المحاولة لاحقًا.");
          return;
        default:
          setError("حدث خطأ أثناء طلب إعادة تعيين كلمة المرور. يرجى المحاولة مرة أخرى.");
          return;
      }
    } finally {
      setResetLoading(false);
    }

    Alert.alert(
      "إعادة تعيين كلمة المرور",
      "إذا كان البريد الإلكتروني مرتبطاً بحساب، سيصلك رابط لإعادة تعيين كلمة المرور."
    );
  };

  return (
    <AuthPage formStyle={styles.form}>
      <Text accessibilityRole="header" style={styles.title}>تسجيل الدخول</Text>
      <Text style={styles.label}>البريد الإلكتروني</Text>
      <View style={styles.inputContainer}>
        <TextInput
          autoCapitalize="none"
          autoComplete="email"
          autoCorrect={false}
          keyboardType="email-address"
          onChangeText={setEmail}
          placeholder="example@rifq.sa"
          placeholderTextColor={tone.placeholder} selectionColor={tone.forest}
          returnKeyType="next"
          style={styles.input}
          textAlign="right"
          textContentType="emailAddress"
          value={email}
        />
      </View>

      <View style={styles.passwordLabelRow}>
        <Text
          disabled={loading || resetLoading}
          accessibilityRole="button"
          onPress={handleForgotPassword}
          style={styles.forgotPassword}
        >
          {resetLoading ? "جاري الإرسال..." : "نسيت كلمة المرور؟"}
        </Text>
        <Text style={styles.label}>كلمة المرور</Text>
      </View>
      <View style={styles.inputContainer}>
        <PasswordToggle
          visible={passwordVisible}
          onPress={() => setPasswordVisible(visible => !visible)}
        />
        <TextInput
          autoCapitalize="none"
          autoComplete="current-password"
          onChangeText={setPassword}
          placeholder="••••••••"
          placeholderTextColor={tone.placeholder} selectionColor={tone.forest}
          returnKeyType="done"
          secureTextEntry={!passwordVisible}
          style={styles.input}
          textAlign="right"
          textContentType="password"
          value={password}
        />
      </View>

      {error ? <Text style={styles.error}>{error}</Text> : null}
      <TouchableOpacity
        onPress={handleLogin}
        disabled={loading || resetLoading}
        accessibilityRole="button"
        style={[styles.primary, (loading || resetLoading) && styles.disabled]}
      >
        {loading ? (
          <ActivityIndicator size="small" color={tone.light} />
        ) : (
          <Text style={styles.primaryText}>تسجيل الدخول</Text>
        )}
      </TouchableOpacity>
      <Text style={styles.prompt}>
        ليس لديك حساب؟{" "}
        <Text
          accessibilityRole="link"
          onPress={() => navigation.navigate("accountType")}
          style={styles.link}
        >
          إنشاء حساب
        </Text>
      </Text>
    </AuthPage>
  );
};

export default LoginScreen;
