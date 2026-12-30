import * as DocumentPicker from "expo-document-picker";
import * as ImagePicker from "expo-image-picker";
import { useState } from "react";
import { PickedFile } from "../../types/services.types";
import ChoiceModal from "../services/ChoiceModal";
import UploadBox from "../services/UploadBox";

const MAX_BYTES = 8 * 1024 * 1024;
export const MAX_DOCUMENTS = 3;

interface Props {
  label: string;
  files: PickedFile[];
  onChange: (files: PickedFile[]) => void;
  error?: string;
}

/** Papers from the camera or as a file. Most people only have the paper itself. */
export default function DocumentsField({ label, files, onChange, error }: Props) {
  const [open, setOpen] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  const add = (file: PickedFile) => {
    if (file.size && file.size > MAX_BYTES) return setProblem("That file is too big. The limit is 8 MB.");
    onChange([...files, file]);
  };
  const addPhoto = (result: ImagePicker.ImagePickerResult) => {
    const photo = result.canceled ? undefined : result.assets[0];
    if (photo) add({ uri: photo.uri, name: photo.fileName ?? `Document ${files.length + 1}.jpg`, size: photo.fileSize ?? undefined, mimeType: photo.mimeType ?? "image/jpeg" });
  };
  const takePhoto = async () => {
    try {
      const permission = await ImagePicker.requestCameraPermissionsAsync();
      if (!permission.granted) return setProblem("Camera permission is needed to take a photo. You can choose a file instead.");
      addPhoto(await ImagePicker.launchCameraAsync({ mediaTypes: ["images"], quality: 0.6 }));
    } catch {
      setProblem("The camera is not available on this device. Choose a file instead.");
    }
  };
  const chooseFromGallery = async () => {
    try {
      addPhoto(await ImagePicker.launchImageLibraryAsync({ mediaTypes: ["images"], quality: 0.6 }));
    } catch {
      setProblem("The photo could not be loaded. Try again.");
    }
  };
  const chooseFile = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({ type: ["application/pdf", "image/jpeg", "image/png", "image/webp"], copyToCacheDirectory: true });
      const file = result.canceled ? undefined : result.assets[0];
      if (file) add({ uri: file.uri, name: file.name, size: file.size ?? undefined, mimeType: file.mimeType ?? undefined });
    } catch {
      setProblem("The document could not be added. Try again.");
    }
  };

  return (
    <>
      <UploadBox
        label={label}
        addLabel="Add a document"
        hint={`Photo or PDF, up to ${MAX_DOCUMENTS} files`}
        files={files}
        maxFiles={MAX_DOCUMENTS}
        error={problem ?? error}
        onAdd={() => {
          setProblem(null);
          setOpen(true);
        }}
        onRemove={(index) => onChange(files.filter((_, i) => i !== index))}
      />
      <ChoiceModal
        visible={open}
        title="Add a document"
        onClose={() => setOpen(false)}
        choices={[
          { label: "Take a photo of it", icon: "camera-outline", onPress: takePhoto },
          { label: "Choose from gallery", icon: "images-outline", onPress: chooseFromGallery },
          { label: "Choose a file or PDF", icon: "document-outline", onPress: chooseFile },
        ]}
      />
    </>
  );
}
