import { useState } from "react";
import { Image, Pressable, StyleSheet, View } from "react-native";
import Copy from "../../../shared/components/Copy";
import { colors, styles } from "../../../shared/theme/rifqTheme";
import { caseTypeLabels } from "../../sos/constants/reportTypes";
import { rescueStatuses } from "../../sos/utils/rescueLifecycle";
import { reportAddress, reportDate } from "../../sos/utils/rescueOffers";

// The SOS illustration sheet contains three equal frames, ordered left to right.
const frameOffset = { sick: "0%", accident: "-100%", injured: "-200%" };

function ReportThumbnail({ report }) {
  const [failed, setFailed] = useState(null);
  const { imageUrl, caseType } = report;
  return <View style={card.thumbnail}>
    {imageUrl && failed !== imageUrl
      ? <Image source={{ uri: imageUrl }} style={styles.image} resizeMode="cover"
          onError={() => setFailed(imageUrl)} />
      : <View style={card.frame}>
          <Image source={require("../../sos/assets/animals.png")} resizeMode="contain"
            style={[card.sheet, { left: frameOffset[caseType] ?? "0%" }]} />
        </View>}
  </View>;
}

export default function HomeEmergencyCard({ report, onPress }) {
  const { distance, status } = report;
  const address = reportAddress(report.address);
  const statusColor = status === "active" ? colors.red : colors.green;
  return <Pressable accessibilityRole="button" onPress={onPress}
    style={({ pressed }) => [card.container, pressed && styles.disabled]}>
    <ReportThumbnail report={report} />
    <View style={card.body}>
      <View style={card.line}>
        <Copy bold style={card.title}>{caseTypeLabels[report.caseType]}</Copy>
        <View style={card.status}>
          <View style={[card.dot, { backgroundColor: statusColor }]} />
          <Copy style={[card.detail, { color: statusColor, fontSize: 12 }]}>{rescueStatuses[status]}</Copy>
        </View>
      </View>
      <Copy numberOfLines={2} style={card.address}>{address}</Copy>
      <View style={card.line}>
        <Copy style={card.detail}>{reportDate(report.createdAt, { timeOnly: true })}</Copy>
        {Number.isFinite(distance) && <>
          <View style={card.separator} />
          <Copy style={card.detail}>{distance < 1 ? Math.round(distance * 1000) + " م" : distance.toFixed(1) + " كم"}</Copy>
        </>}
      </View>
    </View>
  </Pressable>;
}

const card = StyleSheet.create({
  container: {
    ...styles.photoRow, padding: 10, gap: 10, marginTop: 8,
    backgroundColor: "#f7eddc", borderRadius: 16, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.line,
  },
  thumbnail: {
    width: 76, height: 68, borderRadius: 11, overflow: "hidden",
    alignItems: "center", justifyContent: "center", backgroundColor: colors.paper,
  },
  frame: { width: 58, height: 58, overflow: "hidden" },
  sheet: { position: "absolute", width: "300%", height: "100%" },
  body: { ...styles.fill, ...styles.rtl, gap: 3 },
  line: { flexDirection: "row", alignItems: "center", flexWrap: "wrap", columnGap: 6 },
  title: { fontSize: 16, lineHeight: 24 },
  status: { flexDirection: "row", alignItems: "center", gap: 4 },
  dot: { width: 6, height: 6, borderRadius: 3 },
  address: { writingDirection: "auto", textAlign: "right", fontSize: 14, lineHeight: 20 },
  detail: { fontSize: 13, lineHeight: 19, color: colors.muted },
  separator: { width: 3, height: 3, borderRadius: 2, backgroundColor: colors.muted },
});
