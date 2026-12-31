import Completion from "../../verification/Completion";
import useApplication from "../../verification/services/useApplication";
import MetricStrip from "../../../shared/components/MetricStrip";
import { type } from "../../../shared/theme/sage";
import SageScroll from "../../../shared/components/SageScroll";
import { useBookings, useClock } from "../../appointments/services/useAppointments";
import { Feedback } from "../../appointments/components/Controls";
import AppointmentCard from "../../appointments/components/AppointmentCard";
import { groupBookings } from "../../appointments/utils/schedule";
import { useContext } from "react";
import { StyleSheet, Pressable, View } from "react-native";
import { ServiceSurface } from "../../../shared/theme/ServiceTheme";
import { Context as AuthContext } from "../../auth/context/AuthContext";
import { styles } from "../../../shared/theme/rifqTheme";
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
  return <View style={{ gap: 10 }}>
    <HomeSectionHeader title="المواعيد" action="كل المواعيد" onPress={open} />
    <MetricStrip items={counts} />
  </View>;
}

export default function VeterinarianHomeScreen({ navigation }) {
  const { state: { profile, user } } = useContext(AuthContext);
  const source = useBookings();
  const application=useApplication(profile.uid);
  const now = useClock();
  const groups = groupBookings(source.rows, now);
  return <ServiceSurface edges={["top", "left", "right"]} style={home.page}>
    <View style={[homeStyles.headerRow, home.header]}>
      <Pressable accessibilityRole="button" accessibilityLabel="حسابي" onPress={() => navigation.navigate("Account")} style={homeStyles.avatarWrap}>
        <ProfilePhoto uri={user.photoURL} name={profile.name} size={38} />
      </Pressable>
      <View style={homeStyles.appNameWrap}>
        <Copy bold style={homeStyles.appName}>رفق</Copy>
        <View style={homeStyles.appBadge}><LineIcon name="paw" size={21} /></View>
      </View>
    </View>
    <SageScroll showsVerticalScrollIndicator={false} contentContainerStyle={[styles.content, home.content]}>
      {!application.loading && !application.error && <Completion profile={profile} request={application.rows[0]} navigation={navigation} />}
      <AppointmentSummary today={groups.today.length} requests={groups.pending.length}
        completed={groups.completed.length} open={() => navigation.navigate("Appointments")} />
      <Feedback source={source} />
      {!!groups.today.length && <Copy bold style={type.section}>مواعيد اليوم</Copy>}
      {groups.today.map(item => <AppointmentCard compact key={item.id} item={item} source={source} now={now} />)}
      {!!groups.pending.length && <Copy bold style={type.section}>طلبات الحجز</Copy>}
      {groups.pending.slice(0, 2).map(item => <AppointmentCard compact key={item.id} item={item} source={source} now={now} />)}
      <NearbyEmergencies navigation={navigation} />
    </SageScroll>
  </ServiceSurface>;
}

const home = StyleSheet.create({
  page: { flex: 1, ...styles.rtl },
  header: { maxWidth: styles.content.maxWidth, alignSelf: "center", marginBottom: 0, paddingVertical: 6 },
  content: { ...styles.rtl, paddingTop: 10, gap: 14 },
});
