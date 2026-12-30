import { Ionicons } from "@expo/vector-icons";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { chooseTheme, themed, useColors, useTheme, type Theme } from "../../constants/theme";

const choices: { id: Theme; label: string; icon: keyof typeof Ionicons.glyphMap }[] = [
  { id: "light", label: "Light", icon: "sunny-outline" },
  { id: "dark", label: "Dark", icon: "moon-outline" },
  { id: "device", label: "Same as phone", icon: "phone-portrait-outline" },
];

export default function ThemePicker() {
  const styles = useStyles();
  const COLORS = useColors();
  const theme = useTheme();
  return (
    <View style={styles.card}>
      <Text style={styles.title}>Appearance</Text>
      <View style={styles.row} accessibilityRole="radiogroup" accessibilityLabel="Appearance">
        {choices.map(({ id, label, icon }) => {
          const chosen = theme === id;
          return (
            <Pressable
              key={id}
              onPress={() => chooseTheme(id)}
              accessibilityRole="radio"
              accessibilityState={{ checked: chosen }}
              aria-checked={chosen}
              style={[styles.choice, chosen && styles.chosen]}
            >
              <Ionicons name={icon} size={22} color={chosen ? COLORS.primaryInk : COLORS.textDim} />
              <Text style={[styles.label, chosen && styles.labelChosen]}>{label}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const useStyles = themed((COLORS) => StyleSheet.create({
  card: { backgroundColor: COLORS.card, borderRadius: 16, padding: 16, gap: 12 },
  title: { color: COLORS.text, fontSize: 15.5, fontWeight: "800" },
  row: { flexDirection: "row", gap: 10 },
  choice: {
    flex: 1,
    minHeight: 76,
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingHorizontal: 4,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: COLORS.border,
  },
  chosen: { borderColor: COLORS.primaryInk, backgroundColor: COLORS.softBg },
  label: { color: COLORS.textDim, fontSize: 12.5, fontWeight: "700", textAlign: "center" },
  labelChosen: { color: COLORS.primaryInk },
}));
