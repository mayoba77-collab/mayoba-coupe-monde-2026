import React, { useState } from "react";
import { View, Text, StyleSheet, Pressable } from "react-native";

export default function App() {
  const [count, setCount] = useState(0);

  return (
    <View style={styles.container}>
      <Text style={styles.title}>⚽ Coupe du Monde 2026</Text>

      <Text style={styles.counter}>Clics : {count}</Text>

      <Pressable
        style={styles.button}
        onPress={() => setCount(count + 1)}
      >
        <Text style={styles.buttonText}>Clique moi</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#0f172a",
  },
  title: {
    color: "white",
    fontSize: 22,
    fontWeight: "bold",
    marginBottom: 20,
  },
  counter: {
    color: "#93c5fd",
    fontSize: 18,
    marginBottom: 20,
  },
  button: {
    backgroundColor: "#22c55e",
    padding: 12,
    borderRadius: 10,
  },
  buttonText: {
    color: "white",
    fontWeight: "bold",
  },
});