import { Alert, Linking, Platform, View } from "react-native";
import Copy from "../../../shared/components/Copy";
import Button from "../../../shared/components/Button";
import { styles } from "../../../shared/theme/rifqTheme";
import VetPage from "../../veterinarian/components/VetPage";
import { mapUrl } from "../../sos/utils/rescueOffers";
import { useBookings, useClock } from "../services/useAppointments";
import { AppointmentActions, AppointmentInfo } from "../components/AppointmentCard";
import { Feedback, contact, Photo } from "../components/Controls";

export default function AppointmentDetailsScreen({ navigation, route }) {
  const source = useBookings({ id: route.params.id });
  const [item] = source.rows;
  const now = useClock();
  return <VetPage arabic title="تفاصيل الموعد" onBack={navigation.goBack}>
    <Feedback source={source} />
    {item && <>
      <AppointmentInfo item={item} vet={source.vet} now={now} />
      {source.vet ? <Copy>{item.clinicName} · د. {item.veterinarianName}</Copy>
        : <Copy>صاحب الحجز · {item.ownerName}</Copy>}
      {!source.vet && item.petSnapshot && <View style={styles.row}>
        <Copy style={styles.fill}>{item.petSnapshot.name} · {item.petSnapshot.species}</Copy>
        <Photo pet uri={item.petSnapshot.imageUrl} />
      </View>}
      {!!item.notes && <View><Copy bold>ملاحظات إضافية</Copy><Copy>{item.notes}</Copy></View>}
      <Button tone="gold" label={source.vet ? "تواصل مع صاحب الحجز عبر واتساب" : "تواصل مع العيادة عبر واتساب"}
        onPress={() => contact(source.vet ? item.whatsappNumber : item.clinicPhone)} />
      {!source.vet && <Button tone="gold" label="فتح موقع العيادة في الخرائط" onPress={() =>
        Linking.openURL(mapUrl(item.clinicLocation, Platform.OS === "ios")).catch(() => Alert.alert("تعذّر فتح الخريطة."))} />}
      <AppointmentActions item={item} source={source} now={now} />
    </>}
  </VetPage>;
}
