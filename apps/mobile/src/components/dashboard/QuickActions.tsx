import { Ionicons } from "@expo/vector-icons";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { COLORS } from "../../constants/colors";
import { QuickActionKey } from "../../types/dashboard.types";

const ITEMS: {
  key: QuickActionKey;
  label: string;
  full: string;
  icon: keyof typeof Ionicons.glyphMap;
  color: string;
  bg: string;
}[] = [
  { key: "consumption", label: "My Consumption", full: "My Consumption", icon: "stats-chart", color: "#0B5ED7", bg: "#E3F0FF" },
  { key: "history", label: "History", full: "Payment History", icon: "receipt", color: "#1E9E4A", bg: "#E6F6EC" },
  { key: "complaints", label: "Complaints", full: "Complaints", icon: "headset", color: "#D97706", bg: "#FFF1DB" },
  { key: "account", label: "Account", full: "Account Details", icon: "person-circle", color: "#7C3AED", bg: "#EFE8FF" },
];

export default function QuickActions({ onSelect }: { onSelect: (key: QuickActionKey) => void }) {
  return (
    <View>
      <View style={styles.headingRow}>
        <View style={styles.accent} />
        <Text style={styles.heading}>Quick Access</Text>
      </View>

      <View style={styles.row}>
        {ITEMS.map((item) => (
          <Pressable
            key={item.key}
            accessibilityRole="button"
            accessibilityLabel={item.full}
            onPress={() => onSelect(item.key)}
            style={({ pressed }) => [styles.tile, pressed && styles.pressed]}
          >
            <View style={[styles.iconCircle, { backgroundColor: item.bg }]}>
              <Ionicons name={item.icon} size={22} color={item.color} />
            </View>
            <Text style={styles.label} numberOfLines={2}>
              {item.label}
            </Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  headingRow: { flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 12 },
  accent: { width: 4, height: 16, borderRadius: 2, backgroundColor: COLORS.primary },
  heading: { color: COLORS.text, fontSize: 16, fontWeight: "800" },

  row: { flexDirection: "row", gap: 10 },
  tile: {
    flex: 1,
    backgroundColor: COLORS.card,
    borderRadius: 18,
    paddingVertical: 14,
    alignItems: "center",
    gap: 8,
    shadowColor: COLORS.primaryDark,
    shadowOpacity: 0.1,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 3,
  },
  pressed: { transform: [{ scale: 0.94 }], opacity: 0.9 },
  iconCircle: {
    width: 46,
    height: 46,
    borderRadius: 23,
    alignItems: "center",
    justifyContent: "center",
  },
  label: { color: COLORS.text, fontSize: 11.5, fontWeight: "700", textAlign: "center" },
});