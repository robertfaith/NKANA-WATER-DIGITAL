import { Ionicons } from "@expo/vector-icons";
import { Modal, Pressable, StyleSheet, Text } from "react-native";
import { themed, useColors } from "../../constants/theme";

export interface Choice {
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  onPress: () => void;
}

interface Props {
  visible: boolean;
  title: string;
  choices: Choice[];
  onClose: () => void;
}

/** Works on phone and web (unlike Alert.alert buttons). */
export default function ChoiceModal({ visible, title, choices, onClose }: Props) {
  const styles = useStyles();
  const COLORS = useColors();
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Pressable style={styles.sheet} onPress={() => undefined}>
          <Text style={styles.title}>{title}</Text>
          {choices.map((c) => (
            <Pressable
              key={c.label}
              style={({ pressed }) => [styles.choice, pressed && { opacity: 0.7 }]}
              onPress={() => {
                onClose();
                c.onPress();
              }}
            >
              <Ionicons name={c.icon} size={22} color={COLORS.primaryInk} />
              <Text style={styles.choiceText}>{c.label}</Text>
            </Pressable>
          ))}
          <Pressable style={styles.cancel} onPress={onClose}>
            <Text style={styles.cancelText}>Cancel</Text>
          </Pressable>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const useStyles = themed((COLORS) => StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: "rgba(10,30,60,0.45)", justifyContent: "flex-end", padding: 16 },
  sheet: { backgroundColor: COLORS.card, borderRadius: 22, padding: 16, gap: 4 },
  title: { color: COLORS.text, fontSize: 16, fontWeight: "800", marginBottom: 8, paddingHorizontal: 4 },
  choice: { flexDirection: "row", alignItems: "center", gap: 14, paddingVertical: 14, paddingHorizontal: 4 },
  choiceText: { color: COLORS.text, fontSize: 15.5, fontWeight: "600" },
  cancel: { alignItems: "center", paddingVertical: 14, marginTop: 4 },
  cancelText: { color: COLORS.textDim, fontSize: 15, fontWeight: "700" },
}));
