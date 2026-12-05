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
const [splashscreen , setsplashscreen] =useState(true)
const { state, listenToAuth } = useContext(AuthContext);
const handleSplashFinish = useCallback(() => {
  setsplashscreen(false);
}, []);

useEffect(() => {
  const unsubscribe = listenToAuth();

  return unsubscribe;
}, [listenToAuth]);
if(splashscreen || state.loading){
  return <SplashScreen onFinish={handleSplashFinish} />;
}

return (
  <NavigationContainer>
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      {state.user ? (
        <Stack.Screen
          name="inapp"
          component={BottomTabs}
        />
      ) : (
        <Stack.Screen
          name="authentication"
          component={AuthenticationStack}
        />
      )}
    </Stack.Navigator>
  </NavigationContainer>
);


}

export default function Root() {
  return (
    <AuthProvider>
      <App />
    </AuthProvider>
  );
}
