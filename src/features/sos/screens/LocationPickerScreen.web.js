import { useServiceTheme } from "../../../shared/theme/ServiceTheme";
import React, { useState } from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";

export default function LocationPickerScreen({
  onClose, handlePanHandlers, onConfirm, initialLocation, storePicker = false, title = "تحديد موقع الحيوان",
}) {
  const surface = useServiceTheme();
  const [location, setLocation] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  function getLocation() {
    if (!navigator.geolocation) {
      setError("تحديد الموقع غير متاح في هذا المتصفح.");
      return;
    }

    setLoading(true);
    setError("");
    navigator.geolocation.getCurrentPosition(
      ({ coords: { latitude, longitude } }) => {
        setLocation({ latitude, longitude });
        setLoading(false);
      },
      ({ code }) => {
        setError(code === 1
          ? "اسمح للمتصفح بالوصول إلى موقعك ثم حاول مرة أخرى."
          : "تعذّر تحديد موقعك. حاول مرة أخرى.");
        setLoading(false);
      },
      { timeout: 10000 }
    );
  }

  function confirm() {
    if (onConfirm) onConfirm(location, null);
    else onClose();
  }

  return (
    <View style={[styles.content, surface.field && { backgroundColor: "#FAF3EB", flex: 1, paddingBottom: 20 }]}>
      <View style={styles.dragArea} {...handlePanHandlers}>
        <View style={styles.handle} />
      </View>
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.message}>
        الخريطة غير متاحة على الويب. استخدم موقعك الحالي إذا كنت {storePicker ? "في المتجر" : initialLocation ? "في العيادة" : "بجانب الحيوان"}.
      </Text>
      <Text style={[styles.message,location && {writingDirection:"ltr"}]}>
        {loading ? "جارٍ تحديد موقعك…" : error || (location
          ? `${location.latitude.toFixed(5)}, ${location.longitude.toFixed(5)}`
          : "")}
      </Text>
      <TouchableOpacity
        disabled={loading}
        onPress={location ? confirm : getLocation}
        style={[styles.button, surface.primary]}
      >
        <Text style={[styles.label,{textAlign:"center"}]}>{location ? "تأكيد الموقع" : "استخدام موقعي الحالي"}</Text>
      </TouchableOpacity>
      <TouchableOpacity onPress={onClose} style={styles.close}>
        <Text style={styles.message}>إغلاق</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: 24, alignItems: "center", gap: 16 },
  dragArea: { width: "100%", paddingVertical: 14, alignItems: "center" },
  handle: { width: 44, height: 5, borderRadius: 3, backgroundColor: "#c8beb3" },
  title: { textAlign: "right", writingDirection: "rtl", alignSelf: "stretch", color: "#211b16", fontSize: 22, fontWeight: "700" },
  message: { alignSelf: "stretch", writingDirection: "rtl", color: "#514840", textAlign: "right", fontSize: 16, lineHeight: 24 },
  button: { paddingVertical: 14, paddingHorizontal: 28, backgroundColor: "#a64530", borderRadius: 16 },
  label: { textAlign: "right", writingDirection: "rtl", color: "white", fontWeight: "700", fontSize: 16 },
  close: { padding: 12 },
});
