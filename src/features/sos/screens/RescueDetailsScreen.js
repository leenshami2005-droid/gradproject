import VetPage from "../../veterinarian/components/VetPage";
import { useServiceTheme } from "../../../shared/theme/ServiceTheme";
import { styles } from "../../../shared/theme/rifqTheme";
import { caseTypeLabels } from "../constants/reportTypes";
import { rescueStatuses } from "../utils/rescueLifecycle";
import Copy from "../../../shared/components/Copy";
import React, { useContext } from "react";
import { View, Text } from "react-native";
import { SOSContext } from "../context/SOSContext";

export default function RescueDetailsScreen({ route, navigation }) {
  const surface = useServiceTheme();
  const { reportId } = route.params;

  const { state } = useContext(SOSContext);

  const report = state.home.reports.find(
    (report) => report.id === reportId
  );

  if (surface.card) return (
    <VetPage title="تفاصيل البلاغ" onBack={navigation.goBack}>
        <View style={[styles.card, surface.card]}>
          {report ? <>
            <Copy bold style={[styles.title,surface.title]}>{caseTypeLabels[report.caseType] || report.caseType}</Copy>
            <Copy>{report.description}</Copy>
            <Copy>{report.address?.city}</Copy>
            <Copy style={styles.muted}>{rescueStatuses[report.status] || report.status}</Copy>
          </> : <Copy>البلاغ غير موجود</Copy>}
        </View>
    </VetPage>
  );
  if (!report) {
    return <Text>البلاغ غير موجود</Text>;
  }

  return (
    <View>
      <Text>{report.caseType}</Text>
      <Text>{report.description}</Text>
      <Text>{report.address?.city}</Text>
      <Text>{report.status}</Text>
    </View>
  );
}