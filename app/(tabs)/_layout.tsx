import { colors } from "@/src/styles/theme";
import { Tabs } from "expo-router";
import React from "react";
import { Text } from "react-native";

export default function TabsLayout() {

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: "Inicio",
          tabBarIcon: () => <Text>🏠</Text>,
        }}
      />

      <Tabs.Screen
        name="rutinas/index"
        options={{
          title: "Rutinas",
          tabBarIcon: () => <Text>💪</Text>,
        }}
      />

      <Tabs.Screen
        name="planes/index"
        options={{
          title: "Planes",
          tabBarIcon: () => <Text>📋</Text>,
        }}
      />

      <Tabs.Screen
        name="asignaciones/index"
        options={{
          title: "Asignaciones",
          tabBarIcon: () => <Text>👥</Text>,
        }}
      />

      <Tabs.Screen
        name="progreso/index"
        options={{
          title: "Progreso",
          tabBarIcon: () => <Text>📸</Text>,
        }}
      />

      <Tabs.Screen
        name="chat/index"
        options={{
          title: "Chat",
          tabBarIcon: () => <Text>💬</Text>,
        }}
      />
    </Tabs>
  );
}
