import PersonalRescueCarousel from "./PersonalRescueCarousel";
import React, { useContext, useCallback, useMemo, useState } from "react";
import { View } from "react-native";
import { useFocusEffect } from "@react-navigation/native";

import { Context as AuthContext } from "../../auth/context/AuthContext";
import { SOSContext } from "../context/SOSContext";
import { LocationContext } from "../../../shared/context/LocationContext";
import { sortByDistance } from "../../../shared/utils/locationUtils";
import RescueCarousel from "./RescueCarousel";
import RescueDetailsModal from "./RescueDetailsModal";

export default function RescueSection({ navigation, personal = false, heroScale = 1, header }) {
  const Carousel = personal ? PersonalRescueCarousel : RescueCarousel;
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
    <View style={personal ? undefined : { marginHorizontal: -18 }}>
      <Carousel
        header={header}
        heroScale={heroScale}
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
