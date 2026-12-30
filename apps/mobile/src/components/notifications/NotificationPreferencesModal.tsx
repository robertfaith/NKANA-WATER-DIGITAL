import { Ionicons } from "@expo/vector-icons";
import { Modal, Pressable, StyleSheet, Switch, Text, View } from "react-native";
import { themed, useColors } from "../../constants/theme";
import { useCategoryMeta, CATEGORY_ORDER } from "../../services/notificationCategories";
import { NotificationCategory, NotificationPrefs } from "../../services/notifications.types";

interface Props {
  visible: boolean;
  prefs: NotificationPrefs;
  onChange: (category: NotificationCategory, enabled: boolean) => void;
  onClose: () => void;
}

export default function NotificationPreferencesModal({ visible, prefs, onChange, onClose }: Props) {
  const styles = useStyles();
  const CATEGORY_META = useCategoryMeta();
  const COLORS = useColors();
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Pressable style={styles.sheet} onPress={() => undefined}>
          <View style={styles.head}>
            <Text style={styles.title}>Notification preferences</Text>
            <Pressable onPress={onClose} hitSlop={10} accessibilityRole="button" accessibilityLabel="Close">
              <Ionicons name="close" size={24} color={COLORS.textDim} />
            </Pressable>
          </View>

          {CATEGORY_ORDER.map((c, i) => {
            const meta = CATEGORY_META[c];
            return (
              <View key={c} style={[styles.row, i === CATEGORY_ORDER.length - 1 && { borderBottomWidth: 0 }]}>
                <View style={[styles.icon, { backgroundColor: meta.bg }]}>
                  <Ionicons name={meta.icon} size={18} color={meta.color} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.label}>{meta.label}</Text>
                  <Text style={styles.desc}>{meta.description}</Text>
                </View>
                <Switch
                  value={prefs[c]}
                  onValueChange={(v) => onChange(c, v)}
                  trackColor={{ false: COLORS.border, true: COLORS.primary }}
                  thumbColor={COLORS.white}
                  accessibilityLabel={meta.label}
                />
              </View>
            );
          })}

          <Text style={styles.note}>
            Choose which updates you want to receive.
          </Text>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const useStyles = themed((COLORS) => StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: "rgba(10,30,60,0.45)", justifyContent: "flex-end" },
  sheet: {
    backgroundColor: COLORS.bg,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    padding: 18,
    paddingBottom: 28,
  },
  head: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 6 },
  title: { color: COLORS.text, fontSize: 19, fontWeight: "800" },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: COLORS.border,
  },
  icon: { width: 38, height: 38, borderRadius: 19, alignItems: "center", justifyContent: "center" },
  label: { color: COLORS.text, fontSize: 14.5, fontWeight: "800" },
  desc: { color: COLORS.textDim, fontSize: 12.5, marginTop: 1, lineHeight: 17 },
  note: { color: COLORS.textFaint, fontSize: 12, lineHeight: 17, marginTop: 14 },
}));
