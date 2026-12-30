import { Ionicons } from "@expo/vector-icons";
import { useState } from "react";
import { FlatList, Modal, Pressable, StyleSheet, Text, View } from "react-native";
import { themed, useColors } from "../../constants/theme";

interface Props {
  label: string;
  value: string;
  options: readonly string[];
  placeholder?: string;
  error?: string | null;
  onChange: (value: string) => void;
}

export default function SelectField({ label, value, options, placeholder = "Select…", error, onChange }: Props) {
  const styles = useStyles();
  const COLORS = useColors();
  const [open, setOpen] = useState(false);

  return (
    <View style={styles.wrap}>
      <Text style={styles.label}>{label}</Text>

      <Pressable
        onPress={() => setOpen(true)}
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${value || "not selected"}`}
        style={[styles.box, !!error && styles.boxError]}
      >
        <Text style={[styles.value, !value && styles.placeholder]} numberOfLines={1}>
          {value || placeholder}
        </Text>
        <Ionicons name="chevron-down" size={18} color={COLORS.primaryInk} />
      </Pressable>

      {error ? <Text style={styles.error}>{error}</Text> : null}

      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <Pressable style={styles.backdrop} onPress={() => setOpen(false)}>
          <Pressable style={styles.sheet} onPress={() => undefined}>
            <Text style={styles.sheetTitle}>{label}</Text>
            <FlatList
              data={options as string[]}
              keyExtractor={(o) => o}
              renderItem={({ item }) => {
                const selected = item === value;
                return (
                  <Pressable
                    style={styles.option}
                    onPress={() => {
                      onChange(item);
                      setOpen(false);
                    }}
                  >
                    <Text style={[styles.optionText, selected && styles.optionSelected]}>{item}</Text>
                    {selected ? <Ionicons name="checkmark" size={20} color={COLORS.primaryInk} /> : null}
                  </Pressable>
                );
              }}
            />
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

const useStyles = themed((COLORS) => StyleSheet.create({
  wrap: { gap: 6 },
  label: { color: COLORS.text, fontSize: 13.5, fontWeight: "700" },
  box: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: COLORS.card,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 15,
    gap: 8,
  },
  boxError: { borderColor: COLORS.danger },
  value: { flex: 1, color: COLORS.text, fontSize: 15.5, fontWeight: "600" },
  placeholder: { color: COLORS.textFaint, fontWeight: "500" },
  error: { color: COLORS.danger, fontSize: 12.5, fontWeight: "600" },
  backdrop: { flex: 1, backgroundColor: "rgba(10,30,60,0.45)", justifyContent: "center", padding: 24 },
  sheet: { backgroundColor: COLORS.card, borderRadius: 20, paddingVertical: 12, maxHeight: "70%" },
  sheetTitle: { color: COLORS.text, fontSize: 16, fontWeight: "800", paddingHorizontal: 18, paddingVertical: 8 },
  option: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 18,
    paddingVertical: 14,
  },
  optionText: { color: COLORS.text, fontSize: 15, fontWeight: "600", flex: 1, paddingRight: 8 },
  optionSelected: { color: COLORS.primaryInk, fontWeight: "800" },
}));
