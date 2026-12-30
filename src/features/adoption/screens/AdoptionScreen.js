import { useServiceTheme } from "../../../shared/theme/ServiceTheme";
import { useEffect, useContext, useState } from "react";
import { FlatList, Pressable, StyleSheet, TextInput, useWindowDimensions, View } from "react-native";
import { useIsFocused } from "@react-navigation/native";
import { Context as AuthContext } from "../../auth/context/AuthContext";
import { AdoptionContext } from "../context/AdoptionContext";
import { ages, filterListings, species } from "../utils/adoption";
import { Choices, FeedNotice, Page, ui } from "../components/AdoptionUI";
import AnimalCard from "../components/AnimalCard";
import Icon from "../../lostFound/components/LostFoundIcon";
import Copy from "../../../shared/components/Copy";
import { colors, styles as theme } from "../../../shared/theme/rifqTheme";

export default function AdoptionScreen({ navigation, route }) {
  const surface = useServiceTheme();
  const { width, fontScale } = useWindowDimensions();
  const narrow = width / fontScale < 375;
  const mine = route.name === "MyAdoptions";
  const uid = useContext(AuthContext).state.user?.uid;
  const { state, watchFeed } = useContext(AdoptionContext);
  const [search, setSearch] = useState("");
  const [filters, setFilters] = useState(false);
  const [type, setType] = useState("الكل");
  const [age, setAge] = useState(ages[0]);
  const [retry, setRetry] = useState(0);
  const feedName = mine ? "mine" : "public";
  const feed = state[feedName];

  const focused = useIsFocused();
  useEffect(() => {
    if (focused) return watchFeed(feedName);
  }, [focused, feedName, watchFeed, retry]);

  const items = mine ? feed.items : filterListings(feed.items, uid, search, type, age);
  const filtered = type !== "الكل" || age !== ages[0];

  function reset() {
    setType("الكل");
    setAge(ages[0]);
    setSearch("");
  }

  useEffect(() => {
    return navigation.addListener("tabPress", () => {
      if (!mine && navigation.isFocused()) reset();
    });
  }, [navigation, mine]);

  return (
    <Page navigation={navigation} list title={mine ? "إعلاناتي" : "التبني والرعاية"}
      headerAction={mine ? (
        <Pressable accessibilityRole="button" accessibilityLabel="إضافة إعلان" style={[theme.row, styles.add, surface.primary]}
          onPress={() => navigation.navigate("AdoptionForm")}>
          {!narrow && <Icon name="plus" color={colors.white} />}
          <Copy bold style={theme.white}>إضافة إعلان</Copy>
        </Pressable>
      ) : null}>
      {!mine && (
        <View style={[ui.content, styles.tools]}>
          <View style={theme.row}>
            <View style={[theme.row, theme.fill, styles.search, surface.field]}>
              <Icon name="search" color={colors.muted} />
              <TextInput value={search} onChangeText={setSearch} placeholder="ابحث عن اسم، نوع، أو وصف..."
                placeholderTextColor={colors.muted} style={[theme.fill, theme.text, { minHeight: 46 }]} />
            </View>
            <Pressable accessibilityLabel="تصفية" accessibilityRole="button" onPress={() => setFilters(!filters)}
              style={[ui.circle, surface.active, !filtered && !filters && styles.white]}>
              <Icon name="filter" color={colors.ink} />
            </Pressable>
          </View>
        </View>
      )}
      <FlatList data={items} keyExtractor={item => item.id} contentContainerStyle={ui.content}
        keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag"
        ListHeaderComponent={filters ? (
          <View style={theme.stack}>
            <Copy bold>نوع الحيوان</Copy>
            <Choices options={["الكل", ...species]} selected={type} onSelect={setType} />
            <Copy bold>العمر</Copy>
            <Choices options={ages} selected={age} onSelect={setAge} />
            <Pressable onPress={reset}><Copy>إعادة ضبط البحث والفلاتر</Copy></Pressable>
          </View>
        ) : null}
        ListEmptyComponent={<FeedNotice feed={feed} retry={() => setRetry(retry + 1)}
          empty={mine ? "ليس لديك إعلانات بعد." : "لا توجد حيوانات مطابقة حاليًا."} />}
        renderItem={({ item }) => <AnimalCard item={item}
          onPress={() => navigation.navigate("AdoptionDetails", { id: item.id })} />} />
    </Page>
  );
}

const styles = StyleSheet.create({
  tools: { paddingBottom: 8 },
  white: { backgroundColor: colors.white },
  search: { backgroundColor: colors.white, borderRadius: 17, paddingHorizontal: 14 },
  add: { minHeight: 44, paddingHorizontal: 12, gap: 4, backgroundColor: colors.green, borderRadius: 15 },
});
