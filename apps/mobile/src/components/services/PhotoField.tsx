import * as ImagePicker from "expo-image-picker";
import { useState } from "react";
import { PickedFile } from "../../types/services.types";
import ChoiceModal from "./ChoiceModal";
import UploadBox from "./UploadBox";

interface Props {
  label: string;
  addLabel: string;
  hint: string;
  /** Used when the phone does not give the photo a name. */
  fallbackName: string;
  photo: PickedFile | null;
  onChange: (photo: PickedFile | null) => void;
  error?: string;
}

/** One photo, from the camera or the gallery. */
export default function PhotoField({ label, addLabel, hint, fallbackName, photo, onChange, error }: Props) {
  const [open, setOpen] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  const accept = (result: ImagePicker.ImagePickerResult) => {
    const asset = result.canceled ? undefined : result.assets[0];
    if (!asset) return;
    onChange({
      uri: asset.uri,
      name: asset.fileName ?? fallbackName,
      size: asset.fileSize ?? undefined,
      mimeType: asset.mimeType ?? "image/jpeg",
    });
  };

  const takePhoto = async () => {
    setProblem(null);
    try {
      const permission = await ImagePicker.requestCameraPermissionsAsync();
      if (!permission.granted) {
        setProblem("Camera permission is needed to take a photo. You can choose one from your gallery instead.");
        return;
      }
      accept(await ImagePicker.launchCameraAsync({ mediaTypes: ["images"], quality: 0.6 }));
    } catch {
      setProblem("The camera is not available on this device. Choose a photo from your gallery instead.");
    }
  };

  const chooseFromGallery = async () => {
    setProblem(null);
    try {
      accept(await ImagePicker.launchImageLibraryAsync({ mediaTypes: ["images"], quality: 0.6 }));
    } catch {
      setProblem("The photo could not be loaded. Try again.");
    }
  };

  return (
    <>
      <UploadBox
        label={label}
        addLabel={addLabel}
        hint={hint}
        files={photo ? [photo] : []}
        maxFiles={1}
        error={problem ?? error}
        onAdd={() => setOpen(true)}
        onRemove={() => onChange(null)}
      />
      <ChoiceModal
        visible={open}
        title="Add a photo"
        onClose={() => setOpen(false)}
        choices={[
          { label: "Take a photo", icon: "camera-outline", onPress: takePhoto },
          { label: "Choose from gallery", icon: "images-outline", onPress: chooseFromGallery },
        ]}
      />
    </>
  );
}
