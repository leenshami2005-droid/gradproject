import LogoutButton from "../../../shared/components/LogoutButton";
import { useContext, useRef, useState } from "react";
import {
  ActivityIndicator, Modal, Pressable, StyleSheet, Text, TextInput, View,
} from "react-native";
import AuthPage from "../components/AuthPage";
import PasswordToggle from "../components/PasswordToggle";
import LocationPickerScreen from "../../sos/screens/LocationPickerScreen";
import { Context as AuthContext } from "../context/AuthContext";
import { accountTypes, isProfessionalSpecialty, normalizeRegistration, specialtyLabel } from "../utils/registration";

export default function SignupScreen({ navigation, route }) {
  const { state: authState, signup, retrySignup, exitRegistration, reloadProfile } = useContext(AuthContext);
  const [name, setName] = useState(authState.signupDraft?.name ?? "");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [clinicName, setClinicName] = useState("");
  const [clinicLocation, setClinicLocation] = useState(null);
  const [passwordVisible, setPasswordVisible] = useState(false);
  const [confirmPasswordVisible, setConfirmPasswordVisible] = useState(false);
  const [clinicPickerOpen, setClinicPickerOpen] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const submissionInFlight = useRef(false);

  const completing = Boolean(authState.user);
  const pendingDraft = authState.signupPending && !authState.signupDraft?.needsAccountType
    ? authState.signupDraft : null;
  const accountType = pendingDraft ? pendingDraft.accountType : route.params?.accountType;
  const specialty = pendingDraft ? pendingDraft.specialty : route.params?.specialty ?? null;
  const isVeterinarian = accountType === "professional" && specialty === "veterinarian";
  const nameValue = pendingDraft?.name ?? name;
  const emailValue = completing ? authState.user?.email ?? email : email;
  const clinicNameValue = pendingDraft?.clinic?.name ?? clinicName;
  const clinicLocationValue = pendingDraft?.clinic?.location ?? clinicLocation;

  function selectedClinic() {
    return isVeterinarian
      ? { name: clinicNameValue, location: clinicLocationValue }
      : undefined;
  }

  async function handleSignup() {
    if (loading || submissionInFlight.current) return;
    setError("");
    const registration = {
      name: nameValue, accountType, specialty,
      ...(isVeterinarian ? { clinic: selectedClinic() } : {}),
    };
    try {
      normalizeRegistration(registration);
    } catch (validationError) {
      setError(validationError.message);
      return;
    }

    if (!completing) {
      if (!nameValue.trim() || !email.trim() || !password || !confirmPassword) {
        setError("يرجى تعبئة جميع الحقول.");
        return;
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
        setError("يرجى إدخال بريد إلكتروني صحيح.");
        return;
      }
      if (password !== confirmPassword) {
        setError("كلمتا المرور غير متطابقتين.");
        return;
      }
      if (password.length < 6) {
        setError("كلمة المرور يجب أن تكون 6 أحرف على الأقل.");
        return;
      }
    }

    submissionInFlight.current = true;
    setLoading(true);
    try {
      if (completing) {
        await retrySignup(registration);
      } else {
        await signup({ ...registration, email: email.trim(), password });
      }
    } catch (caught) {
      if (caught?.pendingProfile || authState.signupPending) {
        setError("تم إنشاء حساب الدخول، لكن تعذّر حفظ ملفك. بياناتك محفوظة؛ اضغط إعادة المحاولة.");
      } else {
        switch (caught?.code) {
          case "auth/email-already-in-use":
            setError("البريد الإلكتروني مستخدم بالفعل.");
            break;
          case "auth/invalid-email":
            setError("يرجى إدخال بريد إلكتروني صحيح.");
            break;
          case "auth/weak-password":
            setError("كلمة المرور ضعيفة جداً.");
            break;
          case "auth/network-request-failed":
            setError("تعذّر الاتصال. تحقق من الإنترنت وحاول مرة أخرى.");
            break;
          case "auth/too-many-requests":
            setError("محاولات كثيرة، يرجى المحاولة لاحقاً.");
            break;
          default:
            setError(caught?.message || "حدث خطأ، يرجى المحاولة مرة أخرى.");
        }
      }
    } finally {
      submissionInFlight.current = false;
      setLoading(false);
    }
  }

  async function leaveRegistration() {
    try {
      await exitRegistration();
    } catch {
      setError("تعذّر تسجيل الخروج. يرجى المحاولة مرة أخرى.");
    }
  }

  const signOutButton = <LogoutButton darkPanel onPress={leaveRegistration} />;

  if (completing && authState.profileError && !pendingDraft) {
    return (
      <AuthPage formStyle={styles.form} borderWidth={2}>
        {signOutButton}
        <Text style={styles.error}>{error || "تعذّر تحميل ملف الحساب. تحقق من الاتصال وحاول مجددًا."}</Text>
        <Pressable style={styles.signupButton} onPress={reloadProfile}>
          <Text style={styles.signupButtonText}>إعادة المحاولة</Text>
        </Pressable>
      </AuthPage>
    );
  }

  const validSelection = Object.hasOwn(accountTypes, accountType)
    && (accountType === "personal" ? specialty === null : isProfessionalSpecialty(specialty));

  return (
    <AuthPage formStyle={styles.form} borderWidth={2}>
      {pendingDraft ? signOutButton : (
        <Pressable accessibilityRole="button" onPress={() => navigation.goBack()} style={styles.back}>
          <Text style={styles.backText}>رجوع</Text>
        </Pressable>
      )}
      <Text style={styles.title}>إنشاء حساب جديد</Text>
      <Text style={styles.subtitle}>انضم إلى مجتمع رفق</Text>
      <View style={styles.selection}>
        <Text style={styles.selectionTitle}>{accountTypes[accountType] || "نوع الحساب غير محدد"}</Text>
        {!!specialty && <Text style={styles.selectionDetail}>{specialtyLabel(specialty)}</Text>}
        {specialty === "rescuer" && <Text style={styles.selectionDetail}>
          بعد إنشاء الحساب، اختر «استكمال التسجيل المهني» من الرئيسية لإرسال مؤهلاتك للمراجعة.
        </Text>}
        {pendingDraft && <Text style={styles.pendingLabel}>استكمال التسجيل المحفوظ</Text>}
      </View>

      <Text style={styles.label}>الاسم</Text>
      <Input value={nameValue} onChangeText={setName} placeholder="اكتب اسمك" editable={!loading && !pendingDraft}
        autoComplete="name" maxLength={80} />
      <Text style={styles.label}>البريد الإلكتروني</Text>
      <Input value={emailValue}
        onChangeText={setEmail} placeholder="example@rifq.sa" editable={!loading && !completing}
        autoCapitalize="none" autoComplete="email" keyboardType="email-address" />

      {!completing && <>
        <Text style={styles.label}>كلمة المرور</Text>
        <View style={styles.inputContainer}>
          <PasswordToggle visible={passwordVisible} onPress={() => setPasswordVisible(value => !value)} />
          <Input container={false} value={password} onChangeText={setPassword} placeholder="••••••••" editable={!loading}
            autoCapitalize="none" autoComplete="new-password" secureTextEntry={!passwordVisible} />
        </View>
        <Text style={styles.label}>تأكيد كلمة المرور</Text>
        <View style={styles.inputContainer}>
          <PasswordToggle field="تأكيد كلمة المرور" visible={confirmPasswordVisible}
            onPress={() => setConfirmPasswordVisible(value => !value)} />
          <Input container={false} value={confirmPassword} onChangeText={setConfirmPassword} placeholder="••••••••"
            editable={!loading} autoCapitalize="none" autoComplete="new-password"
            secureTextEntry={!confirmPasswordVisible} />
        </View>
      </>}

      {isVeterinarian && <>
        <Text style={styles.label}>اسم العيادة البيطرية</Text>
        <Input value={clinicNameValue} onChangeText={setClinicName} placeholder="اكتب اسم العيادة"
          editable={!loading && !pendingDraft} maxLength={100} />
        <Text style={styles.label}>موقع العيادة على الخريطة</Text>
        <Pressable accessibilityRole="button" disabled={loading || Boolean(pendingDraft)}
          onPress={() => setClinicPickerOpen(true)}
          style={styles.locationButton}>
          <Text style={styles.locationText}>
            {clinicLocationValue
              ? `${clinicLocationValue.latitude.toFixed(5)}، ${clinicLocationValue.longitude.toFixed(5)}`
              : "تحديد موقع العيادة"}
          </Text>
        </Pressable>
      </>}

      {!validSelection && <Text style={styles.error}>يرجى اختيار نوع الحساب من الخطوات السابقة.</Text>}
      {error || pendingDraft ? <Text style={styles.error}>
        {error || "لم يكتمل حفظ ملفك. اضغط إعادة المحاولة لاستكمال التسجيل."}
      </Text> : null}
      <Pressable disabled={loading || !validSelection} onPress={handleSignup}
        style={[styles.signupButton, loading && styles.disabled]}>
        {loading ? <ActivityIndicator size="small" color="#50382e" />
          : <Text style={styles.signupButtonText}>{pendingDraft ? "إعادة المحاولة" : completing ? "استكمال التسجيل" : "إنشاء حساب"}</Text>}
      </Pressable>
      {!completing && (
        <Pressable accessibilityRole="link" onPress={() => navigation.navigate("login")} hitSlop={8}>
          <Text style={styles.loginPrompt}>لديك حساب؟ <Text style={styles.loginAction}>تسجيل الدخول</Text></Text>
        </Pressable>
      )}
      <Modal visible={clinicPickerOpen} animationType="slide" onRequestClose={() => setClinicPickerOpen(false)}>
        <LocationPickerScreen title="موقع العيادة البيطرية" markerTitle="العيادة البيطرية"
          onClose={() => setClinicPickerOpen(false)}
          onConfirm={location => {
            setClinicLocation({ latitude: location.latitude, longitude: location.longitude });
            setClinicPickerOpen(false);
          }} />
      </Modal>
    </AuthPage>
  );
}

