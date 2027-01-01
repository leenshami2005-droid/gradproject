import { View } from "react-native";
import MapView, { Marker } from "react-native-maps";
import { styles } from "../../../shared/theme/rifqTheme";

export default function ClinicMap({ location }) {
  return <View pointerEvents="none" style={{ height: 180, borderRadius: 8, overflow: "hidden" }}>
    <MapView style={styles.fill} region={{ ...location, latitudeDelta: 0.004, longitudeDelta: 0.004 }}>
      <Marker coordinate={location} />
    </MapView>
  </View>;
}
