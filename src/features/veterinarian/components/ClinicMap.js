import { View } from "react-native";
import MapView, { Marker } from "react-native-maps";
import { styles } from "../../../shared/theme/rifqTheme";

export default function ClinicMap({ location }) {
  return <View pointerEvents="none" style={{ height: 132, borderRadius: 8, overflow: "hidden" }}>
    <MapView style={styles.fill} region={{ ...location, latitudeDelta: 0.008, longitudeDelta: 0.008 }}>
      <Marker coordinate={location} />
    </MapView>
  </View>;
}
