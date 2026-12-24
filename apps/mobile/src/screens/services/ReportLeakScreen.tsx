import { useRouter } from "expo-router";
import * as ImagePicker from "expo-image-picker";
import { useState } from "react";
import AppButton from "../../components/common/AppButton";
import ChoiceModal from "../../components/services/ChoiceModal";
import FormField from "../../components/services/FormField";
import Notice from "../../components/services/Notice";
import SelectField from "../../components/services/SelectField";
import ServiceScreenLayout from "../../components/services/ServiceScreenLayout";
import SuccessView from "../../components/services/SuccessView";
import UploadBox from "../../components/services/UploadBox";
import { LEAK_TYPES } from "../../constants/serviceOptions";
import { useCustomerStore } from "../../services/customerStore";
import { submitLeakReport } from "../../services/simulatedApi";
import { PickedFile, SubmissionResult } from "../../types/services.types";
import { formatDateTime } from "../../utils/formatDateTime";
import { isValidPhone, normalizePhone } from "../../utils/validation";

type Errors = Partial<Record<"leakType" | "location" | "description" | "phone", string>>;

function toPickedFile(asset: ImagePicker.ImagePickerAsset): PickedFile {
  return {
    uri: asset.uri,
    name: asset.fileName ?? "leak-photo.jpg",
    size: asset.fileSize ?? undefined,
    mimeType: asset.mimeType ?? "image/jpeg",
  };
}

export default function ReportLeakScreen() {
  const router = useRouter();
  const { customer } = useCustomerStore();

  const [leakType, setLeakType] = useState("");
  const [location, setLocation] = useState("");
  const [description, setDescription] = useState("");
  const [phone, setPhone] = useState(customer.phone);
  const [photos, setPhotos] = useState<PickedFile[]>([]);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [sourceOpen, setSourceOpen] = useState(false);
  const [errors, setErrors] = useState<Errors>({});
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  const [result, setResult] = useState<SubmissionResult | null>(null);

  const clear = (key: keyof Errors) => setErrors((e) => ({ ...e, [key]: undefined }));

  const takePhoto = async () => {
    setPhotoError(null);
    try {
      const perm = await ImagePicker.requestCameraPermissionsAsync();
      if (!perm.granted) {
        setPhotoError("Camera permission is needed to take a photo. You can choose one from your gallery instead.");
        return;
      }
      const res = await ImagePicker.launchCameraAsync({ mediaTypes: ["images"], quality: 0.6 });
      if (!res.canceled && res.assets[0]) setPhotos([toPickedFile(res.assets[0])]);
    } catch {
      setPhotoError("The camera is not available on this device. Choose a photo from your gallery instead.");
    }
  };

  const chooseFromGallery = async () => {
    setPhotoError(null);
    try {
      const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ["images"], quality: 0.6 });
      if (!res.canceled && res.assets[0]) setPhotos([toPickedFile(res.assets[0])]);
    } catch {
      setPhotoError("The photo could not be loaded. Try again.");
    }
  };

  const validate = () => {
    const next: Errors = {};
    if (!leakType) next.leakType = "Choose the type of leak.";
    if (location.trim().length < 5) next.location = "Describe where the leak is (street, landmark or plot).";
    if (description.trim().length < 10) next.description = "Add a short description (at least 10 characters).";
    if (!isValidPhone(phone)) next.phone = "Enter a valid 9-digit mobile number.";
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const submit = async () => {
    setFailure(null);
    if (!validate()) return;
    setBusy(true);
    try {
      setResult(
        await submitLeakReport({
          leakType,
          location: location.trim(),
          description: description.trim(),
          contactNumber: normalizePhone(phone),
          photo: photos[0],
        }),
      );
    } catch (e) {
      setFailure(e instanceof Error ? e.message : "Your report could not be submitted. Try again.");
    } finally {
      setBusy(false);
    }
  };

  if (result) {
    return (
      <ServiceScreenLayout title="Report a Leak" subtitle="Report received" onBack={() => router.replace("/services")}>
        <SuccessView
          title="Leak report submitted"
          message="Thank you for reporting. In the live system, a technician would be assigned to check the leak."
          referenceLabel="REPORT REFERENCE"
          reference={result.reference}
          rows={[
            { label: "Leak type", value: leakType },
            { label: "Location", value: location.trim() },
            { label: "Photo attached", value: photos.length > 0 ? "Yes" : "No" },
            { label: "Submitted", value: formatDateTime(result.submittedAt) },
          ]}
          demoNote="Demonstration reference. This report was not sent to a real system."
          primaryLabel="Back to Services"
          onPrimary={() => router.replace("/services")}
        />
      </ServiceScreenLayout>
    );
  }

  return (
    <ServiceScreenLayout
      title="Report a Leak"
      subtitle="Help us find and fix leaks"
      busyMessage={busy ? "Submitting your report…" : null}
    >
      {failure ? <Notice tone="danger">{failure}</Notice> : null}

      <SelectField
        label="Leak type"
        value={leakType}
        options={LEAK_TYPES}
        placeholder="Select the type of leak"
        error={errors.leakType}
        onChange={(v) => {
          setLeakType(v);
          clear("leakType");
        }}
      />

      <FormField
        label="Location"
        value={location}
        onChangeText={(v) => {
          setLocation(v);
          clear("location");
        }}
        placeholder="Street, area or nearby landmark"
        maxLength={120}
        error={errors.location}
      />

      <FormField
        label="Description"
        value={description}
        onChangeText={(v) => {
          setDescription(v);
          clear("description");
        }}
        placeholder="How big is the leak? Is water flowing onto the road?"
        multiline
        maxLength={500}
        error={errors.description}
      />

      <FormField
        label="Contact number"
        prefix="+260"
        value={phone}
        onChangeText={(v) => {
          setPhone(v.replace(/[^0-9+ ]/g, ""));
          clear("phone");
        }}
        keyboardType="phone-pad"
        maxLength={13}
        error={errors.phone}
      />

      <UploadBox
        label="Photograph (optional)"
        addLabel="Add a photo of the leak"
        hint="Take a photo or choose one from your gallery"
        files={photos}
        maxFiles={1}
        error={photoError}
        onAdd={() => setSourceOpen(true)}
        onRemove={() => setPhotos([])}
      />

      <AppButton label="Submit report" onPress={submit} loading={busy} />

      <ChoiceModal
        visible={sourceOpen}
        title="Add a photo"
        onClose={() => setSourceOpen(false)}
        choices={[
          { label: "Take a photo", icon: "camera-outline", onPress: takePhoto },
          { label: "Choose from gallery", icon: "images-outline", onPress: chooseFromGallery },
        ]}
      />
    </ServiceScreenLayout>
  );
}
