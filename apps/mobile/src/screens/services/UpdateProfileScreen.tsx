import { useState } from "react";
import AppButton from "../../components/common/AppButton";
import FormField from "../../components/services/FormField";
import Notice from "../../components/services/Notice";
import OtpModal from "../../components/services/OtpModal";
import OwnerOnly from "../../components/services/OwnerOnly";
import ServiceScreenLayout from "../../components/services/ServiceScreenLayout";
import { confirmPhoneChange, requestPhoneChangeOtp, updateContactDetails } from "../../services/customerApi";
import { customerStore, useCustomerStore } from "../../services/customerStore";
import { formatPhone, isValidEmail, isValidPhone, normalizePhone } from "../../utils/validation";

type Errors = Partial<Record<"phone" | "email" | "address", string>>;

function UpdateProfileForm() {
  const { customer } = useCustomerStore();

  const [phone, setPhone] = useState(customer.phone);
  const [email, setEmail] = useState(customer.email);
  const [address, setAddress] = useState(customer.address);
  const [errors, setErrors] = useState<Errors>({});
  const [busy, setBusy] = useState(false);
  const [otpOpen, setOtpOpen] = useState(false);
  const [saved, setSaved] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);

  const newPhone = normalizePhone(phone);
  const phoneChanged = newPhone !== customer.phone;
  const detailsChanged = email.trim() !== customer.email || address.trim() !== customer.address;
  const dirty = phoneChanged || detailsChanged;

  const touch = (key?: keyof Errors) => {
    setSaved(false);
    setFailure(null);
    if (key) setErrors((e) => ({ ...e, [key]: undefined }));
  };

  const validate = () => {
    const next: Errors = {};
    if (!isValidPhone(phone)) next.phone = "Enter a valid 9-digit mobile number.";
    if (email.trim() && !isValidEmail(email)) next.email = "Enter a valid email address.";
    if (address.trim().length < 5) next.address = "Enter your residential address.";
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const save = async () => {
    setSaved(false);
    setFailure(null);
    if (!validate()) return;

    try {
      setBusy(true);
      // Email and address are saved straight away.
      if (detailsChanged) {
        customerStore.applyProfile(await updateContactDetails({ email: email.trim(), address: address.trim() }));
      }
      // The phone number is also the sign-in number, so it needs a code sent to the NEW number.
      if (phoneChanged) {
        await requestPhoneChangeOtp(newPhone);
        setOtpOpen(true);
        return;
      }
      setSaved(true);
    } catch (e) {
      setFailure(e instanceof Error ? e.message : "Your changes could not be saved. Try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <ServiceScreenLayout title="Update Profile" subtitle="Keep your contact details current">
      {saved ? <Notice tone="success">Your profile has been updated.</Notice> : null}
      {failure ? <Notice tone="danger">{failure}</Notice> : null}

      <Notice tone="info">
        Verified account details cannot be changed in the app. To change the account holder, visit a Nkana Water office
        with your NRC and supporting documents.
      </Notice>

      <FormField label="Full name" value={customer.fullName} locked badge="Verified" />
      <FormField label="Account number" value={customer.accountNumber} locked badge="Verified" />
      <FormField label="Meter number" value={customer.meterNumber} locked badge="Verified" />

      <FormField
        label="Phone number"
        prefix="+260"
        value={phone}
        onChangeText={(v) => {
          setPhone(v.replace(/[^0-9+ ]/g, ""));
          touch("phone");
        }}
        keyboardType="phone-pad"
        maxLength={13}
        error={errors.phone}
        hint="Changing your phone number needs a verification code, because it is used to sign in."
      />

      <FormField
        label="Email address"
        value={email}
        onChangeText={(v) => {
          setEmail(v);
          touch("email");
        }}
        keyboardType="email-address"
        autoCapitalize="none"
        autoCorrect={false}
        placeholder="name@example.com"
        error={errors.email}
      />

      <FormField
        label="Residential address"
        value={address}
        onChangeText={(v) => {
          setAddress(v);
          touch("address");
        }}
        multiline
        placeholder="Plot number, street and area"
        maxLength={160}
        error={errors.address}
      />

      <AppButton label="Save changes" onPress={save} loading={busy} disabled={!dirty} />

      <OtpModal
        visible={otpOpen}
        phoneLabel={formatPhone(newPhone)}
        onVerify={async (code) => {
          customerStore.applyProfile(await confirmPhoneChange(newPhone, code));
          setOtpOpen(false);
          setSaved(true);
        }}
        onCancel={() => setOtpOpen(false)}
      />
    </ServiceScreenLayout>
  );
}

export default function UpdateProfileScreen() {
  return (
    <OwnerOnly title="Update Profile" action="change contact details">
      <UpdateProfileForm />
    </OwnerOnly>
  );
}