function Input({ value, onChangeText, placeholder, editable, container = true, ...props }) {
  const input = (
    <TextInput value={value} onChangeText={onChangeText} placeholder={placeholder}
      placeholderTextColor="#a99c8b" editable={editable} style={styles.input}
      textAlign="right" textContentType={props.secureTextEntry ? "newPassword" : undefined} {...props} />
  );
  return container ? <View style={styles.inputContainer}>{input}</View> : input;
}

const styles = StyleSheet.create({
  form: { flexGrow: 1, paddingHorizontal: 22, paddingTop: 22, paddingBottom: 28, gap: 10 },
  back: { alignSelf: "flex-start", minHeight: 40, justifyContent: "center", paddingHorizontal: 8 },
  backText: { color: "#fff8ec", fontSize: 15, writingDirection: "rtl" },
  title: { color: "#fff8ec", fontSize: 25, fontFamily: "RifqBold", textAlign: "right", writingDirection: "rtl" },
  subtitle: { color: "#d9c9b3", fontSize: 15, fontFamily: "RifqRegular", textAlign: "right", writingDirection: "rtl" },
  selection: { padding: 12, gap: 3, alignItems: "stretch", marginVertical: 3 },
  selectionTitle: { color: "#d9c9b3", fontSize: 17, fontFamily: "RifqRegular", textAlign: "right", writingDirection: "rtl" },
  selectionDetail: { color: "#fff8ec", fontSize: 14, fontFamily: "RifqRegular", textAlign: "right", writingDirection: "rtl" },
  pendingLabel: { color: "#fff8ec", fontSize: 13, fontFamily: "RifqRegular", textAlign: "right", writingDirection: "rtl" },
  label: { color: "#fff8ec", fontSize: 15, fontFamily: "RifqBold", textAlign: "right", writingDirection: "rtl" },
  inputContainer: { minHeight: 54, flexDirection: "row", alignItems: "center", backgroundColor: "rgb(248, 239, 207)", borderRadius: 19, paddingHorizontal: 13 },
  input: { flex: 1, minHeight: 50, color: "rgb(80, 56, 46)", fontSize: 15, paddingHorizontal: 9, writingDirection: "rtl" },
  locationButton: { minHeight: 50, justifyContent: "center", paddingHorizontal: 14, borderRadius: 17, backgroundColor: "#dce9d9" },
  locationText: { color: "#50382e", fontSize: 15, fontFamily: "RifqRegular", textAlign: "right", writingDirection: "rtl" },
  error: { color: "#ffc7c0", textAlign: "right", writingDirection: "rtl" },
  signupButton: { minHeight: 58, flexDirection: "row-reverse", alignItems: "center", justifyContent: "center", backgroundColor: "#f6c650", borderRadius: 21, gap: 12, marginTop: 8 },
  disabled: { opacity: 0.6 },
  signupButtonText: { color: "rgb(80, 56, 46)", fontSize: 20, fontFamily: "RifqBold", writingDirection: "rtl" },
  loginPrompt: { color: "#fff8ec", fontSize: 14, textAlign: "right", writingDirection: "rtl" },
  loginAction: { color: "#f6c650", fontFamily: "RifqBold" },
});
