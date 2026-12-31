import { SignedInTheme, PersonalServices } from "../shared/theme/ServiceTheme";
import PersonalHomeScreen from "../features/home/screens/PersonalHomeScreen";
import { RegularScene as PersonalScene } from "./PersonalPawMenu";
import PersonalTabs from "./PersonalTabs";
import AssistantScreen from "../features/assistant/AssistantScreen";
import { RegularScene } from "./PawMenu";
import ImpactScreen from "../features/impact/ImpactScreen";
import Stores, { StoreDetails } from "../features/stores/Directory";
import RescuerNavigator from "./RescuerNavigator";
import AdminNavigator from "./AdminNavigator";
import Membership from "../features/admin/components/Membership";
import React from "react";
import { getFocusedRouteNameFromRoute, NavigationContainer } from "@react-navigation/native";
import { View } from "react-native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import HomeScreen from "../features/home/screens/HomeScreen";
import CommunityPostsScreen from "../features/community/screens/CommunityPostsScreen";
import AccountScreen from "../features/account/screens/AccountScreen";
import LoginScreen from "../features/auth/screens/LoginScreen";
import SignupScreen from "../features/auth/screens/SignupScreen";
import AccountTypeScreen from "../features/auth/screens/AccountTypeScreen";
import ProfessionalTypeScreen from "../features/auth/screens/ProfessionalTypeScreen";
import AnimalReportScreen from "../features/services/screens/AnimalReportScreen";
import AdoptionRequestsScreen from "../features/adoption/screens/AdoptionRequestsScreen";
import AdoptionDetailsScreen from "../features/adoption/screens/AdoptionDetailsScreen";
import AdoptionFormScreen from "../features/adoption/screens/AdoptionFormScreen";
import BubbleTabBar from "./BubbleTabBar";
import AdoptionScreen from "../features/adoption/screens/AdoptionScreen";
import AppointmentDetailsScreen from "../features/appointments/screens/AppointmentDetailsScreen";
import AppointmentsScreen from "../features/appointments/screens/AppointmentsScreen";
import ClinicDetailsScreen from "../features/appointments/screens/ClinicDetailsScreen";
import BookAppointmentScreen from "../features/appointments/screens/BookAppointmentScreen";
import ClinicsScreen from "../features/services/screens/ClinicsScreen";
import LostFoundScreen from "../features/lostFound/screens/LostFoundScreen";
import AddLostFoundScreen from "../features/lostFound/screens/AddLostFoundScreen";
import LostFoundDetailsScreen from "../features/lostFound/screens/LostFoundDetailsScreen";
import MyLostFoundScreen from "../features/lostFound/screens/MyLostFoundScreen";
import EmergencyScreen from "../features/sos/screens/EmergencyScreen";
import MyReportsScreen from "../features/sos/screens/MyReportsScreen";
import MyPetsScreen from "../features/pets/screens/MyPetsScreen";
import AddPetScreen from "../features/pets/screens/AddPetScreen";
import EditPetScreen from "../features/pets/screens/EditPetScreen";
import PetDetailsScreen from "../features/pets/screens/PetDetailsScreen";
import RescueDetailsScreen from "../features/sos/screens/RescueDetailsScreen";
import VeterinarianNavigator from "./VeterinarianNavigator";
import { Context as AuthContext } from "../features/auth/context/AuthContext";
import { isVeterinarian } from "../features/auth/utils/registration";

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();
const AuthStack = createNativeStackNavigator();
const HomeStack = createNativeStackNavigator();

const AdoptionTabs = createBottomTabNavigator();

function AdoptionNavigator() {
  return (
    <AdoptionTabs.Navigator initialRouteName="AdoptionListings" backBehavior="none"
      screenOptions={{ headerShown: false, animation: "fade" }}
      tabBar={props => <BubbleTabBar {...props} />}>
      <AdoptionTabs.Screen name="AdoptionListings" options={{ title: "إعلانات التبني" }} component={AdoptionScreen} />
      <AdoptionTabs.Screen name="MyAdoptions" options={{ title: "إعلاناتي" }} component={AdoptionScreen} />
      <AdoptionTabs.Screen name="AdoptionRequests" options={{ title: "طلباتي" }} component={AdoptionRequestsScreen} />
    </AdoptionTabs.Navigator>
  );
}

function usePersonalHome() {
  const { state: { profile, user } } = React.useContext(AuthContext);
  return profile?.accountType === "personal" && profile.uid === user?.uid;
}

function ServiceLayout({children,route}) {
  const personal = usePersonalHome();
  if (personal && !["Home", "Impact", "inapp"].includes(route.name)) return <SignedInTheme>{children}</SignedInTheme>;
  const enabled = personal && route.name === "Home";
  return <PersonalServices.Provider value={enabled}>{children}</PersonalServices.Provider>;
}

