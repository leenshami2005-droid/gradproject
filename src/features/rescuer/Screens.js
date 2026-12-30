import { useContext, useMemo, useState } from "react";
import { Pressable, ScrollView, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { collection, query, where } from "firebase/firestore";
import { auth, db } from "../../config/firebase";
import { Context as AuthContext } from "../auth/context/AuthContext";
import Copy from "../../shared/components/Copy";
import Button from "../../shared/components/Button";
import { styles, colors } from "../../shared/theme/rifqTheme";
import { homeStyles } from "../../shared/components/HomeHeader";
import LineIcon from "../../shared/components/LineIcon";
import ProfilePhoto from "../veterinarian/components/ProfilePhoto";
import AccountScreen from "../account/screens/AccountScreen";
import NearbyEmergencies from "../veterinarian/components/NearbyEmergencies";
import VetPage from "../veterinarian/components/VetPage";
import { statusLabels } from "../verification/utils/verification";
import useHelperStats from "../sos/hooks/useHelperStats";
import { Feedback } from "../appointments/components/Controls";
import { Row } from "../admin/components/AdminUI";
import useApplication from "../verification/services/useApplication";
import { useRecords, Options } from "./Controls";
import { Cases, DangerList } from "./Danger";

function useJobs(uid) {
  return useRecords(useMemo(()=>query(collection(db,"dangerAssignments"),where("rescuerId","==",uid)),[uid]));
}
function Receipts({uid}) {
  const source=useRecords(useMemo(()=>collection(db,"helperStats",uid,"results"),[uid]));
  return <>
    <Feedback source={source} empty={!source.rows.length && "لا توجد مساعدات مسجلة"} />
    {source.rows.map(j=><Copy key={j.id}>مساعدة مؤكدة · {j.rated?j.stars+" من ٥":"دون تقييم"}</Copy>)}
  </>;
}
export function MyCases({navigation}) {
  const uid=auth.currentUser.uid;
  const source=useJobs(uid);
  const [section,set]=useState("danger");
  return <VetPage rightAligned title="حالاتي" onBack={navigation.goBack}>
    <Options values={{danger:"البلاغات الخطرة",sos:"مساعدات الإنقاذ SOS"}} value={section} onChange={set} />
    {section==="danger"?<Cases source={source} />:<Receipts uid={uid} />}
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
  const jobs=useJobs(uid);
  const stats=useHelperStats(uid);
  const [section,set]=useState("sos");
  const count=key=>jobs.loading||jobs.error?"—":jobs.rows.filter(j=>key==="safe"?j.successful:j.status===key).length;
  return <SafeAreaView edges={["top","left","right"]} style={styles.page}>
    <ScrollView contentContainerStyle={styles.content}>
      <View style={homeStyles.headerRow}>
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
        <View style={styles.pill}><Copy bold style={{color:colors.green}}>منقذ حيوانات · {statusLabels[status]}</Copy></View>
        {request?.rejectionReason && <Copy style={styles.error}>{request.rejectionReason}</Copy>}
        {["rejected","unverified"].includes(status) &&
          <Button label={request?"إعادة تقديم الطلب":"استكمال التسجيل المهني"} onPress={()=>navigation.navigate("Application")} />}
      </>}
      <View style={[styles.row,{alignItems:"stretch"}]}>
        {[[stats.completedCount??"—","مساعدات الإنقاذ"],[count("safe"),"حالات ناجحة"],[count("in_progress"),"مسندة إليك"]].map(([n,label])=>
          <View key={label} style={[styles.card,styles.fill,{paddingHorizontal:4}]}>
            <Copy bold style={[styles.heading,styles.center]}>{n}</Copy>
            <Copy style={[styles.center,{fontSize:14}]}>{label}</Copy>
          </View>)}
      </View>
      <Feedback source={jobs} />
      <Copy>موثوقية المساعد · {stats.average!=null?stats.average.toFixed(1)+" من ٥":stats.label}</Copy>
      <Row title="حالاتي" subtitle={"المكتملة · "+count("resolved")+"   |   سجل المهام والمساعدات"} onPress={()=>navigation.navigate("MyCases")} />
      <Options values={{sos:"حالات الإنقاذ SOS",danger:"البلاغات الخطرة"}} value={section} onChange={set} />
      {section==="sos"?<NearbyEmergencies navigation={navigation} />:<DangerList mode="discover" approved={request?.approved} />}
    </ScrollView>
  </SafeAreaView>;
}
