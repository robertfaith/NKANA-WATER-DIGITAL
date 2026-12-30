import {
  ActivityIndicator,
  StyleProp,
  StyleSheet,
  Text,
  TouchableOpacity,
  ViewStyle,
} from "react-native";
import { themed, useColors } from "../../constants/theme";

interface Props {
  label: string;
  onPress: () => void;
  variant?: "primary" | "success" | "outline";
  loading?: boolean;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
}

export default function AppButton({
  label,
  onPress,
  variant = "primary",
  loading = false,
  disabled = false,
  style,
}: Props) {
  const styles = useStyles();
  const COLORS = useColors();
  const outline = variant === "outline";
  const off = disabled || loading;
  return (
    <TouchableOpacity
      activeOpacity={0.85}
      onPress={onPress}
      disabled={off}
      style={[
        styles.base,
        variant === "primary" && styles.primary,
        variant === "success" && styles.success,
        outline && styles.outline,
        off && styles.disabled,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={outline ? COLORS.primaryInk : COLORS.white} />
      ) : (
        <Text style={[styles.text, outline && styles.outlineText]}>{label}</Text>
      )}
    </TouchableOpacity>
  );
}

const useStyles = themed((COLORS) => StyleSheet.create({
  base: {
    paddingVertical: 14,
    paddingHorizontal: 18,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  primary: { backgroundColor: COLORS.primary },
  success: { backgroundColor: COLORS.green },
  outline: { backgroundColor: "transparent", borderWidth: 1.5, borderColor: COLORS.primaryInk },
  disabled: { opacity: 0.5 },
  text: { color: COLORS.white, fontSize: 15.5, fontWeight: "700" },
  outlineText: { color: COLORS.primaryInk },
}));
