import { Image } from "expo-image";
import React from "react";
import { StyleSheet, Text, View } from "react-native";

interface FlagBubbleProps {
  flag: string;
  size?: number;
  bg?: string;
}

export function FlagBubble({ flag, size = 52, bg = "#E8EDF5" }: FlagBubbleProps) {
  const isUrl = flag.startsWith("http://") || flag.startsWith("https://");
  const padding = size * 0.12;

  return (
    <View
      style={[
        styles.bubble,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: bg,
        },
      ]}
    >
      {isUrl ? (
        <Image
          source={{ uri: flag }}
          style={{
            width: size - padding * 2,
            height: size - padding * 2,
          }}
          contentFit="contain"
          transition={200}
        />
      ) : (
        <Text style={{ fontSize: size * 0.55 }}>{flag}</Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  bubble: {
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
});
