import { Ionicons } from "@expo/vector-icons";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { COLORS } from "../../constants/colors";

interface Props {
  checked: boolean;
  label: string;
  error?: string | null;
  onToggle: () => void;
}

export default function CheckboxRow({ checked, label, error, onToggle }: Props) {
  return (
    <View style={{ gap: 6 }}>
      <Pressable
        onPress={onToggle}
        accessibilityRole="checkbox"
        accessibilityState={{ checked }}
        style={styles.row}
      >
        <View style={[styles.box, checked && styles.boxOn, !!error && !checked && styles.boxError]}>
          {checked ? <Ionicons name="checkmark" size={16} color={COLORS.white} /> : null}
        </View>
        <Text style={styles.label}>{label}</Text>
      </Pressable>
      {error ? <Text style={styles.error}>{error}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", gap: 12, alignItems: "flex-start" },
  box: {
    width: 24,
    height: 24,
    borderRadius: 7,
    borderWidth: 2,
    borderColor: COLORS.border,
    backgroundColor: COLORS.card,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 1,
  },
  boxOn: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  boxError: { borderColor: COLORS.danger },
  label: { flex: 1, color: COLORS.text, fontSize: 14, lineHeight: 20 },
  error: { color: COLORS.danger, fontSize: 12.5, fontWeight: "600" },
});
