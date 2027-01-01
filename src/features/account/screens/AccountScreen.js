import { RescueInbox } from "../../impact/Confirmations";
import { PersonalImpact } from "../../impact/ImpactPanels";
import { useContext, useState, useEffect } from "react";
import { Pressable, ScrollView, useWindowDimensions, View } from "react-native";
import AccountView, { AccountCard, Option } from "../components/AccountView";
import Copy from "../../../shared/components/Copy";
import { styles } from "../../../shared/theme/rifqTheme";
import VeterinarianAccountView from "../../veterinarian/components/VeterinarianAccountView";
import useHelperStats from "../../sos/hooks/useHelperStats";
import { Context as AuthContext } from "../../auth/context/AuthContext";
import PetCard from "../../pets/components/PetCard";
import { confirmLogout } from "../../../shared/components/LogoutButton";
import { PetsContext } from "../../pets/context/PetsContext";
import { accountTypes, isVeterinarian, specialtyLabel } from "../../auth/utils/registration";

function PersonalOptions({ uid, navigation, personal }) {
  const { state: { pets }, getPets } = useContext(PetsContext);
  const { width } = useWindowDimensions();
  const reliability = useHelperStats(uid);
  useEffect(() => { getPets(); }, [getPets]);
  const home = screen => navigation.navigate("Homescreen", { screen, initial: false });

  return <>
    <AccountCard title="إدارة الحساب">
      {personal && <>
        <Option icon="calendar" label="حجوزاتي" onPress={() => navigation.navigate("MyAppointments")} />
        <Option icon="inbox" label="بلاغاتي" onPress={() => navigation.navigate("MyReports")} />
        <Option icon="pin" label="بلاغاتي عن المفقودات والمعثورات" onPress={() => home("MyLostFound")} />
        <Option icon="heart" label="إعلانات وطلبات التبني" onPress={() => home("Adoption")} />
      </>}
    </AccountCard>
    <View style={styles.stack}>
      <View style={[styles.row, styles.rtl, {justifyContent:"space-between"}]}>
        <Copy bold style={styles.heading}>حيواناتي</Copy>
        <Pressable accessibilityRole="button" hitSlop={10} onPress={() => navigation.navigate("MyPets")}>
          <Copy bold={false} style={[styles.muted,{fontSize:13}]}>عرض المزيد</Copy>
        </Pressable>
      </View>
      {!!pets.length && <ScrollView horizontal style={styles.rtl} showsHorizontalScrollIndicator={false}
        contentContainerStyle={[styles.rtl, { flexGrow: 1, gap: 12, paddingVertical: 6 }]}>
        {pets.map(pet => <View key={pet.id} style={{ width: Math.min(320, width - 54) }}>
          <PetCard pet={pet} onPress={() => navigation.navigate("PetDetails", { petId: pet.id })} />
        </View>)}
      </ScrollView>}
      {!pets.length && <Copy style={styles.muted}>لم تضف أي حيوان أليف بعد.</Copy>}
      <Option icon="plus" label="إضافة حيوان أليف" onPress={() => navigation.navigate("AddPet")} />
    </View>
    <AccountCard title="موثوقية المساعد">
      <View style={{ paddingVertical: 12 }}>
        <Copy>المساعدات المؤكدة · {reliability.completedCount ?? "—"}</Copy>
        <Copy style={styles.muted}>{reliability.ratingCount
          ? `التقييم · ${reliability.average?.toFixed(1)} من ٥ (${reliability.ratingCount})`
          : reliability.label}</Copy>
      </View>
    </AccountCard>
  </>;
}

const AccountScreen = ({ navigation }) => {
  const { state: authState, saveDisplayName } = useContext(AuthContext);
  const { user, profile, profileStatus } = authState;
  const vet = isVeterinarian(profile);
  const rescuer = profile?.specialty === "rescuer";
  const displayName = (vet || rescuer ? profile.name : user?.displayName?.trim()) || profile?.name;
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

  const shared = {
    profile: { ...profile, uid: user.uid, email: user.email || profile?.email, name: displayName || "عضو في رفق" },
    photoURL: user.photoURL, draft, setDraft, saving, nameError, saveName, confirmLogout,
    editName: () => { setNameError(""); setDraft(displayName || ""); },
  };
  if (vet) return <VeterinarianAccountView {...shared}
    openVerification={() => navigation.navigate("Verification")}
    openClinic={() => navigation.navigate("ClinicManagement")} />;
  if (rescuer) return <AccountView {...shared} role="منقذ حيوانات"
    openVerification={() => navigation.navigate("Application")}>
    <RescueInbox />
  </AccountView>;

  return <AccountView {...shared} pawClearance role={profileStatus === "error" ? "تعذّر تحميل نوع الحساب." : specialtyLabel(profile?.specialty) || accountTypes.personal}>
    <PersonalImpact uid={user.uid} />
    <PersonalOptions uid={user.uid} navigation={navigation} personal={profile?.accountType === "personal"} />
  </AccountView>;
};

export default AccountScreen;
