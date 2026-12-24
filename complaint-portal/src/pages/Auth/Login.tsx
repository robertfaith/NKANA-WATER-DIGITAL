
import {
  useState,
  type FormEvent,
  type InputHTMLAttributes,
  type KeyboardEvent,
  type ReactNode,
} from "react";

import {
  IoEyeOutline,
  IoEyeOffOutline,
  IoLockClosedOutline,
  IoPersonOutline,
  IoShieldCheckmarkOutline,
  IoAlertCircleOutline,
  IoWaterOutline,
  IoArrowForwardOutline,
} from "react-icons/io5";

import Logo from "../../assets/NkanaLogo.png";

export type LoginCredentials = {
  staffId: string;
  password: string;
  rememberMe: boolean;
};

type LoginProps = {
  onSubmit?: (credentials: LoginCredentials) => Promise<void>;
  onForgotPassword?: () => void;
};

type FieldProps = InputHTMLAttributes<HTMLInputElement> & {
  id: string;
  label: string;
  icon: ReactNode;
  trailing?: ReactNode;
  hint?: string;
  error?: string;
};

function Field({
  id,
  label,
  icon,
  trailing,
  hint,
  error,
  ...inputProps
}: FieldProps) {
  return (
    <div className="space-y-2">
      <label
        htmlFor={id}
        className="block text-sm font-semibold text-[#263F51]"
      >
        {label}
      </label>

      <div
        className={`flex h-[54px] items-center gap-3 rounded-xl border bg-white px-4 transition-all duration-200
        ${
          error
            ? "border-red-400 ring-4 ring-red-100"
            : "border-[#D7E1E7] focus-within:border-[#159BB4] focus-within:ring-4 focus-within:ring-[#159BB4]/10"
        }`}
      >
        <span className="shrink-0 text-[#81919C]">
          {icon}
        </span>

        <input
          id={id}
          aria-invalid={Boolean(error)}
          aria-describedby={
            error ? `${id}-error` : hint ? `${id}-hint` : undefined
          }
          className="h-full w-full min-w-0 bg-transparent text-sm text-[#18384D] outline-none placeholder:text-[#A0ADB5]"
          {...inputProps}
        />

        {trailing}
      </div>

      {error && (
        <p
          id={`${id}-error`}
          className="flex items-center gap-1.5 text-xs text-red-600"
        >
          <IoAlertCircleOutline size={14} />
          {error}
        </p>
      )}

      {!error && hint && (
        <p id={`${id}-hint`} className="text-xs text-[#81919C]">
          {hint}
        </p>
      )}
    </div>
  );
}

