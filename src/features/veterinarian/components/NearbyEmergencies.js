import { useCallback, useContext, useMemo, useState } from "react";
import { Pressable, View } from "react-native";
import { useFocusEffect } from "@react-navigation/native";
import { Context as AuthContext } from "../../auth/context/AuthContext";
import { LocationContext } from "../../../shared/context/LocationContext";
import { SOSContext } from "../../sos/context/SOSContext";
import { sortByDistance } from "../../../shared/utils/locationUtils";
import { canOffer, reportAddress, reportDate } from "../../sos/utils/rescueOffers";
import { caseTypeLabels } from "../../sos/constants/reportTypes";
import { rescueStatuses } from "../../sos/utils/rescueLifecycle";
import RescueArt from "../../sos/components/RescueArt";
import RescueDetailsModal from "../../sos/components/RescueDetailsModal";
import VetPage from "./VetPage";
import Copy from "../../../shared/components/Copy";
import LineIcon from "../../../shared/components/LineIcon";
import HomeSectionHeader from "./HomeSectionHeader";
import HomeEmergencyCard from "./HomeEmergencyCard";
import { styles, colors } from "../../../shared/theme/rifqTheme";

export function EmergenciesScreen({ navigation }) {
  return <VetPage title="طوارئ الحيوانات" onBack={navigation.goBack}>
    <NearbyEmergencies navigation={navigation} all />
  </VetPage>;
}

export default function NearbyEmergencies({ navigation, all = false }) {
  const { state: { profile } } = useContext(AuthContext);
  const { state: { home }, watchReports } = useContext(SOSContext);
  const { state: { userLocation }, getUserLocation } = useContext(LocationContext);
  const [located, setLocated] = useState(false);
  const [selected, setSelected] = useState(null);
  useFocusEffect(useCallback(() => {
    let active = true;
    setLocated(false);
    getUserLocation().then(ok => { if (active) setLocated(ok); });
    const stop = watchReports();
    return () => { active = false; stop?.(); };
  }, [getUserLocation, watchReports]));

  const origin = located ? userLocation : profile.clinic?.location;
  const sorted = useMemo(() => sortByDistance(
    home.reports.filter(report => canOffer(report, profile.uid) && !report.deletedAt), origin
  ), [home.reports, origin, profile.uid]);

  return <View>
    {!all && <HomeSectionHeader title="الطوارئ القريبة" action="عرض الكل"
      onPress={() => navigation.navigate("Emergencies")} />}
    <View style={[styles.row, { gap: 4 }]}>
      <LineIcon name="pin" size={16} color={colors.muted} />
      <Copy style={[styles.muted, { fontSize: 14 }]}>{!origin ? "المسافة غير متاحة" : located
      ? "المسافات من موقعك الحالي" : "المسافات من موقع العيادة"}</Copy>
    </View>
    {!sorted.length && <Copy style={[styles.muted, { paddingVertical: 12 }]}>{home.error ? "تعذّر تحميل البلاغات" :
      home.loading ? "جارٍ تحميل البلاغات…" : "لا توجد بلاغات طوارئ حالياً"}</Copy>}
    {!all ? sorted.slice(0, 3).map(report =>
      <HomeEmergencyCard key={report.id} report={report} onPress={() => setSelected(report)} />
    ) : sorted.map((report, index) =>
      <Pressable key={report.id} onPress={() => setSelected(report)}
        style={({ pressed }) => [styles.card, styles.photoRow, styles.rtl, { gap: 12, paddingVertical: 16, borderColor: colors.line,
          borderTopWidth: index ? 1 : 0 }, pressed && styles.disabled]}>
        <View style={{ width: "28%", maxWidth: 112 }}>
          <RescueArt type={report.caseType} imageUrl={report.imageUrl} />
        </View>
        <View style={[styles.fill, styles.rtl]}>
          <View style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "center", columnGap: 8 }}>
            <Copy bold style={{ fontSize: 18 }}>{caseTypeLabels[report.caseType]}</Copy>
            <Copy style={{ fontSize: 14, color: report.status === "active" ? colors.red : colors.green }}>
              {rescueStatuses[report.status]}
            </Copy>
          </View>
          <Copy numberOfLines={2}>{reportAddress(report.address)}</Copy>
          <Copy style={[styles.muted, { fontSize: 14 }]}>{reportDate(report.createdAt)}</Copy>
          <View style={{ flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", columnGap: 8, marginTop: 4 }}>
            <Copy style={styles.muted}>{Number.isFinite(report.distance)
              ? report.distance < 1 ? Math.round(report.distance * 1000) + " م" : report.distance.toFixed(1) + " كم"
              : "المسافة غير متاحة"}</Copy>
            <Copy bold style={{ color: colors.green }}>عرض التفاصيل</Copy>
          </View>
        </View>
      </Pressable>)}
    <RescueDetailsModal visible={!!selected} report={selected} onClose={() => setSelected(null)} />
  </View>;
}
