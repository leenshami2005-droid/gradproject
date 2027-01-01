import { mapProgress, pageAt } from "../utils/wheel";
import React, { useEffect, useRef, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import MapView, { Marker } from "react-native-maps";
import { colors } from "../../../shared/theme/rifqTheme";

function valid(point) {
  return Number.isFinite(point?.latitude) && Math.abs(point.latitude) <= 90 &&
    Number.isFinite(point?.longitude) && Math.abs(point.longitude) <= 180;
}

function centerAt(reports, progress, fallback) {
  const index = Math.floor(progress);
  const start = reports[pageAt(index,reports.length)]?.location;
  const end = reports[pageAt(index+1,reports.length)]?.location;
  const t = progress - index;
  const a = valid(start) ? start : fallback;
  const b = valid(end) ? end : fallback;
  if (t === 0) return a;
  if (!a || !b) return a || b;
  // Follow the shorter arc across the international date line.
  const delta = ((b.longitude - a.longitude + 540) % 360) - 180;
  return {
    latitude: a.latitude + (b.latitude - a.latitude) * t,
    longitude: ((a.longitude + delta * t + 540) % 360) - 180,
  };
}

export default function AnimatedMap({ reports, userLocation, scroll, step, selected, backdrop = false, headerHeight = 0 }) {
  const map = useRef(null);
  const progressRef = useRef(0);
  const [ready, setReady] = useState(false);
  const fallback = valid(userLocation) ? userLocation : null;
  const current = reports[selected]?.location;
  const initial = valid(current) ? current : fallback || reports.find(r => valid(r.location))?.location;

  useEffect(() => {
    if (!step) return;
    progressRef.current = mapProgress(progressRef.current, reports.length, backdrop);
    const point = centerAt(reports, progressRef.current, fallback);
    if (ready && point) map.current?.setCamera({ center: point });
    let last = 0;
    let settle;
    const listener = scroll.addListener(({ value }) => {
      const progress = mapProgress(value / step, reports.length, backdrop);
      progressRef.current = progress;
      if (!ready) return;
      const now = Date.now();
      // Avoid queuing overlapping camera animations during a drag.
      if (now - last >= 32) {
        const center = centerAt(reports, progress, fallback);
        if (center) map.current?.setCamera({ center });
        last = now;
      }
      clearTimeout(settle);
      settle = setTimeout(() => {
        const center = centerAt(reports, progress, fallback);
        if (center) map.current?.animateCamera({ center }, { duration: 160 });
      }, 90);
    });
    return () => {
      clearTimeout(settle);
      scroll.removeListener(listener);
    };
  }, [ready, scroll, step, reports, fallback, backdrop]);

  return (
    <MapView
      ref={map}
      style={backdrop ? [styles.backdrop, {marginTop: 2 * (headerHeight + 92)}] : styles.map}
      userInterfaceStyle="light"
      showsBuildings={false}
      initialRegion={initial && { ...initial, latitudeDelta: 0.025, longitudeDelta: 0.025 }}
      onMapReady={() => setReady(true)}
      showsPointsOfInterest={false}
      showsCompass={false}
      toolbarEnabled={false}
    >
      {reports.map(({ id, location }, index) => valid(location) && (
        <Marker
          key={id}
          coordinate={location}
          anchor={{ x: 0.5, y: 0.5 }}
          centerOffset={{ x: 0, y: 0 }}
          zIndex={index === selected ? 2 : 1}
        >
          <View style={[styles.halo, index === selected && styles.selected]}>
            {index === selected ? <Text style={styles.alert}>!</Text> : <View style={styles.pin} />}
          </View>
        </Marker>
      ))}
    </MapView>
  );
}

const styles = StyleSheet.create({
  // The upper offset cancels half the map height, keeping the marker
  // 92 points below the title bar as the active case expands.
  backdrop: { position: "absolute", width: "100%", top: "-100%", bottom: 0 },
  // Center stays at 20% of the section: halfway from -40% to 80%.
  map: { position: "absolute", top: "-50%", bottom: 0, width: "100%" },
  halo: { width: 46, height: 46, alignItems: "center", justifyContent: "center", borderRadius: 23 },
  selected: { backgroundColor: "#c8484430" },
  alert: {
    backgroundColor: "#c44843", borderRadius: 11, overflow: "hidden",
    borderColor: "white", borderWidth: 1.5, width: 22, height: 22,
    color: "white", fontSize: 14, textAlign: "center", lineHeight: 19, fontWeight: "600",
  },
  pin: { width: 9, height: 9, borderRadius: 5, backgroundColor: colors.green },
});
