import React, { useContext } from "react";
import { Context as AuthContext } from "../../auth/context/AuthContext";
import { SafeAreaView } from 'react-native-safe-area-context';
import RescueSection from "../../sos/components/RescueSection";
import {
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import Services from "../components/Services";

const communityCards = [
  {
    id: 1,
    name: "حاجز للملل",
    time: "٨ أشهر",
    description: "عدة رحلات ومناسبات",
    image:
      "https://images.unsplash.com/photo-1511044568932-338cba0ad803?auto=format&fit=crop&w=900&q=80",
    status: "ممتاز",
    price: "٢٤ ر.س",
    accent: "#8bc08f",
  },
  {
    id: 2,
    name: "شعبي",
    time: "٥ أشهر",
    description: "رحلات ولقاءات",
    image:
      "https://images.unsplash.com/photo-1517849845537-4d257902454a?auto=format&fit=crop&w=900&q=80",
    status: "جديد",
    price: "١٨ ر.س",
    accent: "#e1b26d",
  },
];

const Homescreen = ({ navigation }) => {
  const { state: { user, nameSaveFailed } } = useContext(AuthContext);
  const name = user?.displayName?.trim();
  return (
    <SafeAreaView  style={styles.safearea}>
       <View style={styles.headerRow}>
          <View style={styles.avatarWrap}>
            <Image
              source={{
                uri: "https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=500&q=80",
              }}
              style={styles.avatar}
            />
          </View>

          <View style={styles.headerIcons}>
            <TouchableOpacity style={styles.iconButton}>
              <Text style={styles.iconText}>🔔</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.iconButton}>
              <Text style={styles.iconText}>⌕</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.appNameWrap}>
            <Text style={styles.appName}>رفق</Text>
            <View style={styles.appBadge}>
              <Text style={styles.appBadgeText}>🐾</Text>
            </View>
          </View>
        </View>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
       

        <Text style={styles.greeting} numberOfLines={2}>
          {name ? `أهلاً بك، ${name}` : "أهلاً بك في رفق"}
        </Text>
        {nameSaveFailed && (
          <Text style={styles.subtitle}>تم إنشاء حسابك، لكن تعذّر حفظ اسمك. يمكنك إضافته من صفحة الحساب.</Text>
        )}

     <RescueSection navigation={navigation} />
        <Services navigation={navigation} />

        <View style={styles.communityHeaderRow}>
          <Text style={styles.communityTitle}>أصدقاء يحيطون عنك</Text>
          <TouchableOpacity>
            <Text style={styles.linkText}>عرض الكل</Text>
          </TouchableOpacity>
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.storyRow}>
          {communityCards.map((card) => (
            <TouchableOpacity key={card.id} style={styles.storyCard}>
              <Image source={{ uri: card.image }} style={styles.storyImage} />
              <View style={styles.storyMetaRow}>
                <Text style={styles.storyStatus}>{card.status}</Text>
                <Text style={styles.storyTime}>{card.time}</Text>
              </View>
              <Text style={styles.storyName}>{card.name}</Text>
              <Text style={styles.storyDescription}>{card.description}</Text>
              <View style={styles.storyFooter}>
                <Text style={styles.storyFooterText}>{card.price}</Text>
                <Text style={styles.storyFooterBadge}>❤</Text>
              </View>
            </TouchableOpacity>
          ))}
        </ScrollView>

        <View style={styles.bottomBanner}>
          <Text style={styles.bannerText}>نصيحة يومية</Text>
          <Text style={styles.bannerSubText}>احرص على توازن الروتين والهدوء اليومي.</Text>
          <View style={styles.bannerIconWrap}>
            <Text style={styles.bannerIcon}>◌</Text>
          </View>
        </View>
      </ScrollView>

     
  
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
 
 safearea :{
  flexDirection:"column",

    backgroundColor: "#f5f0e7",
      flex:1

 },
  container: {
   
flexDirection:"column",

    backgroundColor: "#f5f0e7",
  },
  scrollContent: {
    width: "100%",
    flexDirection: "column",
    alignItems: "stretch",
    paddingHorizontal: 18,
    paddingTop: 18,
    paddingBottom: 110,
  },
  headerRow: {
    width: "100%",
    flexDirection: "row-reverse",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 20,
    paddingHorizontal: 18,
  },
  avatarWrap: {
    width: 42,
    height: 42,
    borderRadius: 21,
    overflow: "hidden",
    borderWidth: 2,
    borderColor: "#fff",
    backgroundColor: "#e2d7c7",
  },
  avatar: {
    width: "100%",
    height: "100%",
  },
  headerIcons: {
    flexDirection: "row-reverse",
    alignItems: "center",
  },
  iconButton: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: "#efe8df",
    alignItems: "center",
    justifyContent: "center",
  },
  iconText: {
    fontSize: 18,
  },
  appNameWrap: {
    flexDirection: "row-reverse",
    alignItems: "center",
    gap: 8,
  },
  appName: {
    fontSize: 25,
    fontWeight: "700",
    color: "#1c1a1a",
    textAlign: "right",
    writingDirection: "rtl",
  },
  appBadge: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "#f8d58d",
    alignItems: "center",
    justifyContent: "center",
  },
  appBadgeText: {
    fontSize: 18,
  },
  
  
  
 
  greeting: {
    alignSelf:"flex-end",
    fontSize: 30,
    fontWeight: "800",
    color: "#1e1a1a",
    lineHeight: 38,
    marginBottom: 6,
  },
  subtitle: {
    textAlign: "right",
    writingDirection: "rtl",
    fontSize: 15,
    color: "#6d625d",
    lineHeight: 22,
    marginBottom: 22,
  },
  
  communityHeaderRow: {
    width: "100%",
    flexDirection: "row-reverse",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 14,
  },
  communityTitle: {
    fontSize: 23,
    fontWeight: "800",
    color: "#1c1a1a",
    textAlign: "right",
    writingDirection: "rtl",
  },
  linkText: {
    fontSize: 13,
    color: "#5a4f4b",
    fontWeight: "600",
    textAlign: "right",
    writingDirection: "rtl",
  },
  storyRow: {
    width: "100%",
    paddingBottom: 10,
    paddingRight: 4,
  },
  storyCard: {
    width: 290,
    backgroundColor: "#f8f4ef",
    borderRadius: 26,
    overflow: "hidden",
    marginLeft: 12,
    borderWidth: 1,
    borderColor: "#e8e0d8",
  },
  storyImage: {
    width: "100%",
    height: 220,
  },
  storyMetaRow: {
    flexDirection: "row-reverse",
    justifyContent: "space-between",
    paddingHorizontal: 12,
    paddingTop: 12,
    alignItems: "center",
  },
  storyStatus: {
    fontSize: 12,
    fontWeight: "700",
    color: "#1d1d1d",
    backgroundColor: "#e5d39c",
    borderRadius: 16,
    paddingHorizontal: 10,
    paddingVertical: 6,
    textAlign: "right",
    writingDirection: "rtl",
  },
  storyTime: {
    fontSize: 12,
    color: "#5f5958",
    textAlign: "right",
    writingDirection: "rtl",
  },
  storyName: {
    textAlign: "right",
    writingDirection: "rtl",
    fontSize: 17,
    fontWeight: "800",
    color: "#1a1b1d",
    paddingHorizontal: 12,
    paddingTop: 8,
  },
  storyDescription: {
    textAlign: "right",
    writingDirection: "rtl",
    fontSize: 12,
    color: "#5f5958",
    lineHeight: 18,
    paddingHorizontal: 12,
    paddingTop: 6,
    paddingBottom: 8,
  },
  storyFooter: {
    flexDirection: "row-reverse",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingBottom: 14,
  },
  storyFooterText: {
    fontSize: 13,
    color: "#2c2a2a",
    fontWeight: "700",
    textAlign: "right",
    writingDirection: "rtl",
  },
  storyFooterBadge: {
    fontSize: 18,
    color: "#ec5d58",
  },
  bottomBanner: {
    marginTop: 22,
    backgroundColor: "#f4d18b",
    borderRadius: 24,
    paddingHorizontal: 18,
    paddingVertical: 18,
    flexDirection: "row-reverse",
    alignItems: "center",
    justifyContent: "space-between",
  },
  bannerText: {
    fontSize: 16,
    fontWeight: "800",
    color: "#1a1a1a",
    textAlign: "right",
    writingDirection: "rtl",
  },
  bannerSubText: {
    flex: 1,
    fontSize: 12,
    color: "#574d48",
    textAlign: "right",
    writingDirection: "rtl",
    marginHorizontal: 12,
    lineHeight: 18,
  },
  bannerIconWrap: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: "#f9f1dc",
    alignItems: "center",
    justifyContent: "center",
  },
  bannerIcon: {
    fontSize: 20,
    color: "#1a1a1a",
  },
  tabBar: {
    position: "absolute",
    left: 16,
    right: 16,
    bottom: 16,
    backgroundColor: "#f6f1ea",
    borderRadius: 22,
    paddingVertical: 10,
    paddingHorizontal: 12,
    flexDirection: "row-reverse",
    justifyContent: "space-around",
    borderWidth: 1,
    borderColor: "#e8dfd5",
    shadowColor: "#000",
    shadowOpacity: 0.06,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 6 },
    elevation: 4,
  },
  tabItem: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 16,
    minWidth: 60,
  },
  activeTab: {
    backgroundColor: "#f1e1bb",
  },
  tabIcon: {
    fontSize: 20,
    color: "#564d49",
  },
  activeTabIcon: {
    color: "#1b1b1b",
  },
  tabLabel: {
    marginTop: 4,
    fontSize: 11,
    color: "#564d49",
    textAlign: "right",
    writingDirection: "rtl",
    alignSelf: "stretch",
  },
  activeTabLabel: {
    color: "#1b1b1b",
    fontWeight: "700",
  },
});

export default Homescreen;
