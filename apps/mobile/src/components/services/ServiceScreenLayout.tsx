import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { ReactNode } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { themed, useColors } from "../../constants/theme";
import LoadingScreen from "../common/LoadingScreen";

interface Props {
  title: string;
  subtitle?: string;
  onBack?: () => void;
  /** When set, the animated loading overlay is shown with this message. */
  busyMessage?: string | null;
  children: ReactNode;
}

/** Header with a back button + scrolling, keyboard-aware body for every service screen. */
export default function ServiceScreenLayout({ title, subtitle, onBack, busyMessage, children }: Props) {
  const styles = useStyles();
  const COLORS = useColors();
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const goBack = () => {
    if (onBack) return onBack();
    if (router.canGoBack()) router.back();
    else router.replace("/services");
  };

  return (
    <View style={styles.root}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
        <View style={styles.shadow}>
          <StatusBar style="light" />
          <View style={[styles.header, { paddingTop: insets.top + 14 }]}>
            <View style={[styles.bubble, styles.bubbleBig]} />
            <View style={[styles.bubble, styles.bubbleSmall]} />
            <View style={styles.row}>
              <Pressable
                onPress={goBack}
                hitSlop={10}
                accessibilityRole="button"
                accessibilityLabel="Go back"
                style={({ pressed }) => [styles.back, pressed && { opacity: 0.7 }]}
              >
                <Ionicons name="chevron-back" size={24} color={COLORS.white} />
              </Pressable>
              <View style={styles.titleWrap}>
                <Text style={styles.title} numberOfLines={1}>
                  {title}
                </Text>
                {subtitle ? (
                  <Text style={styles.subtitle} numberOfLines={1}>
                    {subtitle}
                  </Text>
                ) : null}
              </View>
            </View>
          </View>
        </View>

        <ScrollView
          style={styles.flex}
          contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 32 }]}
          keyboardShouldPersistTaps="handled"
          automaticallyAdjustKeyboardInsets={Platform.OS === "ios"}
          showsVerticalScrollIndicator={false}
        >
          {children}
        </ScrollView>
      </KeyboardAvoidingView>

      {busyMessage ? <LoadingScreen overlay message={busyMessage} /> : null}
    </View>
  );
}

const useStyles = themed((COLORS) => StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.bg },
  flex: { flex: 1 },
  shadow: {
    backgroundColor: COLORS.primary,
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
    shadowColor: COLORS.shadow,
    shadowOpacity: 0.3,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 6 },
    elevation: 8,
    zIndex: 5,
  },
  header: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 16,
    paddingBottom: 20,
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
    overflow: "hidden",
  },
  bubble: { position: "absolute", borderRadius: 999, backgroundColor: "#FFFFFF" },
  bubbleBig: { width: 150, height: 150, top: -50, right: -30, opacity: 0.1 },
  bubbleSmall: { width: 50, height: 50, bottom: -14, right: 90, opacity: 0.08 },
  row: { flexDirection: "row", alignItems: "center", gap: 12 },
  back: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(255,255,255,0.18)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.35)",
    alignItems: "center",
    justifyContent: "center",
  },
  titleWrap: { flex: 1 },
  title: { color: COLORS.white, fontSize: 22, fontWeight: "800" },
  subtitle: { color: "#D6E6FF", fontSize: 13, marginTop: 2 },
  content: { padding: 16, gap: 16 },
}));
