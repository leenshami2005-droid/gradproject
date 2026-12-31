import { useRef, useState } from "react";
import { Keyboard, Platform, Pressable, View, ScrollView } from "react-native";
import * as Location from "expo-location";
import SearchField from "../../../shared/components/SearchField";
import Copy from "../../../shared/components/Copy";
import Button from "../../../shared/components/Button";
import { styles } from "../../../shared/theme/rifqTheme";
import { findPlaces } from "../utils/placeSearch";

export default function PlaceSearch({ select }) {
  const [term, set] = useState("");
  const [results, show] = useState([]);
  const [message, notify] = useState("");
  const version = useRef(0);
  function reset(value) {
    version.current++;
    set(value);
    show([]);
    notify("");
  }
  async function search() {
    Keyboard.dismiss();
    const request = ++version.current;
    show([]);
    notify("جارٍ البحث…");
    try {
      if (Platform.OS === "android" && !(await Location.requestForegroundPermissionsAsync()).granted) {
        if (request === version.current) notify("يلزم إذن الموقع للبحث. يمكنك اختيار نقطة يدوياً.");
        return;
      }
      const rows = await findPlaces(term, Location.geocodeAsync, Location.reverseGeocodeAsync);
      if (request !== version.current) return;
      show(rows);
      notify(rows.length ? "" : "لم نجد نتائج. جرّب اسماً آخر.");
    } catch (error) {
      if (request === version.current)
        notify(
          error.message === "busy"
            ? "انتظر قليلاً قبل البحث مجدداً."
            : "تعذّر البحث. تحقّق من الاتصال أو اختر نقطة على الخريطة.",
        );
    }
  }
  return (
    <View>
      <View style={styles.row}>
        <View style={styles.fill}>
          <SearchField
            label="اسم المنطقة أو المدينة"
            value={term}
            onChangeText={reset}
            onSubmitEditing={search}
            maxLength={100}
          />
        </View>
        <Button label="بحث" disabled={!term.trim()} onPress={search} />
      </View>
      {!!message && <Copy style={styles.muted}>{message}</Copy>}
      {!!results.length && (
        <ScrollView style={{ maxHeight: 88 }} keyboardShouldPersistTaps="handled">
          {results.map(({ label, point }, i) => (
            <Pressable
              key={i}
              accessibilityRole="button"
              style={{ minHeight: 44, justifyContent: "center" }}
              onPress={() => {
                Keyboard.dismiss();
                reset(label);
                select(point);
              }}
            >
              <Copy>{label}</Copy>
            </Pressable>
          ))}
        </ScrollView>
      )}
    </View>
  );
}
