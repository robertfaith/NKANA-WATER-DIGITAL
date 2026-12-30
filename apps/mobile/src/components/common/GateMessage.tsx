import { ReactNode } from "react";
import { StyleSheet, Text, View } from "react-native";
import { themed } from "../../constants/theme";

export default function GateMessage({
  title,
  message,
  children,
}: {
  title: string;
  message: string;
  children?: ReactNode;
}) {
  const styles = useStyles();
  return (
    <View style={styles.wrap}>
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.text}>{message}</Text>
      <View style={styles.actions}>{children}</View>
    </View>
  );
}

const useStyles = themed((COLORS) => StyleSheet.create({
  wrap: { flex: 1, backgroundColor: COLORS.bg, alignItems: "center", justifyContent: "center", padding: 28, gap: 12 },
  title: { color: COLORS.text, fontSize: 20, fontWeight: "800", textAlign: "center" },
  text: { color: COLORS.textDim, fontSize: 15, lineHeight: 21, textAlign: "center" },
  actions: { alignSelf: "stretch", gap: 10, marginTop: 8 },
}));
