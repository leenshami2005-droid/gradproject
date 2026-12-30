import { StyleSheet, Text, View } from "react-native";
import { caseTypeLabels } from "../constants/reportTypes";

export default function SOSReportCard({ report }) {
  const city = report.address?.city;
const street = report.address?.street || report.address?.name;
   let address = city || street;

  if (city && street) {
    address = `${city} - ${street}`;
  }

  return (
    <View style={styles.card}>
      <Text style={styles.title}>{caseTypeLabels[report.caseType]}</Text>
      <Text style={styles.description}>{report.description}</Text>
      {address ? <Text style={styles.description}>📍 {address}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: "#f7eddc",
    borderRadius: 24,
    padding: 16,
    marginBottom: 12,
  },
  title: {
    color: "#211b16",
    fontSize: 17,
    fontWeight: "800",
    textAlign: "right",
    writingDirection: "rtl",
  },
  description: {
    color: "#433932",
    fontSize: 14,
    lineHeight: 21,
    marginTop: 4,
    textAlign: "right",
    writingDirection: "rtl",
  },
});
