import React, { useContext, useCallback, useMemo, useState } from "react";
import { View } from "react-native";
import { useFocusEffect } from "@react-navigation/native";

import { Context as AuthContext } from "../context/authcontext";
import { SOSContext } from "../context/soscontext";
import { LocationContext } from "../context/locationcontext";
import { sortByDistance } from "../utils/locationUtils";
import RescueCarousel from "../presentation/rescue/RescueCarousel";
import RescueDetailsModal from "../presentation/rescue/RescueDetailsModal";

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
    return sortByDistance(others, locationState.userLocation);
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
