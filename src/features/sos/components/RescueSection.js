import React, { useContext, useCallback, useMemo, useState } from "react";
import { View } from "react-native";
import { useFocusEffect } from "@react-navigation/native";

import { Context as AuthContext } from "../../auth/context/AuthContext";
import { SOSContext } from "../context/SOSContext";
import { LocationContext } from "../../../shared/context/LocationContext";
import { sortByDistance } from "../../../shared/utils/locationUtils";
import RescueCarousel from "./RescueCarousel";
import RescueDetailsModal from "./RescueDetailsModal";

// صور محلية للمعاينة فقط، ولا تُحفظ مع البلاغ.
const previewPhotos = __DEV__ ? [
  { source: require("../assets/preview/cat.jpg"), portrait: false },
  { source: require("../assets/preview/puppies.jpg"), portrait: false },
] : [];

export default function RescueSection({ navigation }) {
  const uid = useContext(AuthContext).state.user?.uid;
  const { state: { home }, watchReports } = useContext(SOSContext);
  const { state: locationState, getUserLocation } =
    useContext(LocationContext);
  const [selectedReport, setSelectedReport] = useState(null);

  useFocusEffect(
    useCallback(() => {
      getUserLocation();
      return watchReports();
    }, [watchReports, getUserLocation])
  );

  const sortedReports = useMemo(() => {
    if (!uid) return [];
    const others = home.reports.filter(report => report.ownerId && report.ownerId !== uid);
    const sorted = sortByDistance(others, locationState.userLocation);
    if (!previewPhotos.length) return sorted;

    // نعرض بالتناوب صورة ووصفًا بعد ترتيب البلاغات حسب المسافة.
    const preview = sorted.slice();
    for (let index = 0; index < preview.length; index++) {
      let previewPhoto = null;
      if (index % 2 === 0) {
        previewPhoto = previewPhotos[(index / 2) % previewPhotos.length];
      }
      preview[index] = { ...sorted[index], previewPhoto };
    }
    return preview;
  }, [home.reports, locationState.userLocation, uid]);

  return (
    <View style={{ height: 500, marginHorizontal: -18 }}>
      <RescueCarousel
        reports={sortedReports}
        emptyText={home.error ? "تعذّر تحميل البلاغات" : home.loading ? "جارٍ تحميل البلاغات…" : undefined}
        userLocation={locationState.userLocation}
        onSOSPress={() => navigation.navigate("Emergency")}
        onReportPress={setSelectedReport}
        onHelpPress={setSelectedReport}
      />
      <RescueDetailsModal
        report={selectedReport}
        visible={selectedReport !== null}
        onClose={() => setSelectedReport(current => current === selectedReport ? null : current)}
      />
    </View>
  );
}
