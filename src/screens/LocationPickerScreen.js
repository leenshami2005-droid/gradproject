import React, { useRef, useState } from "react";
import {
  ActivityIndicator,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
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

export default function LocationPickerScreen({ onClose, handlePanHandlers }) {
  const [location, setLocation] = useState(null);
  const [address, setAddress] = useState(null);
  const [loading, setLoading] = useState(null);
  const [error, setError] = useState("");
  const map = useRef(null);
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
    setError("");
    await selectLocation(event.nativeEvent.coordinate, ++latestRequest.current);
  }

  const addressText = address
    ? [...new Set([address.street || address.name, address.district, address.city || address.region, address.country]
      .map((part) => part?.trim()).filter(Boolean))].join("، ")
    : "";
  const addressStatus = loading === "gps"
    ? "جارٍ تحديد موقعك الحالي…"
    : loading === "address"
      ? "جارٍ البحث عن العنوان…"
      : addressText || (location ? "العنوان غير متاح لهذا الموقع." : "اضغط على الخريطة لاختيار نقطة.");
  const canConfirm = Boolean(location) && !loading;

  return (
    <SafeAreaView edges={["bottom", "left", "right"]} style={styles.content}>
      <View style={styles.handleArea} {...handlePanHandlers}>
        <View style={styles.handle} />
      </View>
      <View style={styles.header}>
        <View style={styles.headerText}>
          <Text accessibilityRole="header" style={styles.title}>تحديد موقع الحيوان</Text>
          <Text style={styles.secondary}>حدد مكان الحيوان بدقة ليتمكن الآخرون من مساعدته.</Text>
        </View>
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel="إغلاق اختيار الموقع"
          onPress={onClose}
          style={styles.closeButton}
        >
          <Text style={styles.closeText}>×</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.mapContainer}>
        <MapView
          ref={map}
          style={StyleSheet.absoluteFill}
          initialRegion={ammanRegion}
          onPress={handleMapPress}
        >
          {location && (
            <Marker coordinate={location} title="موقع الحيوان" pinColor={colors.success} />
          )}
        </MapView>
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityState={{ disabled: loading === "gps", busy: loading === "gps" }}
          disabled={loading === "gps"}
          onPress={getLocation}
          style={styles.gpsButton}
        >
          <Svg width={19} height={19} viewBox="0 0 24 24" accessible={false}>
            <Circle cx={12} cy={12} r={7} fill="none" stroke={colors.success} strokeWidth={2} />
            <Circle cx={12} cy={12} r={3} fill={colors.success} />
            <Path d="M12 2v3m0 14v3M2 12h3m14 0h3" stroke={colors.success} strokeWidth={2} />
          </Svg>
          <Text style={styles.gpsText}>استخدام موقعي الحالي</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.addressCard}>
        <View style={styles.addressHeader}>
          <Text style={styles.addressTitle}>العنوان المحدد</Text>
          {loading && <ActivityIndicator size="small" color={colors.success} />}
        </View>
        <Text accessibilityLiveRegion="polite" style={styles.secondary}>{addressStatus}</Text>
        {!!error && <Text accessibilityLiveRegion="polite" style={styles.error}>{error}</Text>}
      </View>

      <TouchableOpacity
        accessibilityRole="button"
        accessibilityState={{ disabled: !canConfirm }}
        disabled={!canConfirm}
        onPress={onClose}
        style={[styles.confirmButton, !canConfirm && styles.confirmDisabled]}
      >
        <Text style={[styles.confirmText, !canConfirm && styles.confirmDisabledText]}>
          تأكيد الموقع
        </Text>
      </TouchableOpacity>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  content: {
    flex: 1,
    direction: "rtl",
    paddingHorizontal: 16,
    paddingBottom: 12,
    gap: 12,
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