function Login({ onSubmit, onForgotPassword }: LoginProps) {
  const [staffId, setStaffId] = useState("");
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(false);

  const [showPassword, setShowPassword] = useState(false);
  const [capsLock, setCapsLock] = useState(false);

  const [errors, setErrors] = useState<{
    staffId?: string;
    password?: string;
    general?: string;
  }>({});

  const [submitting, setSubmitting] = useState(false);

  const validateForm = () => {
    const newErrors: typeof errors = {};

    if (!staffId.trim()) {
      newErrors.staffId = "Please enter your Staff ID or username.";
    }

    if (!password) {
      newErrors.password = "Please enter your password.";
    }

    setErrors(newErrors);

    return Object.keys(newErrors).length === 0;
  };

  const handleLogin = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (submitting || !validateForm()) return;

    setSubmitting(true);
    setErrors({});

    try {
      if (!onSubmit) {
        setErrors({
          general: "Authentication has not been connected yet.",
        });
        return;
      }

      await onSubmit({
        staffId: staffId.trim(),
        password,
        rememberMe,
      });
    } catch (err) {
      setErrors({
        general:
          err instanceof Error && err.message
            ? err.message
            : "Unable to sign in. Please check your credentials and try again.",
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handlePasswordKey = (
    event: KeyboardEvent<HTMLInputElement>
  ) => {
    setCapsLock(event.getModifierState("CapsLock"));
  };

  return (
    <section className="relative flex min-h-screen min-w-0 flex-1 flex-col overflow-y-auto bg-white px-6 py-8 sm:px-12 lg:px-16">

      {/* Mobile branding */}
      <div className="mb-10 flex items-center gap-3 md:hidden">
        <img
          src={Logo}
          alt="Nkana Water logo"
          className="h-12 w-12 object-contain"
        />

        <div>
          <p className="text-sm font-extrabold tracking-wider text-[#082B46]">
            NKANA WATER
          </p>
          <p className="mt-0.5 text-[11px] tracking-widest text-[#087E9A]">
            DIGITAL SERVICES
          </p>
        </div>
      </div>

      {/* Main login content */}
      <div className="flex flex-1 items-center justify-center py-8">
        <div className="w-full max-w-[430px]">

          {/* Welcome icon */}
          <div className="mb-7 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#E9F7FA] text-[#087E9A]">
            <IoWaterOutline size={29} />
          </div>

          {/* Heading */}
          <div className="mb-9">
            <p className="mb-3 text-xs font-bold uppercase tracking-[0.18em] text-[#087E9A]">
              Employee Portal
            </p>

            <h1 className="text-3xl font-bold tracking-tight text-[#102F46] sm:text-[38px]">
              Welcome back
            </h1>

            <p className="mt-3 max-w-sm text-sm leading-6 text-[#6B7B86]">
              Sign in to manage customer complaints, monitor
              resolutions and access your department workspace.
            </p>
          </div>

          {/* Login form */}
          <form
            onSubmit={handleLogin}
            noValidate
            className="space-y-6"
          >

            <Field
              id="staffId"
              label="Staff Email"
              icon={<IoPersonOutline size={19} />}
              type="text"
              placeholder="Enter your staff email"
              value={staffId}
              onChange={(event) => {
                setStaffId(event.target.value);
                setErrors((previous) => ({
                  ...previous,
                  staffId: undefined,
                  general: undefined,
                }));
              }}
              autoComplete="username"
              autoCapitalize="none"
              spellCheck={false}
              disabled={submitting}
              error={errors.staffId}
            />

            <Field
              id="password"
              label="Password"
              icon={<IoLockClosedOutline size={19} />}
              type={showPassword ? "text" : "password"}
              placeholder="Enter your password"
              value={password}
              onChange={(event) => {
                setPassword(event.target.value);
                setErrors((previous) => ({
                  ...previous,
                  password: undefined,
                  general: undefined,
                }));
              }}
              onKeyUp={handlePasswordKey}
              onKeyDown={handlePasswordKey}
              onBlur={() => setCapsLock(false)}
              autoComplete="current-password"
              disabled={submitting}
              error={errors.password}
              hint={capsLock ? "Caps Lock is currently on." : undefined}
              trailing={
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={
                    showPassword ? "Hide password" : "Show password"
                  }
                  aria-pressed={showPassword}
                  className="rounded-lg p-1.5 text-[#81919C] transition hover:bg-[#F0F7F9] hover:text-[#087E9A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#159BB4]"
                >
                  {showPassword ? (
                    <IoEyeOffOutline size={19} />
                  ) : (
                    <IoEyeOutline size={19} />
                  )}
                </button>
              }
            />

            {/* Remember me / Forgot password */}
            <div className="flex flex-wrap items-center justify-between gap-3">

              <label className="flex cursor-pointer items-center gap-2 text-sm text-[#5F707C]">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(event) =>
                    setRememberMe(event.target.checked)
                  }
                  disabled={submitting}
                  className="h-4 w-4 rounded accent-[#087E9A]"
                />
                Remember me
              </label>

              <button
                type="button"
                onClick={onForgotPassword}
                disabled={!onForgotPassword || submitting}
                className="text-sm font-semibold text-[#087E9A] transition hover:text-[#066780] disabled:cursor-not-allowed disabled:opacity-50"
              >
                Forgot password?
              </button>
            </div>

            {/* General error */}
            {errors.general && (
              <div
                role="alert"
                aria-live="polite"
                className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
              >
                <IoAlertCircleOutline size={19} className="mt-0.5 shrink-0" />
                <span>{errors.general}</span>
              </div>
            )}

            {/* Sign in button */}
            <button
              type="submit"
              disabled={submitting}
              className="group flex h-[55px] w-full items-center justify-center gap-3 rounded-xl bg-[#087E9A] text-sm font-bold text-white shadow-lg shadow-[#087E9A]/15 transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#066780] hover:shadow-xl focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#159BB4]/25 active:translate-y-0 disabled:cursor-not-allowed disabled:opacity-70"
            >
              {submitting ? (
                <>
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
                  Signing in...
                </>
              ) : (
                <>
                  Sign In
                  <IoArrowForwardOutline
                    size={19}
                    className="transition-transform group-hover:translate-x-1"
                  />
                </>
              )}
            </button>
          </form>

          {/* Security message */}
          <div className="mt-9 flex items-center justify-center gap-2 text-xs text-[#81919C]">
            <IoShieldCheckmarkOutline size={17} />
            <span>Authorised employee access only</span>
          </div>

        </div>
      </div>

      {/* Footer */}
      <footer className="mt-6 text-center text-[11px] text-[#96A2AA]">
        © {new Date().getFullYear()} Nkana Water &amp; Sanitation Company.
        All rights reserved.
      </footer>
    </section>
  );
}

export default Login;
