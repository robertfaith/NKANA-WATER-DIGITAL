import { Ionicons } from "@expo/vector-icons";
import { StatusBar } from "expo-status-bar";
import { ReactNode } from "react";
import { StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { themed, useColors } from "../../constants/theme";

interface Props {
  title: string;
  subtitle?: string;
  /** Optional icon shown in a round badge beside the title */
  icon?: keyof typeof Ionicons.glyphMap;
  /** Optional element on the right (a button, a count, etc.) */
  right?: ReactNode;
}

export default function AppHeader({ title, subtitle, icon, right }: Props) {
  const styles = useStyles();
  const COLORS = useColors();
  const insets = useSafeAreaInsets();

  return (
    // outer view casts the shadow, inner view clips the decorations
    <View style={styles.shadow}>
      <StatusBar style="light" />
      <View style={[styles.wrap, { paddingTop: insets.top + 16 }]}>
        {/* soft water-drop circles in the background */}
        <View style={[styles.bubble, styles.bubbleBig]} />
        <View style={[styles.bubble, styles.bubbleMid]} />
        <View style={[styles.bubble, styles.bubbleSmall]} />

        <View style={styles.row}>
          {icon ? (
            <View style={styles.badge}>
              <Ionicons name={icon} size={24} color={COLORS.white} />
            </View>
          ) : null}

          <View style={styles.textWrap}>
            <Text style={styles.title} numberOfLines={1}>
              {title}
            </Text>
            {subtitle ? (
              <Text style={styles.subtitle} numberOfLines={1}>
                {subtitle}
              </Text>
            ) : null}
          </View>

          {right ? <View>{right}</View> : null}
        </View>
      </View>
    </View>
  );
}

const useStyles = themed((COLORS) => StyleSheet.create({
  shadow: {
    backgroundColor: COLORS.primary,
    borderBottomLeftRadius: 32,
    borderBottomRightRadius: 32,
    shadowColor: COLORS.shadow,
    shadowOpacity: 0.3,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
    elevation: 10,
  },
  wrap: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 20,
    paddingBottom: 24,
    borderBottomLeftRadius: 32,
    borderBottomRightRadius: 32,
    overflow: "hidden",
  },

  bubble: { position: "absolute", borderRadius: 999, backgroundColor: "#FFFFFF" },
  bubbleBig: { width: 170, height: 170, top: -60, right: -40, opacity: 0.1 },
  bubbleMid: { width: 90, height: 90, bottom: -30, right: 80, opacity: 0.08 },
  bubbleSmall: { width: 46, height: 46, top: 36, left: -14, opacity: 0.08 },

  row: { flexDirection: "row", alignItems: "center", gap: 14 },
  badge: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: "rgba(255,255,255,0.18)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.35)",
    alignItems: "center",
    justifyContent: "center",
  },
  textWrap: { flex: 1 },
  title: { color: COLORS.white, fontSize: 24, fontWeight: "800", letterSpacing: 0.2 },
  subtitle: { color: "#D6E6FF", fontSize: 13.5, marginTop: 3 },
}));