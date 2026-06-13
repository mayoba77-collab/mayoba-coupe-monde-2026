import { Image } from "expo-image";
import React, { useEffect, useRef } from "react";
import { Animated, Dimensions, Platform, StyleSheet, Text, View } from "react-native";

// useNativeDriver is not supported on web
const nativeDriven = Platform.OS !== "web";

const { width } = Dimensions.get("window");
const NAVY = "#0A1628";
const GOLD = "#F4B942";

interface AnimatedSplashProps {
  onFinish: () => void;
}

export function AnimatedSplash({ onFinish }: AnimatedSplashProps) {
  const logoScale = useRef(new Animated.Value(0.6)).current;
  const logoOpacity = useRef(new Animated.Value(0)).current;
  const titleOpacity = useRef(new Animated.Value(0)).current;
  const titleTranslate = useRef(new Animated.Value(20)).current;
  const subtitleOpacity = useRef(new Animated.Value(0)).current;
  const overlayOpacity = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    Animated.sequence([
      // 1 — Logo apparaît avec zoom
      Animated.parallel([
        Animated.spring(logoScale, {
          toValue: 1,
          friction: 6,
          tension: 80,
          useNativeDriver: nativeDriven,
        }),
        Animated.timing(logoOpacity, {
          toValue: 1,
          duration: 400,
          useNativeDriver: nativeDriven,
        }),
      ]),
      // 2 — Titre monte
      Animated.parallel([
        Animated.timing(titleOpacity, {
          toValue: 1,
          duration: 350,
          useNativeDriver: nativeDriven,
        }),
        Animated.timing(titleTranslate, {
          toValue: 0,
          duration: 350,
          useNativeDriver: nativeDriven,
        }),
      ]),
      // 3 — Sous-titre
      Animated.timing(subtitleOpacity, {
        toValue: 1,
        duration: 300,
        useNativeDriver: nativeDriven,
      }),
      // 4 — Pause
      Animated.delay(600),
      // 5 — Fade out global
      Animated.timing(overlayOpacity, {
        toValue: 0,
        duration: 450,
        useNativeDriver: nativeDriven,
      }),
    ]).start(() => {
      onFinish();
    });
  }, [logoScale, logoOpacity, titleOpacity, titleTranslate, subtitleOpacity, overlayOpacity, onFinish]);

  return (
    <Animated.View
      style={[
        StyleSheet.absoluteFill,
        styles.container,
        { opacity: overlayOpacity },
      ]}
      pointerEvents="none"
    >
      {/* Glow derrière le trophée */}
      <View style={styles.glowWrapper}>
        <View style={styles.glowOuter} />
        <View style={styles.glowInner} />
      </View>

      {/* Logo / Icône */}
      <Animated.View
        style={[
          styles.logoWrapper,
          { opacity: logoOpacity, transform: [{ scale: logoScale }] },
        ]}
      >
        <Image
          source={require("@/assets/images/icon.png")}
          style={styles.logo}
          contentFit="contain"
        />
      </Animated.View>

      {/* Titre */}
      <Animated.View
        style={{
          opacity: titleOpacity,
          transform: [{ translateY: titleTranslate }],
          alignItems: "center",
        }}
      >
        <Text style={styles.titleLine1}>Coupe du Monde</Text>
        <Text style={styles.titleYear}>2026</Text>
      </Animated.View>

      {/* Sous-titre */}
      <Animated.View style={{ opacity: subtitleOpacity, alignItems: "center", marginTop: 8 }}>
        <Text style={styles.subtitle}>🇺🇸 USA · 🇨🇦 Canada · 🇲🇽 Mexique</Text>
        <View style={styles.divider} />
        <Text style={styles.dates}>11 juin — 19 juillet 2026</Text>
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: NAVY,
    alignItems: "center",
    justifyContent: "center",
    zIndex: 999,
  },
  glowWrapper: {
    position: "absolute",
    alignItems: "center",
    justifyContent: "center",
  },
  glowOuter: {
    width: width * 0.8,
    height: width * 0.8,
    borderRadius: width * 0.4,
    backgroundColor: GOLD,
    opacity: 0.04,
  },
  glowInner: {
    position: "absolute",
    width: width * 0.45,
    height: width * 0.45,
    borderRadius: width * 0.225,
    backgroundColor: GOLD,
    opacity: 0.07,
  },
  logoWrapper: {
    marginBottom: 28,
  },
  logo: {
    width: 140,
    height: 140,
    borderRadius: 32,
  },
  titleLine1: {
    fontSize: 28,
    fontWeight: "700",
    color: "#FFFFFF",
    letterSpacing: 0.5,
    textAlign: "center",
  },
  titleYear: {
    fontSize: 52,
    fontWeight: "800",
    color: GOLD,
    letterSpacing: 2,
    lineHeight: 58,
    textAlign: "center",
  },
  subtitle: {
    fontSize: 14,
    color: "rgba(255,255,255,0.55)",
    textAlign: "center",
  },
  divider: {
    width: 40,
    height: 1,
    backgroundColor: GOLD,
    opacity: 0.4,
    marginVertical: 10,
  },
  dates: {
    fontSize: 12,
    color: "rgba(255,255,255,0.35)",
    letterSpacing: 0.3,
  },
});