const HomeNavigator = () => (
  <HomeStack.Navigator screenLayout={props => <ServiceLayout {...props} />} screenOptions={{ headerShown: false }}>
    <HomeStack.Screen name="Home" component={usePersonalHome() ? PersonalHomeScreen : HomeScreen} />
    <HomeStack.Screen name="AnimalReport" component={AnimalReportScreen} />
    <HomeStack.Screen name="Adoption" component={AdoptionNavigator} />
    <HomeStack.Screen name="ListingRequests" component={AdoptionRequestsScreen} />
    <HomeStack.Screen name="AdoptionDetails" component={AdoptionDetailsScreen} />
    <HomeStack.Screen name="AdoptionForm" component={AdoptionFormScreen} />
    <HomeStack.Screen name="ClinicDetails" component={ClinicDetailsScreen} />
    <HomeStack.Screen name="BookAppointment" component={BookAppointmentScreen} />
    <HomeStack.Screen name="Stores" component={Stores} />
    <HomeStack.Screen name="StoreDetails" component={StoreDetails} />
    <HomeStack.Screen name="Clinics" component={ClinicsScreen} />
    <HomeStack.Screen name="LostFound" component={LostFoundScreen} />
    <HomeStack.Screen name="AddLostFound" component={AddLostFoundScreen} />
    <HomeStack.Screen name="LostFoundDetails" component={LostFoundDetailsScreen} />
    <HomeStack.Screen name="MyLostFound" component={MyLostFoundScreen} />
    <HomeStack.Screen name="Emergency" component={EmergencyScreen} />
    <HomeStack.Screen name="RescueDetails" component={RescueDetailsScreen} />
  </HomeStack.Navigator>
);

const AuthenticationStack = ({ entry }) => (
  <AuthStack.Navigator key={entry} initialRouteName={entry} screenOptions={{ headerShown: false }}>
    {entry === "login" && <AuthStack.Screen name="login" component={LoginScreen} />}
    {entry !== "signup" && <AuthStack.Screen name="accountType" component={AccountTypeScreen} />}
    {entry !== "signup" && <AuthStack.Screen name="professionalType" component={ProfessionalTypeScreen} />}
    <AuthStack.Screen name="signup">
      {props => (
        <SignupScreen
          key={`${props.route.params?.accountType ?? ""}:${props.route.params?.specialty ?? ""}`}
          {...props}
        />
      )}
    </AuthStack.Screen>
  </AuthStack.Navigator>
);

function MainTabBar(props) {
  const personal = usePersonalHome();
  const route = props.state.routes[props.state.index];
  const screen = getFocusedRouteNameFromRoute(route) ?? "Home";
  if (route.name === "Homescreen" && screen !== "Home") {
    // نحافظ على مساحة مؤشر الشاشة السفلي عند إخفاء شريط التنقل.
    return <View style={{ height: props.insets.bottom, backgroundColor: "#f5f0e7" }} />;
  }
  return personal ? <PersonalTabs {...props} /> : <BubbleTabBar {...props} main />;
}

function UserScene(props) {
  return usePersonalHome() ? <PersonalScene {...props}/> : <RegularScene {...props}/>;
}
const BottomTabs = () => (
  <Tab.Navigator screenLayout={props => <UserScene {...props} />} initialRouteName="Homescreen"
    screenOptions={{ headerShown: false, animation: "fade" }}
    tabBar={props => <MainTabBar {...props} />}>
    <Tab.Screen name="Homescreen" component={HomeNavigator} options={{ title: "الرئيسية" }} />
    <Tab.Screen name="communityposts" component={CommunityPostsScreen} options={{ title: "المنشورات" }} />
    <Tab.Screen name="account" component={AccountScreen} options={{ title: "حسابي" }} />
  </Tab.Navigator>
);

/** @param {{ user: import("firebase/auth").User | null, entry: string }} props */
export default function AppNavigator({ user, entry }) {
  const { state } = React.useContext(AuthContext);
  const vet = isVeterinarian(state.profile) && state.profile.uid === user?.uid;
  return (
    <Membership key={user?.uid ?? "guest"} uid={user?.uid}>{admin =>
    <NavigationContainer>
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        {admin ? <Stack.Screen name="Admin" component={AdminNavigator} /> : user && entry === "main" ? (
          state.profile?.uid === user.uid && state.profile.specialty === "rescuer" ?
          <Stack.Screen name="Rescuer" navigationKey={user.uid} component={RescuerNavigator} /> :
          vet ? <Stack.Screen name="Veterinarian" navigationKey={user.uid} component={VeterinarianNavigator} /> :
          <Stack.Group navigationKey={user.uid} screenLayout={props => <ServiceLayout {...props} />}>
            <Stack.Screen name="inapp" component={BottomTabs} />
            <Stack.Screen name="Impact" component={ImpactScreen} />
            <Stack.Screen name="Assistant" component={AssistantScreen} />
            <Stack.Screen name="MyReports" component={MyReportsScreen} />
            <Stack.Screen name="AppointmentDetails" component={AppointmentDetailsScreen} />
            <Stack.Screen name="MyAppointments" component={AppointmentsScreen} />
            <Stack.Screen name="MyPets" component={MyPetsScreen} />
            <Stack.Screen name="AddPet" component={AddPetScreen} />
            <Stack.Screen name="EditPet" component={EditPetScreen} />
            <Stack.Screen name="PetDetails" component={PetDetailsScreen} />
          </Stack.Group>
        ) : (
          <Stack.Screen name="authentication">
            {props => <AuthenticationStack {...props} entry={entry} />}
          </Stack.Screen>
        )}
      </Stack.Navigator>
    </NavigationContainer>}
    </Membership>
  );
}
