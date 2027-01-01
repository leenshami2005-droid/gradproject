import { visibilityVersion } from "../services/directory";
import { useContext } from "react";
import { View } from "react-native";
import { LocationContext } from "../../../shared/context/LocationContext";
import { calculateDistance } from "../../../shared/utils/locationUtils";
import { Context as AuthContext } from "../../auth/context/AuthContext";
import Button from "../../../shared/components/Button";
import Copy from "../../../shared/components/Copy";
import { styles } from "../../../shared/theme/rifqTheme";
import VetPage from "../../veterinarian/components/VetPage";
import ClinicLocation from "../../veterinarian/components/ClinicLocation";
import { validPoint } from "../utils/schedule";
import { ClinicTitle, Hours, distanceLabel } from "../components/ClinicCard";
import { Photo, Feedback, contact } from "../components/Controls";
import { useDirectory, useClock } from "../services/useAppointments";

export default function ClinicDetailsScreen({ navigation, route }) {
  const { state: { userLocation } } = useContext(LocationContext);
  const { state: { profile } } = useContext(AuthContext);
  const source = useDirectory(route.params.id);
  const [c] = source.rows;
  const now = useClock();
  return <VetPage arabic title="تفاصيل العيادة" onBack={navigation.goBack}>
    <Feedback source={source} />
    {c && <>
      <Photo uri={c.imageUrl} cover />
      <View style={styles.row}><ClinicTitle clinic={c} /></View>
      {!!c.description && <Copy>{c.description}</Copy>}
      <View><Copy bold>الخدمات</Copy><Copy>{c.services.join(" · ")}</Copy></View>
      <View>
        <Copy bold>أيام العمل</Copy>
        <Copy>{c.workingDays.join("، ")}</Copy>
        <Hours clinic={c} now={now} />
      </View>
      <ClinicLocation clinic={c} />
      {validPoint(userLocation) && validPoint(c.location) && <Copy style={styles.muted}>المسافة من موقعك {distanceLabel(calculateDistance(userLocation, c.location))}</Copy>}
      <Button label="تواصل عبر واتساب" tone="gold" onPress={() => contact(c.whatsappNumber)} />
      {profile?.accountType === "personal" && c.visibilityVersion === visibilityVersion && <Button label="حجز موعد"
        onPress={() => navigation.navigate("BookAppointment", { id: c.id })} />}
    </>}
  </VetPage>;
}
