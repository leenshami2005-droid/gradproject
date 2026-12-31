import PlaceSearch from "../components/PlaceSearch";
import { AdminLayout, adminText } from "../../../shared/theme/AdminLayout";
import { rtl } from "../../../shared/theme/direction";
import React, { useRef, useState } from "react";
import {
  Keyboard, ActivityIndicator,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { ServiceSurface, useServiceTheme } from "../../../shared/theme/ServiceTheme";
import * as Location from "expo-location";
import MapView, { Marker } from "react-native-maps";
import Svg, { Circle, Path } from "react-native-svg";

const ammanRegion = {
  latitude: 31.9539,
  longitude: 35.9106,
  latitudeDelta: 0.1,
  longitudeDelta: 0.1,
};

const colors = {
  primary: "#cf654c",
  text: "#211b16",
  secondary: "#716963",
  success: "#47664b",
};

export default function LocationPickerScreen({  onClose,
  onConfirm,
  initialLocation = null,
  handlePanHandlers,
  hint,
  title = "تحديد موقع الحيوان",
  markerTitle = "موقع الحيوان"}) {
  const surface = useServiceTheme();
  const admin = React.useContext(AdminLayout);
  const [location, setLocation] = useState(initialLocation);
  const [address, setAddress] = useState(null);
  const [loading, setLoading] = useState(null);
  const [error, setError] = useState("");
  const map = useRef(null);
  const [searchKey,clearSearch]=useState(0);
  const latestRequest = useRef(0);

  async function selectLocation(coordinates, request, centerMap = false) {
    if (request !== latestRequest.current) return;
    const { latitude, longitude } = coordinates;
    if (!Number.isFinite(latitude) || Math.abs(latitude) > 90 ||
        !Number.isFinite(longitude) || Math.abs(longitude) > 180) {
      setError("تعذّر تحديد الموقع. حاول مرة أخرى.");
      setLoading(null);
      return;
    }

    setLocation(coordinates);
    setAddress(null);
    setLoading("address");
    if (centerMap) {
      map.current?.animateToRegion({
        ...coordinates,
        latitudeDelta: 0.005,
        longitudeDelta: 0.005,
      });
    }

    try {
      if (Platform.OS === "android" && !centerMap) {
        let permission = await Location.getForegroundPermissionsAsync();
        if (request !== latestRequest.current) return;
        if (permission.status === "undetermined") {
          permission = await Location.requestForegroundPermissionsAsync();
        }
        if (!permission.granted || request !== latestRequest.current) return;
      }

      const [result] = await Location.reverseGeocodeAsync(coordinates);
      if (request === latestRequest.current) setAddress(result ?? null);
    } catch {
      // The selected coordinates can still be confirmed if no address is available.
    } finally {
      if (request === latestRequest.current) setLoading(null);
    }
  }

  async function getLocation() {
    Keyboard.dismiss();
    clearSearch(v=>v+1);
    const request = ++latestRequest.current;
    setLoading("gps");
    setError("");

    try {
      const { granted } = await Location.requestForegroundPermissionsAsync();
      if (request !== latestRequest.current) return;
      if (!granted) {
        setError("اسمح بالوصول إلى موقعك أو اختر نقطة على الخريطة.");
        return;
      }

      const { coords: { latitude, longitude } } = await Location.getCurrentPositionAsync({});
      await selectLocation({ latitude, longitude }, request, true);
    } catch {
      if (request === latestRequest.current) {
        setError("تعذّر تحديد موقعك الحالي. حاول مرة أخرى أو اختر نقطة على الخريطة.");
      }
    } finally {
      if (request === latestRequest.current) setLoading(null);
    }
  }

  async function handleMapPress(event) {
    clearSearch(v=>v+1);
    Keyboard.dismiss();
    setError("");
    await selectLocation(event.nativeEvent.coordinate, ++latestRequest.current);
  }

  const addressText = address
    ? [...new Set([address.street || address.name, address.district, address.city || address.region, address.country]
      .map((part) => part?.trim()).filter(part=>part && /[ء-يa-z]/i.test(part)))].join("، ")
    : "";
  const addressStatus = loading === "gps"
    ? "جارٍ تحديد موقعك الحالي…"
    : loading === "address"
      ? "جارٍ البحث عن العنوان…"
      : addressText || (location ? "العنوان غير متاح لهذا الموقع." : "اضغط على الخريطة لاختيار نقطة.");
  const canConfirm = Boolean(location) && !loading;

  return (
    <ServiceSurface edges={admin ? ["top","bottom","left","right"] : ["bottom", "left", "right"]} style={styles.content}>
      <View style={styles.handleArea} {...handlePanHandlers}>
        <View style={styles.handle} />
      </View>
      <View style={styles.header}>
        <View style={styles.headerText}>
          <Text style={[styles.title,(admin || surface.card) && adminText]}>{title}</Text>
          <Text style={[styles.secondary,(admin || surface.card) && adminText]}>{hint || (initialLocation ? "اضغط على الخريطة لتعديل الموقع." : "حدد مكان الحيوان بدقة ليتمكن الآخرون من مساعدته.")}</Text>
        </View>
        <TouchableOpacity
          accessibilityRole="button" accessibilityLabel="إغلاق" onPress={onClose}
          style={[styles.closeButton, surface.control]}
        >
          <Text style={styles.closeText}>×</Text>
        </TouchableOpacity>
      </View>

      <PlaceSearch key={searchKey} select={point=>{setError("");selectLocation(point,++latestRequest.current,true);}} />
      <View style={styles.mapContainer}>
        <MapView
          ref={map}
          style={StyleSheet.absoluteFill}
          initialRegion={initialLocation ? { ...initialLocation, latitudeDelta: 0.01, longitudeDelta: 0.01 } : ammanRegion}
          onPress={handleMapPress}
        >
          {location && (
            <Marker coordinate={location} title={markerTitle} pinColor={colors.success} />
          )}
        </MapView>
        <TouchableOpacity
          disabled={loading === "gps"}
          onPress={getLocation}
          style={[styles.gpsButton,admin && {start:10,end:undefined}]}
        >
          <Svg width={19} height={19} viewBox="0 0 24 24">
            <Circle cx={12} cy={12} r={7} fill="none" stroke={colors.success} strokeWidth={2} />
            <Circle cx={12} cy={12} r={3} fill={colors.success} />
            <Path d="M12 2v3m0 14v3M2 12h3m14 0h3" stroke={colors.success} strokeWidth={2} />
          </Svg>
          <Text style={[styles.gpsText,(admin || surface.card) && adminText]}>استخدام موقعي الحالي</Text>
        </TouchableOpacity>
      </View>

      <View style={[styles.addressCard, surface.card]}>
        <View style={styles.addressHeader}>
          <Text style={[styles.addressTitle,(admin || surface.card) && adminText]}>العنوان المحدد</Text>
          {loading && <ActivityIndicator size="small" color={colors.success} />}
        </View>
        <Text style={[styles.secondary,(admin || surface.card) && adminText]}>{addressStatus}</Text>
        {!!error && <Text style={[styles.error,(admin || surface.card) && adminText]}>{error}</Text>}
      </View>

      <TouchableOpacity
        disabled={!canConfirm}
        onPress={() => onConfirm(location, address)}
        accessibilityRole="button"
        style={[styles.confirmButton, surface.primary, !canConfirm && styles.confirmDisabled]}
      >
        <Text style={[styles.confirmText, surface.primary && {color:"#fff"}, !canConfirm && styles.confirmDisabledText]}>
          تأكيد الموقع
        </Text>
      </TouchableOpacity>
    </ServiceSurface>
  );
}

const styles = StyleSheet.create({
  content: {
    flex: 1,
    ...rtl,
    paddingHorizontal: 16,
    paddingBottom: 12,
    gap: 6,
  },
  handleArea: {
    alignSelf: "center",
    width: 88,
    height: 24,
    alignItems: "center",
    justifyContent: "center",
  },
  handle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: "#b4a99d",
  },
  header: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
  },
  headerText: {
    flex: 1,
    gap: 4,
  },
  title: {
    color: colors.text,
    fontSize: 22,
    fontWeight: "800",
    textAlign: "right",
    writingDirection: "rtl",
  },
  secondary: {
    color: colors.secondary,
    fontSize: 14,
    lineHeight: 20,
    textAlign: "right",
    writingDirection: "rtl",
  },
  closeButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "#e9dfd4",
    alignItems: "center",
    justifyContent: "center",
  },
  closeText: {
    color: colors.text,
    fontSize: 24,
    lineHeight: 28,
  },
  mapContainer: {
    flex: 1,
    overflow: "hidden",
    borderRadius: 18,
    backgroundColor: "#e9dfd4",
  },
  gpsButton: {
    position: "absolute",
    top: 10,
    end: 10,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    minHeight: 44,
    paddingHorizontal: 12,
    borderRadius: 15,
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: "#e9dfd4",
  },
  gpsText: {
    textAlign: "right",
    color: colors.text,
    fontSize: 14,
    fontWeight: "700",
    writingDirection: "rtl",
  },
  addressCard: {
    padding: 12,
    gap: 4,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: "#e9dfd4",
    backgroundColor: "#fff",
  },
  addressHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  addressTitle: {
    textAlign: "right",
    color: colors.text,
    fontSize: 15,
    fontWeight: "800",
    writingDirection: "rtl",
  },
  error: {
    color: "#a33c28",
    fontSize: 14,
    textAlign: "right",
    writingDirection: "rtl",
  },
  confirmButton: {
    alignSelf: "stretch",
    alignItems: "center",
    minHeight: 48,
    justifyContent: "center",
    paddingVertical: 12,
    borderRadius: 17,
    backgroundColor: colors.primary,
  },
  confirmDisabled: {
    backgroundColor: "#e9dfd4",
  },
  confirmText: {
    color: colors.text,
    fontSize: 17,
    fontWeight: "800",
    textAlign: "center",
    writingDirection: "rtl",
  },
  confirmDisabledText: {
    color: colors.secondary,
  },
});
