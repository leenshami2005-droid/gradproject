import React, { useState, useContext, useEffect, useCallback } from "react";
import { NavigationContainer } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import Homescreen from "./src/screens/Homescreen";
import CommunityPostsScreen from "./src/screens/CommunityPostsScreen";
import AccountScreen from "./src/screens/account";
import LoginScreen from "./src/screens/authentication/login";
import SignupScreen from "./src/screens/authentication/signup";
import SplashScreen from "./src/screens/splash";
import AnimalReportScreen from "./src/screens/services/AnimalReportScreen";
import AdoptionScreen from "./src/screens/services/AdoptionScreen";
import ClinicsScreen from "./src/screens/services/ClinicsScreen";
import LostFoundScreen from "./src/screens/services/LostFoundScreen";
import EmergencyScreen from "./src/screens/services/EmergencyScreen";
import {  Provider as AuthProvider,
  Context as AuthContext } from  "./src/context/authcontext";
import { LocationProvider } from "./src/context/locationcontext";
import { useFonts } from "expo-font";
import { BalooBhaijaan2_400Regular } from "@expo-google-fonts/baloo-bhaijaan-2/400Regular";
import { BalooBhaijaan2_700Bold } from "@expo-google-fonts/baloo-bhaijaan-2/700Bold";
import MyReportsScreen from "./src/screens/services/MyReportsScreen";
import MyPetsScreen from "./src/screens/pets/MyPetsScreen";
import AddPetScreen from "./src/screens/pets/AddPetScreen";
import EditPetScreen from "./src/screens/pets/EditPetScreen";
import PetDetailsScreen from "./src/screens/pets/PetDetailsScreen";
import HealthRecordsScreen from "./src/screens/pets/HealthRecordsScreen";
import VaccinationsScreen from "./src/screens/pets/VaccinationsScreen";
import { PetsProvider } from "./src/context/petscontext";
import { SOSProvider } from "./src/context/soscontext";
import RescueDetailsScreen from "./src/screens/services/RescueDetailsScreen";

import LocationPickerScreen from "./src/screens/LocationPickerScreen";
const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();
const AuthStack = createNativeStackNavigator();
const HomeStack = createNativeStackNavigator();

const HomeNavigator = () => (
  <HomeStack.Navigator screenOptions={{ headerShown: false }}>
    <HomeStack.Screen name="Home" component={Homescreen} />
    <HomeStack.Screen name="AnimalReport" component={AnimalReportScreen} />
    <HomeStack.Screen name="Adoption" component={AdoptionScreen} />
    <HomeStack.Screen name="Clinics" component={ClinicsScreen} />
    <HomeStack.Screen name="LostFound" component={LostFoundScreen} />
    <HomeStack.Screen name="Emergency" component={EmergencyScreen} />
      <HomeStack.Screen name="RescueDetails"   component={RescueDetailsScreen}
    />
  </HomeStack.Navigator>
);

const AuthenticationStack = () => (
  <AuthStack.Navigator>
    <AuthStack.Screen name="login" component={LoginScreen} />
    <AuthStack.Screen name="signup" component={SignupScreen} />
  </AuthStack.Navigator>
);

const BottomTabs = () => (
  <Tab.Navigator  screenOptions={{
    headerShown: false,
    tabBarStyle: {
      direction: 'rtl',
    },
  }}>
    <Tab.Screen
      name="Homescreen"
      component={HomeNavigator}
    />
    <Tab.Screen name="communityposts" component={CommunityPostsScreen} />
    <Tab.Screen name="account" component={AccountScreen} />
  </Tab.Navigator>
);

function App() {
  const [splashscreen, setsplashscreen] = useState(true);
  const { state, listenToAuth } = useContext(AuthContext);
  const handleSplashFinish = useCallback(() => setsplashscreen(false), []);
  const [petFontsLoaded, petFontError] = useFonts({
    RifqRegular: BalooBhaijaan2_400Regular,
    RifqBold: BalooBhaijaan2_700Bold,
  });

  useEffect(() => listenToAuth(), [listenToAuth]);

  if (splashscreen || state.loading || (!petFontsLoaded && !petFontError)) {
    return <SplashScreen onFinish={handleSplashFinish} />;
  }

  return (
    
    <PetsProvider key={state.user?.uid ?? "guest"}>
      <LocationProvider>
        <SOSProvider>
    <NavigationContainer>
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        {state.user ? (
          <Stack.Group navigationKey={state.user.uid}>
            <Stack.Screen name="inapp" component={BottomTabs} />
            <Stack.Screen name="MyReports" component={MyReportsScreen} />
            <Stack.Screen name="MyPets" component={MyPetsScreen} />
            <Stack.Screen name="AddPet" component={AddPetScreen} />
            <Stack.Screen name="EditPet" component={EditPetScreen} />
            <Stack.Screen name="PetDetails" component={PetDetailsScreen} />
            <Stack.Screen name="HealthRecords" component={HealthRecordsScreen} />
            <Stack.Screen name="Vaccinations" component={VaccinationsScreen} />
          </Stack.Group>
        ) : (
          <Stack.Screen name="authentication" component={AuthenticationStack} />
        )}
      </Stack.Navigator>
    </NavigationContainer>
        </SOSProvider>
      </LocationProvider>
    </PetsProvider>
  );
}

export default function Root() {
  return (
    <AuthProvider>
      <App />
    </AuthProvider>
  );
}
