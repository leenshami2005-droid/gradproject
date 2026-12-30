import { DangerList } from "../../rescuer/Danger";
import { Options } from "../../rescuer/Controls";
import React from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import { ServiceSurface, useServiceTheme } from "../../../shared/theme/ServiceTheme";
import PersonalReportsList from "../components/PersonalReportsList";
import { styles } from "../../../shared/theme/rifqTheme";

export default function MyReportsScreen({ navigation }) {
  const surface = useServiceTheme();
  const [filter,set] = React.useState("sos");
  return (
    <ServiceSurface style={styles.page}>
      <View style={[styles.header, styles.row]}>
        <Pressable accessibilityRole="button" accessibilityLabel="رجوع"
          style={styles.back} onPress={() => navigation.goBack()}>
          <Text style={styles.title}>→</Text>
        </Pressable>
        <Text style={[styles.text, styles.bold, styles.title, surface.title]}>بلاغاتي</Text>
      </View>
      <View style={{paddingHorizontal:18,paddingBottom:10}}>
        <Options value={filter} onChange={set} values={{sos:"حالات الإنقاذ SOS",danger:"البلاغات الخطرة"}} />
      </View>
      {filter==="sos"?<PersonalReportsList />:<ScrollView contentContainerStyle={styles.content}>
        <DangerList mode="owner" />
      </ScrollView>}
    </ServiceSurface>
  );
}
