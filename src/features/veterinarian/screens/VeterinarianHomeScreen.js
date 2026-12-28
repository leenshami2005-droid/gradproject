import { useBookings, useClock } from "../../appointments/services/useAppointments";
import { Feedback } from "../../appointments/components/Controls";
import AppointmentCard from "../../appointments/components/AppointmentCard";
import { groupBookings } from "../../appointments/utils/schedule";
import { useContext } from "react";
import { StyleSheet, Pressable, ScrollView, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Context as AuthContext } from "../../auth/context/AuthContext";
import { colors, styles } from "../../../shared/theme/rifqTheme";
import { homeStyles } from "../../../shared/components/HomeHeader";
import Copy from "../../../shared/components/Copy";
import HomeSectionHeader from "../components/HomeSectionHeader";
import ProfilePhoto from "../components/ProfilePhoto";
import LineIcon from "../../../shared/components/LineIcon";
import NearbyEmergencies from "../components/NearbyEmergencies";

function AppointmentSummary({ today = 0, requests = 0, completed = 0, open }) {
  const counts = [
    ["مواعيد اليوم", today],
    ["طلبات الحجز", requests],
    ["المكتملة", completed],
  ];
  return <View>
    <HomeSectionHeader title="المواعيد" action="كل المواعيد" onPress={open} />
    <View style={home.counts}>
      {counts.map(([label, count]) =>
        <View key={label} style={home.stat} accessible accessibilityLabel={label + "، " + count}>
          <Copy bold style={home.number}>{count}</Copy>
          <Copy style={home.label}>{label}</Copy>
        </View>)}
    </View>
  </View>;
}

export default function VeterinarianHomeScreen({ navigation }) {
  const { state: { profile, user } } = useContext(AuthContext);
  const source = useBookings();
  const now = useClock();
  const groups = groupBookings(source.rows, now);
  return <SafeAreaView edges={["top", "left", "right"]} style={home.page}>
    <View style={[homeStyles.headerRow, home.header]}>
      <Pressable accessibilityRole="button" accessibilityLabel="حسابي" onPress={() => navigation.navigate("Account")} style={homeStyles.avatarWrap}>
        <ProfilePhoto uri={user.photoURL} name={profile.name} size={38} />
      </Pressable>
      <View style={homeStyles.appNameWrap}>
        <Copy bold style={homeStyles.appName}>رفق</Copy>
        <View style={homeStyles.appBadge}><LineIcon name="paw" size={21} /></View>
      </View>
    </View>
    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={[styles.content, home.content]}>
      <AppointmentSummary today={groups.today.length} requests={groups.pending.length}
        completed={groups.completed.length} open={() => navigation.navigate("Appointments")} />
      <Feedback source={source} />
      {!!groups.today.length && <Copy bold>مواعيد اليوم</Copy>}
      {groups.today.map(item => <AppointmentCard compact key={item.id} item={item} source={source} now={now} />)}
      {!!groups.pending.length && <Copy bold>طلبات الحجز</Copy>}
      {groups.pending.slice(0, 2).map(item => <AppointmentCard compact key={item.id} item={item} source={source} now={now} />)}
        <View style={{height:10}}></View>
      <NearbyEmergencies navigation={navigation} />
    </ScrollView>
  </SafeAreaView>;
}

const home = StyleSheet.create({
  page: { flex: 1, backgroundColor: "#f5f0e7" },
  header: { maxWidth: styles.content.maxWidth, alignSelf: "center", marginBottom: 0, paddingVertical: 6 },
  content: { ...styles.rtl, paddingTop: 14, gap: 10 },
  counts: { flexDirection: "row", gap: 8 },
  stat: {
    ...styles.fill, alignItems: "center", justifyContent: "center", paddingHorizontal: 4,
    paddingVertical: 10, backgroundColor: colors.white, borderRadius: 14,
    borderWidth: StyleSheet.hairlineWidth, borderColor: colors.line,
  },
  number: { fontSize: 24, lineHeight: 31, textAlign: "center" },
  label: { fontSize: 13, lineHeight: 19, color: colors.muted, textAlign: "center" },
});
