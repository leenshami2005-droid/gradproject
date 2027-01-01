import MetricStrip from "../../shared/components/MetricStrip";
import SageScroll from "../../shared/components/SageScroll";
import { useContext, useMemo, useState } from "react";
import { Pressable, View } from "react-native";
import { ServiceSurface } from "../../shared/theme/ServiceTheme";
import { collection, query, where } from "firebase/firestore";
import { auth, db } from "../../config/firebase";
import { Context as AuthContext } from "../auth/context/AuthContext";
import Copy from "../../shared/components/Copy";
import Completion from "../verification/Completion";
import { styles } from "../../shared/theme/rifqTheme";
import { homeStyles } from "../../shared/components/HomeHeader";
import LineIcon from "../../shared/components/LineIcon";
import ProfilePhoto from "../veterinarian/components/ProfilePhoto";
import AccountScreen from "../account/screens/AccountScreen";
import NearbyEmergencies from "../veterinarian/components/NearbyEmergencies";
import VetPage from "../veterinarian/components/VetPage";
import AssistanceHistory from "../sos/components/AssistanceHistory";
import {permissions,skills} from "./cases";
import useHelperStats from "../sos/hooks/useHelperStats";
import { Feedback } from "../appointments/components/Controls";
import { Row } from "../admin/components/AdminUI";
import useApplication from "../verification/services/useApplication";
import { useRecords, Options } from "./Controls";
import { Cases, DangerList } from "./Danger";

function useJobs(uid) {
  return useRecords(useMemo(()=>query(collection(db,"dangerAssignments"),where("rescuerId","==",uid)),[uid]));
}
export function MyCases({navigation,route}) {
  const uid=auth.currentUser.uid;
  const source=useJobs(uid);
  const [section,set]=useState(route?.params?.section || "danger");
  return <VetPage title="حالاتي" onBack={navigation.goBack}>
    <Options values={{danger:"البلاغات الخطرة",sos:"مساعدات الإنقاذ SOS"}} value={section} onChange={set} />
    {section==="danger"?<Cases source={source} initial={route?.params?.status} />:<AssistanceHistory />}
  </VetPage>;
}
export default function RescuerScreen({ route, navigation }) {
  return route.name === "Account"
    ? <AccountScreen navigation={navigation} />
    : <RescuerHome navigation={navigation} />;
}

function RescuerHome({navigation}) {
  const {state:{profile,user}}=useContext(AuthContext);
  const uid=profile.uid;
  const source=useApplication(uid);
  const request=source.rows[0];
  const status=profile.verificationStatus;
  const allowed=useMemo(()=>permissions(profile,request),[profile,request]);
  const jobs=useJobs(uid);
  const stats=useHelperStats(uid);
  const [chosen,set]=useState(null);
  const section=chosen || (allowed.length?"danger":"sos");
  const cases=(status)=>navigation.navigate("MyCases",{status});

  const count=key=>jobs.loading||jobs.error?"—":jobs.rows.filter(j=>j.status===key).length;
  return <ServiceSurface edges={["top","left","right"]} style={styles.page}>
    <SageScroll contentContainerStyle={[styles.content, styles.rtl]}>
      <View style={[homeStyles.headerRow, { paddingHorizontal: 0, marginBottom: 0 }]}>
        <Pressable accessibilityRole="button" accessibilityLabel="حسابي" onPress={() => navigation.navigate("Account")} style={homeStyles.avatarWrap}>
          <ProfilePhoto uri={user.photoURL} name={profile.name} size={38} />
        </Pressable>
        <View style={homeStyles.appNameWrap}>
          <Copy bold style={homeStyles.appName}>رفق</Copy>
          <View style={homeStyles.appBadge}><LineIcon name="paw" size={21} /></View>
        </View>
      </View>
      <Feedback source={source} />
      {!source.loading && !source.error && <>
        <Completion profile={profile} request={request} navigation={navigation} />
      </>}
      <MetricStrip items={[
        ["المسندة", count("in_progress"),()=>cases("in_progress")],
        ["المكتملة", count("resolved"),()=>cases("resolved")],
        ["مساعدات مؤكدة", stats.completedCount ?? "—",()=>navigation.navigate("MyCases",{section:"sos"})],
      ]} />
      <Feedback source={jobs} />
      <Copy style={styles.muted}>موثوقية المساعد · {stats.average!=null?stats.average.toFixed(1)+" من ٥":stats.label}</Copy>
      <Row icon="shield" title="حالاتي" subtitle="المهام وعروض المساعدة وتأكيدات الإنقاذ SOS" onPress={()=>navigation.navigate("MyCases")} />
      <Options values={{danger:"البلاغات الخطرة",sos:"طوارئ الإنقاذ SOS"}} value={section} onChange={set} />
      {section==="danger" && !!allowed.length && <Copy>تخصصاتك المعتمدة · {allowed.map(k=>skills[k]).join("، ")}</Copy>}
      {section==="sos"?<NearbyEmergencies navigation={navigation} />:!source.loading && !source.error && <DangerList mode="discover" status={status} approved={allowed} />}
    </SageScroll>
  </ServiceSurface>;
}
