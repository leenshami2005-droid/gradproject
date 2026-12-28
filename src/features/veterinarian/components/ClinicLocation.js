import { useState } from "react";
import { Alert, Linking, Modal, Platform, View } from "react-native";
import ClinicMap from "./ClinicMap";
import LocationPickerScreen from "../../sos/screens/LocationPickerScreen";
import { mapUrl } from "../../sos/utils/rescueOffers";
import SectionAction from "./SectionAction";
import { styles } from "../../../shared/theme/rifqTheme";
import Copy from "../../../shared/components/Copy";


export default function ClinicLocation({ clinic, change }) {
  const [picking, setPicking] = useState(false);
  const { location, address } = clinic;
  const point = location.latitude.toFixed(5) + "، " + location.longitude.toFixed(5);
  function open() {
    Linking.openURL(mapUrl(location, Platform.OS === "ios")).catch(() => Alert.alert("تعذّر فتح الخريطة."));
  }
  return <View style={{ gap: 4 }}>
    <View style={styles.row}>
      <Copy bold style={styles.fill}>موقع العيادة</Copy>
      <SectionAction label={change ? "تغيير الموقع" : "فتح في الخرائط"} onPress={change ? () => setPicking(true) : open} />
    </View>
    <Copy>{address || point}</Copy>
    <ClinicMap location={location} />
    {picking && <Modal visible animationType="slide" onRequestClose={() => setPicking(false)}>
      <LocationPickerScreen title="موقع العيادة" markerTitle="العيادة" initialLocation={location}
        onClose={() => setPicking(false)} onConfirm={({ latitude, longitude }, result) => {
          const readable = result?.formattedAddress || [result?.city, result?.district, result?.street, result?.name]
            .filter(Boolean).join("، ");
          change({ location: { latitude, longitude }, address: readable.slice(0, 250) ||
            (latitude === location.latitude && longitude === location.longitude ? address : "") });
          setPicking(false);
        }} />
    </Modal>}
  </View>;
}
