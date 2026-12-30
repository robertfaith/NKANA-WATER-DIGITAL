import { Ionicons } from "@expo/vector-icons";
import { StatusBar } from "expo-status-bar";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { themed, useColors } from "../../constants/theme";

interface Props {
  fullName: string;
  hasNotifications?: boolean;
  onMenuPress?: () => void;
  onBellPress?: () => void;
}

export default function DashboardHeader({
  fullName,
  hasNotifications = false,
  onMenuPress,
  onBellPress,
}: Props) {
  const styles = useStyles();
  const COLORS = useColors();
  const insets = useSafeAreaInsets();
  const initial = fullName.trim().charAt(0).toUpperCase() || "?";

  return (
    <View style={[styles.wrap, { paddingTop: insets.top + 12 }]}>
      <StatusBar style="light" />
      <View style={styles.topRow}>
        <TouchableOpacity onPress={onMenuPress} hitSlop={10}>
          <Ionicons name="menu" size={28} color={COLORS.white} />
        </TouchableOpacity>

        <View style={styles.right}>
          <TouchableOpacity onPress={onBellPress} hitSlop={10}>
            <Ionicons name="notifications-outline" size={26} color={COLORS.white} />
            {hasNotifications && <View style={styles.dot} />}
          </TouchableOpacity>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{initial}</Text>
          </View>
        </View>
      </View>

      <Text style={styles.hello}>Hello, {fullName} 👋</Text>
      <Text style={styles.sub}>Welcome to Nkana Water Digital</Text>
    </View>
  );
}

const useStyles = themed((COLORS) => StyleSheet.create({
  wrap: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 20,
    paddingBottom: 68, // space for the balance card that overlaps
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
  },
  topRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  right: { flexDirection: "row", alignItems: "center", gap: 16 },
  dot: {
    position: "absolute",
    top: -1,
    right: -1,
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: "#FF4D4F",
    borderWidth: 1.5,
    borderColor: COLORS.primary,
  },
  avatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "#F4B740",
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: { fontWeight: "800", color: "#0A3D91", fontSize: 16 },
  hello: { color: COLORS.white, fontSize: 22, fontWeight: "800", marginTop: 20 },
  sub: { color: "#D6E6FF", fontSize: 14, marginTop: 2 },
}));
