import { Ionicons } from "@expo/vector-icons";
import { StyleSheet, Text, View } from "react-native";
import { themed, useColors } from "../../constants/theme";
import { Announcement } from "../../types/dashboard.types";
import { formatDate } from "../../utils/formatDate";

export default function AnnouncementCard({ announcement }: { announcement: Announcement }) {
  const styles = useStyles();
  const COLORS = useColors();
  return (
    <View style={styles.card}>
      <Ionicons name="megaphone-outline" size={22} color={COLORS.warning} />
      <View style={styles.body}>
        <Text style={styles.title}>{announcement.title}</Text>
        <Text style={styles.text}>{announcement.body}</Text>
        <Text style={styles.date}>{formatDate(announcement.date)}</Text>
      </View>
    </View>
  );
}

const useStyles = themed((COLORS) => StyleSheet.create({
  card: {
    flexDirection: "row",
    gap: 12,
    backgroundColor: COLORS.warningBg,
    borderRadius: 16,
    padding: 16,
  },
  body: { flex: 1 },
  title: { color: COLORS.text, fontSize: 14.5, fontWeight: "800" },
  text: { color: COLORS.text, fontSize: 13.5, lineHeight: 19, marginTop: 4 },
  date: { color: COLORS.textDim, fontSize: 12, marginTop: 6 },
}));
