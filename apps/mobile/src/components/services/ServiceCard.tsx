import { Ionicons } from "@expo/vector-icons";
import { Pressable, StyleSheet, Text, useWindowDimensions } from "react-native";
import { COLORS } from "../../constants/colors";

interface Props {
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  onPress: () => void;
}

export default function ServiceCard({ label, icon, onPress }: Props) {
  const { width } = useWindowDimensions();
  const small = width < 360;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => [styles.card, { minHeight: small ? 88 : 100 }, pressed && styles.pressed]}
    >
      <Ionicons name={icon} size={small ? 26 : 30} color={COLORS.primary} />
      <Text style={[styles.label, small && { fontSize: 12.5 }]} numberOfLines={2}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexBasis: "47.5%",
    flexGrow: 1,
    backgroundColor: COLORS.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#DCE8F7",
    paddingVertical: 18,
    paddingHorizontal: 10,
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
    shadowColor: COLORS.primaryDark,
    shadowOpacity: 0.08,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 2,
  },
  pressed: { transform: [{ scale: 0.97 }], opacity: 0.92 },
  label: { color: COLORS.primaryDark, fontSize: 13.5, fontWeight: "800", textAlign: "center" },
});
