import LineIcon from "../../../shared/components/LineIcon";
import { tone } from "../../../shared/theme/sage";
import { authStyles as styles } from "../components/authStyles";
import LogoutButton from "../../../shared/components/LogoutButton";
import { useContext, useRef, useState } from "react";
import {
  ActivityIndicator, Modal, Pressable, Text, TextInput, View,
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
  const [address,setAddress]=useState("");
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
      ? { name: clinicNameValue, location: clinicLocationValue, address:pendingDraft?.clinic?.address ?? address }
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

  const signOutButton = <LogoutButton onPress={leaveRegistration} />;

  if (completing && authState.profileError && !pendingDraft) {
    return (
      <AuthPage formStyle={styles.form} compact>
        {signOutButton}
        <Text style={styles.error}>{error || "تعذّر تحميل ملف الحساب. تحقق من الاتصال وحاول مجددًا."}</Text>
        <Pressable style={styles.primary} onPress={reloadProfile}>
          <Text style={styles.primaryText}>إعادة المحاولة</Text>
        </Pressable>
      </AuthPage>
    );
  }

  const validSelection = Object.hasOwn(accountTypes, accountType)
    && (accountType === "personal" ? specialty === null : isProfessionalSpecialty(specialty));

  return (
    <AuthPage formStyle={styles.form} compact>
      {pendingDraft ? signOutButton : (
        <Pressable accessibilityRole="button" onPress={() => navigation.goBack()} style={styles.back}>
          <Text style={styles.backText}>رجوع</Text>
        </Pressable>
      )}
      <Text style={styles.title}>إنشاء حساب جديد</Text>
      <View style={styles.selection}>
        <Text style={styles.selectionTitle}>{accountTypes[accountType] || "نوع الحساب غير محدد"}</Text>
        {!!specialty && <Text style={styles.selectionDetail}>{specialtyLabel(specialty)}</Text>}
        {specialty === "rescuer" && <Text style={styles.selectionDetail}>
          بعد إنشاء الحساب، اختر «استكمال المعلومات» من الرئيسية لإرسال مؤهلاتك للمراجعة.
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
          <LineIcon name="pin" color={tone.forest} />
          <Text style={styles.locationText}>
            {clinicLocationValue
              ? pendingDraft?.clinic?.address || address || "تم تحديد الموقع · تغيير الموقع"
              : "تحديد موقع العيادة"}
          </Text>
        </Pressable>
      </>}

      {!validSelection && <Text style={styles.error}>يرجى اختيار نوع الحساب من الخطوات السابقة.</Text>}
      {error || pendingDraft ? <Text style={styles.error}>
        {error || "لم يكتمل حفظ ملفك. اضغط إعادة المحاولة لاستكمال التسجيل."}
      </Text> : null}
      <Pressable disabled={loading || !validSelection} onPress={handleSignup}
        style={[styles.primary, loading && styles.disabled]}>
        {loading ? <ActivityIndicator size="small" color={tone.light} />
          : <Text style={styles.primaryText}>{pendingDraft ? "إعادة المحاولة" : completing ? "استكمال التسجيل" : "إنشاء حساب"}</Text>}
      </Pressable>
      {!completing && (
        <Pressable accessibilityRole="link" onPress={() => navigation.navigate("login")} hitSlop={8}>
          <Text style={styles.prompt}>لديك حساب؟ <Text style={styles.link}>تسجيل الدخول</Text></Text>
        </Pressable>
      )}
      <Modal visible={clinicPickerOpen} animationType="slide" onRequestClose={() => setClinicPickerOpen(false)}>
        <LocationPickerScreen hint="حدّد موقع العيادة على الخريطة." initialLocation={clinicLocationValue} title="موقع العيادة البيطرية" markerTitle="العيادة البيطرية"
          onClose={() => setClinicPickerOpen(false)}
          onConfirm={(location,result) => {
            setAddress((result?.formattedAddress || [result?.city,result?.district,result?.street].filter(Boolean).join("، ")).slice(0,250));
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
      placeholderTextColor={tone.placeholder} selectionColor={tone.forest} editable={editable} style={styles.input}
      textAlign="right" textContentType={props.secureTextEntry ? "newPassword" : undefined} {...props} />
  );
  return container ? <View style={styles.inputContainer}>{input}</View> : input;
}
