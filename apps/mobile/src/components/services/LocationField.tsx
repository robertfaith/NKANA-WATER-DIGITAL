import { Ionicons } from "@expo/vector-icons";
import { useCallback, useEffect, useRef, useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";
import { themed, useColors } from "../../constants/theme";
import { TARGET_ACCURACY_METRES } from "../../constants/reporting";
import { findLocation } from "../../services/location";
import { GpsFix } from "../../types/services.types";
import { formatAccuracy } from "../../utils/formatAccuracy";

interface Props {
  value: GpsFix | null;
  onChange: (fix: GpsFix | null) => void;
  error?: string;
}

/** Finds the exact GPS position by itself when the screen opens. The customer cannot type or change it. */
export default function LocationField({ value, onChange, error }: Props) {
  const styles = useStyles();
  const COLORS = useColors();
  const [finding, setFinding] = useState(true);
  const [progress, setProgress] = useState<number | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const search = useRef<AbortController | null>(null);

  const start = useCallback(() => {
    search.current?.abort();
    const controller = new AbortController();
    search.current = controller;

    findLocation(controller.signal, (fix) => {
      if (!controller.signal.aborted) setProgress(fix.accuracyMetres);
    })
      .then((fix) => {
        if (controller.signal.aborted) return;
        onChange(fix);
        setFinding(false);
      })
      .catch((e: unknown) => {
        if (controller.signal.aborted) return;
        setProblem(e instanceof Error ? e.message : "Your location could not be found. Try again.");
        setFinding(false);
      });
  }, [onChange]);

  useEffect(() => {
    start();
    return () => search.current?.abort();
  }, [start]);

  const retry = () => {
    onChange(null);
    setProblem(null);
    setProgress(null);
    setFinding(true);
    start();
  };

  const message = problem ?? error;
  const rough = value !== null && value.accuracyMetres > TARGET_ACCURACY_METRES;

  return (
    <View style={styles.wrap}>
      <Text style={styles.label}>Exact location (GPS)</Text>

      <View style={[styles.box, !!message && !value && styles.boxError]}>
        {finding ? (
          <ActivityIndicator color={COLORS.primaryInk} />
        ) : (
          <Ionicons
            name={value ? "location" : "location-outline"}
            size={24}
            color={value ? COLORS.greenInk : COLORS.danger}
          />
        )}

        <View style={styles.text}>
          {finding ? (
            <>
              <Text style={styles.title}>Finding your exact location…</Text>
              <Text style={styles.detail}>
                {progress === null ? "Stand next to the problem." : `${formatAccuracy(progress)} so far. Stay where you are.`}
              </Text>
            </>
          ) : value ? (
            <>
              <Text style={styles.title}>Location found</Text>
              <Text style={styles.detail}>
                {value.latitude.toFixed(6)}, {value.longitude.toFixed(6)}
              </Text>
              <Text style={styles.detail}>{formatAccuracy(value.accuracyMetres)}</Text>
            </>
          ) : (
            <Text style={styles.title}>Location not found</Text>
          )}
        </View>

        {!finding ? (
          <Pressable onPress={retry} hitSlop={8} accessibilityRole="button">
            <Text style={styles.retry}>{value ? "Update" : "Try again"}</Text>
          </Pressable>
        ) : null}
      </View>

      {rough ? (
        <Text style={styles.hint}>
          For a closer reading, stand in the open next to the problem and tap Update.
        </Text>
      ) : null}
      {message && !value ? <Text style={styles.error}>{message}</Text> : null}
    </View>
  );
}

const useStyles = themed((COLORS) => StyleSheet.create({
  wrap: { gap: 8 },
  label: { color: COLORS.text, fontSize: 13.5, fontWeight: "700" },
  box: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 14,
    padding: 14,
  },
  boxError: { borderColor: COLORS.danger },
  text: { flex: 1, gap: 2 },
  title: { color: COLORS.text, fontSize: 14.5, fontWeight: "700" },
  detail: { color: COLORS.textDim, fontSize: 12.5 },
  retry: { color: COLORS.primaryInk, fontSize: 14, fontWeight: "800" },
  hint: { color: COLORS.textDim, fontSize: 12.5 },
  error: { color: COLORS.danger, fontSize: 12.5, fontWeight: "600" },
}));
