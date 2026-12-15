import React, { useContext } from "react";
import { View, Text } from "react-native";
import { SOSContext } from "../../context/soscontext";

export default function RescueDetailsScreen({ route }) {
  const { reportId } = route.params;

  const { state } = useContext(SOSContext);

  const report = state.home.reports.find(
    (report) => report.id === reportId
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