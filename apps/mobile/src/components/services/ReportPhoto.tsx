import { useEffect, useState } from "react";
import { Image, Platform, StyleSheet, View } from "react-native";
import { themed } from "../../constants/theme";
import { getPhoto } from "../../services/myReports";

/** A picture that only the signed-in customer may open. */
export default function ReportPhoto({ reportId, photoId, label }: { reportId: string; photoId: string; label: string }) {
  const styles = useStyles();
  const [source, setSource] = useState<{ uri: string; headers?: Record<string, string> } | null>(null);

  useEffect(() => {
    let active = true;
    let made: string | null = null;
    getPhoto(reportId, photoId)
      .then((next) => {
        if (Platform.OS === "web") made = next.uri;
        if (active) setSource(next);
        else if (made) URL.revokeObjectURL(made);
      })
      .catch(() => undefined); // the grey box stays when there is no network
    return () => {
      active = false;
      if (made) URL.revokeObjectURL(made);
    };
  }, [reportId, photoId]);

  return <View style={styles.box}>{source ? <Image source={source} style={styles.image} accessibilityLabel={label} /> : null}</View>;
}

const useStyles = themed((COLORS) => StyleSheet.create({
  box: { width: 104, height: 84, borderRadius: 12, overflow: "hidden", backgroundColor: COLORS.infoBg },
  image: { width: "100%", height: "100%" },
}));
