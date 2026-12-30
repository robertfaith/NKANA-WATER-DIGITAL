import { Ionicons } from "@expo/vector-icons";
import { Image, Pressable, StyleSheet, Text, View } from "react-native";
import { themed, useColors } from "../../constants/theme";
import { PickedFile } from "../../types/services.types";
import { formatFileSize } from "../../utils/validation";

interface Props {
  label: string;
  hint?: string;
  addLabel: string;
  files: PickedFile[];
  maxFiles: number;
  error?: string | null;
  onAdd: () => void;
  onRemove: (index: number) => void;
}

export default function UploadBox({ label, hint, addLabel, files, maxFiles, error, onAdd, onRemove }: Props) {
  const styles = useStyles();
  const COLORS = useColors();
  const canAdd = files.length < maxFiles;

  return (
    <View style={styles.wrap}>
      <Text style={styles.label}>{label}</Text>

      {files.map((f, i) => {
        const isImage = f.mimeType?.startsWith("image/") ?? /\.(png|jpe?g|webp|heic)$/i.test(f.name);
        return (
          <View key={`${f.uri}-${i}`} style={styles.file}>
            {isImage ? (
              <Image source={{ uri: f.uri }} style={styles.thumb} />
            ) : (
              <View style={[styles.thumb, styles.docThumb]}>
                <Ionicons name="document-text" size={22} color={COLORS.primaryInk} />
              </View>
            )}
            <View style={styles.fileText}>
              <Text style={styles.fileName} numberOfLines={1}>
                {f.name}
              </Text>
              {f.size ? <Text style={styles.fileSize}>{formatFileSize(f.size)}</Text> : null}
            </View>
            <Pressable onPress={() => onRemove(i)} hitSlop={10} accessibilityLabel={`Remove ${f.name}`}>
              <Ionicons name="close-circle" size={24} color={COLORS.textFaint} />
            </Pressable>
          </View>
        );
      })}

      {canAdd ? (
        <Pressable
          onPress={onAdd}
          accessibilityRole="button"
          style={({ pressed }) => [styles.add, !!error && styles.addError, pressed && { opacity: 0.8 }]}
        >
          <Ionicons name="cloud-upload-outline" size={26} color={COLORS.primaryInk} />
          <Text style={styles.addText}>{addLabel}</Text>
          {hint ? <Text style={styles.hint}>{hint}</Text> : null}
        </Pressable>
      ) : null}

      {error ? <Text style={styles.error}>{error}</Text> : null}
    </View>
  );
}

const useStyles = themed((COLORS) => StyleSheet.create({
  wrap: { gap: 8 },
  label: { color: COLORS.text, fontSize: 13.5, fontWeight: "700" },
  add: {
    borderWidth: 1.5,
    borderStyle: "dashed",
    borderColor: COLORS.primaryInk,
    backgroundColor: COLORS.infoBg,
    borderRadius: 16,
    paddingVertical: 18,
    alignItems: "center",
    gap: 4,
  },
  addError: { borderColor: COLORS.danger },
  addText: { color: COLORS.primaryInk, fontSize: 14.5, fontWeight: "800" },
  hint: { color: COLORS.textDim, fontSize: 12 },
  file: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: COLORS.card,
    borderRadius: 14,
    padding: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  thumb: { width: 48, height: 48, borderRadius: 10, backgroundColor: COLORS.infoBg },
  docThumb: { alignItems: "center", justifyContent: "center" },
  fileText: { flex: 1 },
  fileName: { color: COLORS.text, fontSize: 14, fontWeight: "700" },
  fileSize: { color: COLORS.textDim, fontSize: 12, marginTop: 2 },
  error: { color: COLORS.danger, fontSize: 12.5, fontWeight: "600" },
}));
