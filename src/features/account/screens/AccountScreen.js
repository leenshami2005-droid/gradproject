import Button from "../../../shared/components/Button";
import FormInput from "../../../shared/components/FormInput";
import { Context as AuthContext } from "../../auth/context/AuthContext";
import PetCard from "../../pets/components/PetCard";
import { useState , useContext , useEffect } from "react";
import {
  Image,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TouchableOpacity,
  View,
   Alert
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { signOut } from "firebase/auth";
import { auth } from "../../../config/firebase";
import { PetsContext } from "../../pets/context/PetsContext";
import { accountTypes, specialtyLabel } from "../../auth/utils/registration";



const activityItems = [
  {
    icon: "☀",
    title: "بلاغاتي",
    route: "MyReports",
    description: "متابعة بلاغات الإنقاذ وعروض المساعدة",
    color: "#f9d8d0",
  },
  {
    icon: "▦",
    title: "المواعيد البيطرية المحجوزة",
    description: "موعد قادم في عيادة واحة الأليف، الأحد",
    color: "#ffdf9a",
  },
  {
    icon: "♧",
    title: "توثيق الحساب والشهادات",
    description: "ترخيص منقذ معتمد وسجل الخبرة المهنية",
    color: "#f9d8d0",
  },
  {
    icon: "♡",
    title: "منشوراتي ومفضلاتي في التبني",
    description: "٣ قطط محفوظة وقائمة متابعة المنازل",
    color: "#ffb8a8",
  },
  {
    icon: "▤",
    title: "مشاركاتي وتجاري المجتمعية",
    description: "١٤ نصيحة وتجربة منشورة في مجتمع رفق",
    color: "#eee9dc",
  },
];

const SettingRow = ({ icon, title, description, children, last = false }) => (
  <View style={[styles.settingRow, !last && styles.divider]}>
    <View style={styles.settingIcon}>
      <Text style={styles.settingIconText}>{icon}</Text>
    </View>
    <View style={styles.settingCopy}>
      <Text style={styles.rowTitle}>{title}</Text>
      <Text style={styles.rowDescription}>{description}</Text>
    </View>
    {children}
  </View>
);

const AccountScreen = ({ navigation }) => {
  const { state: authState, saveDisplayName } = useContext(AuthContext);
  const { user, profile, profileStatus } = authState;
  const accountTypeLabel = profileStatus === "error"
    ? null
    : accountTypes[profile?.accountType] || accountTypes.personal;
  const profileSpecialty = profile?.accountType === "professional"
    ? specialtyLabel(profile.specialty)
    : "";
  const displayName = user?.displayName?.trim();
  const [draft, setDraft] = useState(null);
  const [saving, setSaving] = useState(false);
  const [nameError, setNameError] = useState("");

  async function saveName() {
    if (saving || draft === null) return;
    if (!draft.trim()) {
      setNameError("أدخل اسمك.");
      return;
    }
    setSaving(true);
    setNameError("");
    try {
      await saveDisplayName(draft);
      setDraft(null);
    } catch {
      setNameError("تعذّر حفظ الاسم. تحقّق من الاتصال وحاول مجددًا.");
    } finally {
      setSaving(false);
    }
  }

  const {state , getPets} = useContext(PetsContext);

  useEffect(() => {
  getPets();
}, []);
const pets = state.pets;
  const petCount = pets.length.toLocaleString("ar");
  const [emergencyAlertsEnabled, setEmergencyAlertsEnabled] = useState(true);


  const handleLogout = async () => {
  try {
    await signOut(auth);
  } catch {
    Alert.alert("خطأ", "تعذر تسجيل الخروج");
  }
};
const confirmLogout = () => {
  Alert.alert(
    "تسجيل الخروج",
    "هل أنت متأكد من تسجيل الخروج؟",
    [
      {
        text: "إلغاء",
        style: "cancel"
      },
      {
        text: "تسجيل الخروج",
        style: "destructive",
        onPress: handleLogout
      }
    ]
  );
};

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView
        style={styles.scroll}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.content}
      >
        <View style={styles.profileCard}>
          <View style={styles.profileTop}>
            <Image
              source={{
                uri: "https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=500&q=80",
              }}
              style={styles.avatar}
            />
            <View style={styles.profileCopy}>
              <View style={styles.nameLine}>
                <Text style={styles.name} numberOfLines={2}>{displayName || "عضو في رفق"}</Text>
                {!!profile?.verificationStatus && profile.verificationStatus === "verified"
                  && <Text style={styles.verifiedBadge}>موثّق</Text>}
              </View>
              <Text style={styles.profileDetail}>عضو في مجتمع رفق منذ ٢٠٢٣</Text>
              {accountTypeLabel
                ? <Text style={styles.profileDetail}>{accountTypeLabel}</Text>
                : <Text style={[styles.profileDetail, styles.profileLoadError]}>تعذّر تحميل نوع الحساب.</Text>}
              {!!profileSpecialty && <Text style={styles.profileDetail}>{profileSpecialty}</Text>}
              {profile?.verificationStatus === "pending"
                && <Text style={styles.profilePending}>بانتظار التحقق</Text>}
              <Text style={styles.profileDetail}>
                🐾 {petCount} حيوانات · مستعدة للمساعدة الفورية
              </Text>
              <View style={styles.onlineLine}>
                <View style={styles.onlineDot} />
                <Text style={styles.onlineText}>متصلة الآن</Text>
              </View>
            </View>
            <TouchableOpacity
              accessibilityLabel="تعديل الاسم"
              accessibilityRole="button"
              disabled={draft !== null}
              onPress={() => {
                setNameError("");
                setDraft(displayName || "");
              }}
              style={styles.editButton}
            >
              <Text style={styles.editIcon}>✎</Text>
            </TouchableOpacity>
          </View>
          {draft !== null && (
            <View style={styles.nameEditor}>
              <FormInput label="الاسم" autoComplete="name" maxLength={80}
                value={draft} editable={!saving} onChangeText={setDraft}
                error={nameError} placeholder="اكتب اسمك" />
              <Text style={styles.profileDetail}>يظهر اسمك لصاحب البلاغ عند تقديم عرض مساعدة جديد.</Text>
              <View style={styles.nameActions}>
                <Button style={styles.nameAction} label={saving ? "جارٍ الحفظ…" : "حفظ الاسم"}
                  disabled={saving} onPress={saveName} />
                <Button style={styles.nameAction} label="إلغاء" tone="gold"
                  disabled={saving} onPress={() => setDraft(null)} />
              </View>
            </View>
          )}
          <View style={styles.statsRow}>
            <View style={styles.stat}>
              <Text style={styles.statValue}>{petCount}</Text>
              <Text style={styles.statLabel}>حيوانات مسجلة</Text>
            </View>
            <View style={styles.stat}>
              <Text style={styles.statValue}>٧</Text>
              <Text style={styles.statLabel}>حالات الإنقاذ</Text>
            </View>
            <View style={styles.stat}>
              <Text style={styles.statValue}>٤.٩ ★</Text>
              <Text style={styles.statLabel}>التقييم المجتمعي</Text>
            </View>
          </View>
        </View>

        <View style={styles.scoreCard}>
          <View style={styles.scoreTop}>
            <View style={styles.scoreNumberBox}>
              <Text style={styles.scoreNumber}>٪٩٨</Text>
            </View>
            <View style={styles.scoreCopy}>
              <Text style={styles.scoreTitle}>
                موثوقية المساعد (Helper Score)
              </Text>
              <Text style={styles.scoreDescription}>
                التزام عالي جداً بإنقاذ بلاغات SOS
              </Text>
            </View>
            <View style={styles.scoreIcon}>
              <Text style={styles.scoreIconText}>⬟</Text>
            </View>
          </View>
          <View style={styles.progressTrack}>
            <View style={styles.progressFill} />
          </View>
          <View style={styles.scoreFooter}>
            <Text style={styles.scoreFooterText}>٨ من ٨ استجابات حقيقية</Text>
            {profile?.verificationStatus === "verified"
              && <Text style={styles.scoreFooterText}>🏅 وسام مسعف فوري موثّق</Text>}
          </View>
        </View>

        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>حيواناتي المسجلة 🐰</Text>
          <TouchableOpacity onPress={() => navigation.navigate("MyPets")}>
            <Text style={styles.linkText}>عرض الكل ({petCount})</Text>
          </TouchableOpacity>
        </View>
        <View style={styles.petPreview}>
          {pets.slice(0, 2).map((pet) => (
            <PetCard key={pet.id} pet={pet} onPress={() => navigation.navigate("PetDetails", { petId: pet.id })} />
          ))}
          {pets.length === 0 && <Text style={styles.petEmpty}>لم تضف أي حيوان أليف بعد.</Text>}
        </View>
        <TouchableOpacity
          style={styles.addPetButton}
          onPress={() => navigation.navigate("AddPet")}
        >
          <Text style={styles.addPetText}>⊕ إضافة حيوان أليف جديد لملفك</Text>
        </TouchableOpacity>

        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>نشاطاتي وسجلاتي في رفق ▣</Text>
        </View>
        <View style={styles.listCard}>
          {activityItems.map((item, index) => (
            <TouchableOpacity
              key={item.title}
              onPress={item.route ? () => navigation.navigate(item.route) : undefined}
              style={[
                styles.listRow,
                index !== activityItems.length - 1 && styles.divider,
              ]}
            >
              <View style={styles.rowChevron}>
                <Text style={styles.chevronText}>‹</Text>
              </View>
              <View style={styles.rowCopy}>
                <View style={styles.activityTitleLine}>
                  <Text style={styles.rowTitle}>{item.title}</Text>
                  {item.badge ? (
                    <Text style={styles.verifiedBadge}>{item.badge}</Text>
                  ) : null}
                </View>
                <Text style={styles.rowDescription}>{item.description}</Text>
              </View>
              <View
                style={[styles.activityIcon, { backgroundColor: item.color }]}
              >
                <Text style={styles.activityIconText}>{item.icon}</Text>
              </View>
            </TouchableOpacity>
          ))}
        </View>

        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>إعدادات التطبيق والدعم ⚙</Text>
        </View>
        <View style={styles.listCard}>
          <SettingRow
            icon="♧"
            title="تنبيهات طوارئ النطاق الجغرافي"
            description="إشعار عند وجود حالات حرجة في محيط ٥ كم"
          >
            <Switch
              value={emergencyAlertsEnabled}
              onValueChange={setEmergencyAlertsEnabled}
              trackColor={{ false: "#d7d0c3", true: "#806000" }}
              thumbColor="#fff8e9"
            />
          </SettingRow>
          <SettingRow
            icon="♙"
            title="إرشادات السلامة والدعم الفني"
            description="التعامل الآمن مع الحيوانات ومساعدة فريق رفق"
          >
            <View style={styles.rowChevron}>
              <Text style={styles.chevronText}>‹</Text>
            </View>
          </SettingRow>
          <SettingRow
            icon="文"
            title="لغة التطبيق"
            description="العربية (الافتراضية)"
            last
          >
            <TouchableOpacity>
              <Text style={styles.changeText}>تغيير</Text>
            </TouchableOpacity>
          </SettingRow>
        </View>

        <TouchableOpacity
          style={styles.logoutButton}
          onPress={confirmLogout}
        >
          <Text style={styles.logoutText}>⇥ تسجيل الخروج من الحساب</Text>
        </TouchableOpacity>
        <Text style={styles.footerTitle}>رفق 🐾 · منصة رعاية وإنقاذ الحيوانات</Text>
        <Text style={styles.footerDescription}>
          الإصدار ٢.٤.٠ · صنع بكل حب للحيوانات الأليفة
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#fcf8ed",
  },
  scroll: { flex: 1, minHeight: 0 },
  content: {
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 36,
  },
  profileCard: {
    backgroundColor: "#fff",
    borderColor: "#49332b",
    borderWidth: 2,
    borderRadius: 15,
    padding: 15,
    marginBottom: 20,
    shadowColor: "#49332b",
    shadowOffset: { width: 4, height: 5 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 4,
  },
  profileTop: {
    flexDirection: "row-reverse",
    alignItems: "center",
    gap: 10,
  },
  avatar: {
    width: 64,
    height: 64,
    borderRadius: 14,
    borderWidth: 2,
    borderColor: "#49332b",
  },
  profileCopy: {
    flex: 1,
    alignItems: "flex-end",
  },
  nameActions: { flexDirection: "row-reverse", gap: 8 },
  nameAction: { flex: 1 },
  nameEditor: { gap: 8, marginTop: 12 },
  nameLine: {
    flexDirection: "row-reverse",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 5,
    marginBottom: 3,
  },
  name: {
    flexShrink: 1,
    color: "#211d19",
    fontSize: 17,
    fontWeight: "800",
    writingDirection: "rtl",
  },
  activeBadge: {
    overflow: "hidden",
    color: "#765b50",
    backgroundColor: "#f8ded5",
    borderRadius: 10,
    paddingHorizontal: 7,
    paddingVertical: 2,
    fontSize: 10,
    writingDirection: "rtl",
  },
  profileDetail: {
    color: "#806b60",
    fontSize: 11,
    lineHeight: 17,
    textAlign: "right",
    writingDirection: "rtl",
  },
  profilePending: {
    color: "#8a6424",
    fontSize: 13,
    textAlign: "right",
    writingDirection: "rtl",
    fontWeight: "700",
  },
  profileLoadError: {
    color: "#a33c28",
  },
  onlineLine: {
    flexDirection: "row-reverse",
    alignItems: "center",
    gap: 5,
    marginTop: 2,
  },
  onlineDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: "#07976b",
  },
  onlineText: {
    color: "#69564c",
    fontSize: 10,
  },
  editButton: {
    width: 42,
    height: 42,
    borderWidth: 1.5,
    borderColor: "#49332b",
    borderRadius: 13,
    backgroundColor: "#f5f0e5",
    alignItems: "center",
    justifyContent: "center",
  },
  editIcon: {
    color: "#211d19",
    fontSize: 25,
    lineHeight: 28,
  },
  statsRow: {
    flexDirection: "row-reverse",
    gap: 7,
    borderTopWidth: 1,
    borderTopColor: "#e5ded2",
    marginTop: 13,
    paddingTop: 7,
  },
  stat: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#f7f3e9",
    borderRadius: 12,
    minHeight: 56,
  },
  statValue: {
    color: "#856000",
    fontSize: 16,
    fontWeight: "800",
  },
  statLabel: {
    color: "#806b60",
    fontSize: 10,
    textAlign: "center",
    writingDirection: "rtl",
  },
  scoreCard: {
    backgroundColor: "#ffdfa0",
    borderColor: "#49332b",
    borderWidth: 2,
    borderRadius: 14,
    padding: 13,
    marginBottom: 21,
    shadowColor: "#49332b",
    shadowOffset: { width: 4, height: 5 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 4,
  },
  scoreTop: {
    flexDirection: "row-reverse",
    alignItems: "center",
    gap: 9,
  },
  scoreNumberBox: {
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: "#49332b",
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  scoreNumber: {
    color: "#806000",
    fontSize: 20,
    fontWeight: "900",
  },
  scoreCopy: {
    flex: 1,
    alignItems: "flex-end",
  },
  scoreTitle: {
    color: "#211d19",
    fontSize: 13,
    fontWeight: "800",
    textAlign: "right",
    writingDirection: "rtl",
  },
  scoreDescription: {
    color: "#624d39",
    fontSize: 11,
    textAlign: "right",
    writingDirection: "rtl",
  },
  scoreIcon: {
    width: 39,
    height: 39,
    borderWidth: 1.5,
    borderColor: "#49332b",
    borderRadius: 12,
    backgroundColor: "#fff",
    alignItems: "center",
    justifyContent: "center",
  },
  scoreIconText: {
    color: "#806000",
    fontSize: 22,
  },
  progressTrack: {
    height: 10,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "#49332b",
    borderRadius: 6,
    backgroundColor: "#fff8e8",
    marginTop: 10,
  },
  progressFill: {
    width: "98%",
    height: "100%",
    backgroundColor: "#886300",
    borderRadius: 5,
  },
  scoreFooter: {
    flexDirection: "row-reverse",
    justifyContent: "space-between",
    gap: 8,
    marginTop: 8,
  },
  scoreFooterText: {
    color: "#6d563b",
    fontSize: 10,
    writingDirection: "rtl",
  },
  sectionHeader: {
    flexDirection: "row-reverse",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 9,
  },
  sectionTitle: {
    color: "#211d19",
    fontSize: 17,
    fontWeight: "800",
    textAlign: "right",
    writingDirection: "rtl",
  },
  linkText: {
    color: "#806000",
    fontSize: 11,
    fontWeight: "700",
    writingDirection: "rtl",
  },
  petPreview: { gap: 8, marginBottom: 10, direction: "rtl" },
  petEmpty: { color: "#806b60", textAlign: "right", writingDirection: "rtl" },
  addPetButton: {
    alignItems: "center",
    borderWidth: 1.5,
    borderColor: "#49332b",
    borderStyle: "dashed",
    borderRadius: 11,
    paddingVertical: 10,
    marginBottom: 27,
  },
  addPetText: {
    color: "#211d19",
    fontSize: 13,
    fontWeight: "700",
    writingDirection: "rtl",
  },
  listCard: {
    overflow: "hidden",
    backgroundColor: "#fff",
    borderColor: "#49332b",
    borderWidth: 2,
    borderRadius: 14,
    marginBottom: 25,
    shadowColor: "#49332b",
    shadowOffset: { width: 3, height: 4 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 4,
  },
  listRow: {
    minHeight: 78,
    flexDirection: "row-reverse",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  divider: {
    borderBottomWidth: 1,
    borderBottomColor: "#e6e1d8",
  },
  rowChevron: {
    width: 26,
    alignItems: "center",
    justifyContent: "center",
  },
  chevronText: {
    color: "#806b60",
    fontSize: 28,
    lineHeight: 30,
  },
  rowCopy: {
    flex: 1,
    alignItems: "flex-end",
  },
  activityTitleLine: {
    flexDirection: "row-reverse",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 5,
  },
  rowTitle: {
    color: "#211d19",
    fontSize: 13,
    fontWeight: "800",
    textAlign: "right",
    writingDirection: "rtl",
  },
  rowDescription: {
    color: "#806b60",
    fontSize: 11,
    lineHeight: 16,
    textAlign: "right",
    writingDirection: "rtl",
    marginTop: 2,
  },
  verifiedBadge: {
    overflow: "hidden",
    color: "#128065",
    backgroundColor: "#d5f4e8",
    borderRadius: 4,
    paddingHorizontal: 4,
    paddingVertical: 1,
    fontSize: 9,
    fontWeight: "700",
  },
  activityIcon: {
    width: 39,
    height: 39,
    borderWidth: 1,
    borderColor: "#49332b",
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  activityIconText: {
    color: "#633d30",
    fontSize: 22,
    fontWeight: "700",
  },
  settingRow: {
    minHeight: 80,
    flexDirection: "row-reverse",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  settingIcon: {
    width: 39,
    height: 39,
    borderWidth: 1,
    borderColor: "#49332b",
    borderRadius: 12,
    backgroundColor: "#f5f0e5",
    alignItems: "center",
    justifyContent: "center",
  },
  settingIconText: {
    color: "#211d19",
    fontSize: 19,
  },
  settingCopy: {
    flex: 1,
    alignItems: "flex-end",
  },
  changeText: {
    color: "#806000",
    fontSize: 11,
    fontWeight: "700",
  },
  logoutButton: {
    minHeight: 55,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#f7f3e9",
    borderColor: "#49332b",
    borderWidth: 2,
    borderRadius: 13,
    marginTop: 2,
    marginBottom: 17,
    shadowColor: "#49332b",
    shadowOffset: { width: 3, height: 4 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 4,
  },
  logoutText: {
    color: "#c33e26",
    fontSize: 15,
    fontWeight: "800",
    writingDirection: "rtl",
  },
  footerTitle: {
    color: "#806b60",
    fontSize: 13,
    fontWeight: "700",
    textAlign: "center",
    writingDirection: "rtl",
  },
  footerDescription: {
    color: "#a18b7e",
    fontSize: 11,
    textAlign: "center",
    writingDirection: "rtl",
    marginTop: 3,
  },
});

export default AccountScreen;
