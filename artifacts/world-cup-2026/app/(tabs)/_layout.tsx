import { BlurView } from "expo-blur";
import { isLiquidGlassAvailable } from "expo-glass-effect";
import { Tabs } from "expo-router";
import { Icon, Label, NativeTabs } from "expo-router/unstable-native-tabs";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import React from "react";
import { Platform, StyleSheet, View, useColorScheme } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useColors } from "@/hooks/useColors";

/** Icône d'onglet — uniquement MaterialCommunityIcons (fiable sur Android et web) */
type MCName = React.ComponentProps<typeof MaterialCommunityIcons>["name"];

function TabIcon({
  icon,
  iconFocused,
  color,
  focused,
}: {
  icon: MCName;
  iconFocused: MCName;
  color: string;
  focused: boolean;
}) {
  return (
    <MaterialCommunityIcons
      name={focused ? iconFocused : icon}
      size={24}
      color={color}
    />
  );
}

/** Branche iOS 26+ liquid glass (NativeTabs) */
function NativeTabLayout() {
  return (
    <NativeTabs>
      <NativeTabs.Trigger name="index">
        <Icon sf={{ default: "house", selected: "house.fill" }} />
        <Label>Accueil</Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="calendrier">
        {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
        <Icon sf={{ default: "calendar", selected: "calendar.fill" } as any} />
        <Label>Calendrier</Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="resultats">
        <Icon sf={{ default: "sportscourt", selected: "sportscourt.fill" }} />
        <Label>Résultats</Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="classement">
        <Icon sf={{ default: "trophy", selected: "trophy.fill" }} />
        <Label>Classement</Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="pronostics">
        <Icon sf={{ default: "target", selected: "target" }} />
        <Label>Pronostics</Label>
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}

/** Branche Android / iOS classique — barre flottante moderne */
function ClassicTabLayout() {
  const colors = useColors();
  const colorScheme = useColorScheme();
  const isDark = colorScheme === "dark";
  const insets = useSafeAreaInsets();
  const isIOS = Platform.OS === "ios";
  const isWeb = Platform.OS === "web";

  const BAR_HEIGHT = 62;
  const BAR_MARGIN_BOTTOM = isWeb ? 8 : 12;
  const BAR_MARGIN_H = isWeb ? 16 : 12;

  // Espace total sous le contenu = hauteur barre + marge + safe area bottom
  const bottomInsetForContent = BAR_HEIGHT + BAR_MARGIN_BOTTOM + insets.bottom;

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.red,
        tabBarInactiveTintColor: colors.mutedForeground,
        tabBarLabelStyle: {
          fontSize: 10,
          fontFamily: "Inter_600SemiBold",
          marginTop: 0,
          marginBottom: 6,
        },
        tabBarIconStyle: {
          marginTop: 6,
        },
        tabBarStyle: {
          position: "absolute",
          bottom: insets.bottom + BAR_MARGIN_BOTTOM,
          left: BAR_MARGIN_H,
          right: BAR_MARGIN_H,
          height: BAR_HEIGHT,
          borderRadius: 22,
          borderTopWidth: 0,
          backgroundColor: isDark ? "#1A2540" : colors.card,
          // Ombre Android
          elevation: 12,
          // Ombre iOS / web
          shadowColor: "#000",
          shadowOffset: { width: 0, height: 6 },
          shadowOpacity: isDark ? 0.4 : 0.14,
          shadowRadius: 18,
          // Légère bordure subtile
          borderWidth: StyleSheet.hairlineWidth,
          borderColor: isDark ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.06)",
          overflow: "visible",
        },
        tabBarItemStyle: {
          borderRadius: 18,
          marginHorizontal: 2,
        },
        tabBarBackground: () =>
          isIOS ? (
            <BlurView
              intensity={80}
              tint={isDark ? "dark" : "light"}
              style={[StyleSheet.absoluteFill, { borderRadius: 22, overflow: "hidden" }]}
            />
          ) : null,
        // Expose le padding bottom pour les écrans
        tabBarHideOnKeyboard: true,
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: "Accueil",
          tabBarIcon: ({ color, focused }) => (
            <TabIcon icon="home-outline" iconFocused="home" color={color} focused={focused} />
          ),
        }}
      />
      <Tabs.Screen
        name="calendrier"
        options={{
          title: "Calendrier",
          tabBarIcon: ({ color, focused }) => (
            <TabIcon icon="calendar-month-outline" iconFocused="calendar-month" color={color} focused={focused} />
          ),
        }}
      />
      <Tabs.Screen
        name="resultats"
        options={{
          title: "Résultats",
          tabBarIcon: ({ color, focused }) => (
            <TabIcon icon="soccer" iconFocused="soccer" color={color} focused={focused} />
          ),
        }}
      />
      <Tabs.Screen
        name="classement"
        options={{
          title: "Classement",
          tabBarIcon: ({ color, focused }) => (
            <TabIcon icon="trophy-outline" iconFocused="trophy" color={color} focused={focused} />
          ),
        }}
      />
      <Tabs.Screen
        name="pronostics"
        options={{
          title: "Pronostics",
          tabBarIcon: ({ color, focused }) => (
            <TabIcon icon="bullseye" iconFocused="bullseye-arrow" color={color} focused={focused} />
          ),
        }}
      />
    </Tabs>
  );
}

export default function TabLayout() {
  if (isLiquidGlassAvailable()) {
    return <NativeTabLayout />;
  }
  return <ClassicTabLayout />;
}
