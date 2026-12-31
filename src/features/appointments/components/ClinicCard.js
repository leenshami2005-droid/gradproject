import { useServiceTheme } from "../../../shared/theme/ServiceTheme";
import { Pressable, View } from "react-native";
import Copy from "../../../shared/components/Copy";
import LineIcon from "../../../shared/components/LineIcon";
import { colors, styles } from "../../../shared/theme/rifqTheme";
import { clinicAddress, isOpen, minutes, timeLabel } from "../utils/schedule";
import { Photo } from "./Controls";

export function ClinicTitle({ clinic, compact }) {
  return <View style={styles.fill}>
    <View style={styles.row}>
      <Copy bold style={[styles.fill, { fontSize: 18 }]}>{clinic.clinicName}</Copy>
      <LineIcon name="shield" size={17} />
      <Copy style={{ color: colors.green, fontSize: 13 }}>موثق</Copy>
    </View>
    {!compact && <Copy style={styles.muted}>د. {clinic.veterinarianName}</Copy>}
  </View>;
}

export function Hours({ clinic, now }) {
  const open = isOpen(clinic, now);
  return <View style={[styles.row, { flexWrap: "wrap" }]}>
    <Copy style={{ color: open ? colors.green : colors.muted }}>{open ? "مفتوحة الآن" : "مغلقة الآن"}</Copy>
    <Copy style={{ fontSize: 14 }}>{timeLabel(minutes(clinic.openingTime))} – {timeLabel(minutes(clinic.closingTime))}</Copy>
  </View>;
}

export function distanceLabel(distance) {
  if (!Number.isFinite(distance)) return "";
  return distance < 1 ? Math.round(distance * 1000) + " م" : distance.toFixed(1) + " كم";
}

export default function ClinicCard({ clinic, now, open }) {
  const surface = useServiceTheme();
  const address = clinicAddress(clinic.address);
  return <Pressable accessibilityRole="button" onPress={open}
    style={({ pressed }) => [styles.card, surface.card, { gap: 8 }, pressed && styles.disabled]}>
    <View style={styles.row}>
      <Photo uri={clinic.imageUrl} />
      <ClinicTitle compact clinic={clinic} />
    </View>
    {(!!address || Number.isFinite(clinic.distance)) && <View style={styles.row}>
      {!!address && <LineIcon name="pin" size={16} />}
      {!!address && <Copy numberOfLines={2} style={styles.fill}>{address}</Copy>}
      {Number.isFinite(clinic.distance) && <Copy style={styles.muted}>{distanceLabel(clinic.distance)}</Copy>}
    </View>}
    <Hours clinic={clinic} now={now} />
    <Copy style={[styles.muted, { fontSize: 14 }]} numberOfLines={1}>{clinic.services.slice(0, 3).join(" · ")}</Copy>
  </Pressable>;
}
