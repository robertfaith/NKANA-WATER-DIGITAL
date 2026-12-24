import { useState } from "react";
import AppButton from "../../components/common/AppButton";
import FormField from "../../components/services/FormField";
import Notice from "../../components/services/Notice";
import OtpModal from "../../components/services/OtpModal";
import ServiceScreenLayout from "../../components/services/ServiceScreenLayout";
import { confirmPhoneChange, requestPhoneChangeOtp } from "../../services/simulatedApi";
import { customerStore, useCustomerStore } from "../../services/customerStore";
import { formatPhone, isValidEmail, isValidPhone, normalizePhone } from "../../utils/validation";

type Errors = Partial<Record<"phone" | "email" | "address", string>>;

export default function UpdateProfileScreen() {
  const { customer } = useCustomerStore();

  const [phone, setPhone] = useState(customer.phone);
  const [email, setEmail] = useState(customer.email);
  const [address, setAddress] = useState(customer.address);
  const [errors, setErrors] = useState<Errors>({});
  const [busy, setBusy] = useState(false);
  const [otpOpen, setOtpOpen] = useState(false);
  const [saved, setSaved] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);

  const phoneChanged = normalizePhone(phone) !== customer.phone;
  const dirty = phoneChanged || email.trim() !== customer.email || address.trim() !== customer.address;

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

  const commit = () => {
    customerStore.updateContact({
      phone: normalizePhone(phone),
      email: email.trim(),
      address: address.trim(),
    });
    setPhone(normalizePhone(phone));
    setSaved(true);
  };

  const save = async () => {
    setSaved(false);
    setFailure(null);
    if (!validate()) return;

    if (phoneChanged) {
      // Changing the registered mobile number needs verification (it is used to log in).
      try {
        setBusy(true);
        await requestPhoneChangeOtp(normalizePhone(phone));
        setOtpOpen(true);
      } catch {
        setFailure("We could not send a verification code. Try again.");
      } finally {
        setBusy(false);
      }
      return;
    }

    try {
      setBusy(true);
      await new Promise<void>((r) => setTimeout(r, 700)); // simulated save
      commit();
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
        phoneLabel={formatPhone(normalizePhone(phone))}
        onVerify={async (code) => {
          await confirmPhoneChange(code);
          setOtpOpen(false);
          commit();
        }}
        onCancel={() => setOtpOpen(false)}
      />
    </ServiceScreenLayout>
  );
}
