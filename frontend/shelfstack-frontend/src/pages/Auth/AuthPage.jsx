import React from "react";
import { useNavigate, useLocation } from "react-router";
import {
  Alert,
  Avatar,
  Button,
  IconButton,
  InputAdornment,
  TextField,
} from "@mui/material";
import {
  ArrowBack,
  CheckCircle,
  CloudUpload,
  Delete,
  Email,
  Lock,
  MenuBook,
  Person,
  Phone,
  Visibility,
  VisibilityOff,
} from "@mui/icons-material";
import ColorModeToggle from "../../ColorModeToggle";
import { readProfileImage } from "../../utils/profileImage";
import {
  DEMO_MODE,
  apiRequest,
  getApiErrorMessage,
  isAdminUser,
  saveSession,
} from "../../api/client";

/* ---------- design tokens ---------- */
const GREEN = "#356348";
const COPPER = "#b76c3e";

const fieldSx = {
  "& .MuiOutlinedInput-root": {
    borderRadius: "12px",
    backgroundColor: "background.paper",
    transition: "background-color .2s",
    "&:hover": { backgroundColor: "action.hover" },
    "&.Mui-focused": { backgroundColor: "background.paper" },
    "&.Mui-focused fieldset": { borderColor: GREEN },
    mb: 2,
  },
  "& label.Mui-focused": { color: "primary.main" },
};

/* Book spines for the shelf illustration */
const BOOKS = [
  { h: 92, w: 22, c: "#2f5d46" },
  { h: 116, w: 26, c: "#b76c3e" },
  { h: 84, w: 20, c: "#e3d5b8" },
  { h: 108, w: 24, c: "#1f3f30" },
  { h: 100, w: 28, c: "#c9a45c", pull: true },
  { h: 124, w: 22, c: "#6d3f2a" },
  { h: 88, w: 24, c: "#3f7a5a" },
  { h: 112, w: 20, c: "#d98e5b" },
  { h: 96, w: 26, c: "#274c3a" },
  { h: 120, w: 22, c: "#e3d5b8" },
  { h: 90, w: 24, c: "#8a4f33" },
];

const BENEFITS = [
  "Explore the catalog",
  "Save your favorites",
  "Track your loans",
  "Find your next read",
];

const styles = `
@import url('https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,600;9..144,700&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap');

.ss-auth { font-family: 'Plus Jakarta Sans', system-ui, sans-serif; }
.ss-serif { font-family: 'Fraunces', Georgia, serif; }
.ss-noscroll { scrollbar-width: none; }
.ss-noscroll::-webkit-scrollbar { display: none; }

.ss-book { transform-origin: bottom center; transition: transform .35s cubic-bezier(.2,.8,.2,1); }
.ss-book:hover { transform: translateY(-10px) rotate(-1.5deg); }

@keyframes ss-pull {
  0%, 55%, 100% { transform: translateY(0) rotate(0); }
  68%, 86%      { transform: translateY(-26px) rotate(3deg); }
}
.ss-pull { animation: ss-pull 7s ease-in-out infinite; }

@keyframes ss-glow {
  0%, 100% { opacity: .55; transform: scale(1); }
  50%      { opacity: .85; transform: scale(1.08); }
}
.ss-glow { animation: ss-glow 9s ease-in-out infinite; }

@media (prefers-reduced-motion: reduce) {
  .ss-pull, .ss-glow { animation: none; }
  .ss-book { transition: none; }
}
`;

const AuthPage = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const registering = location.pathname === "/register";
  const fileInputRef = React.useRef(null);
  const [form, setForm] = React.useState({
    fullName: "",
    email: "",
    phone: "",
    password: "",
    confirmPassword: "",
    profileImage: "",
  });
  const [error, setError] = React.useState("");
  const [submitting, setSubmitting] = React.useState(false);
  const [readingImage, setReadingImage] = React.useState(false);
  const [showPassword, setShowPassword] = React.useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = React.useState(false);

  const updateForm = (field) => (event) => {
    setForm((current) => ({ ...current, [field]: event.target.value }));
    setError("");
  };

  const handleImageChange = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    setError("");
    setReadingImage(true);
    try {
      const profileImage = await readProfileImage(file);
      setForm((current) => ({ ...current, profileImage }));
    } catch (imageError) {
      setError(imageError.message);
    } finally {
      setReadingImage(false);
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");

    if (registering && !form.fullName.trim()) {
      setError("Please enter your full name.");
      return;
    }
    if (registering && form.password !== form.confirmPassword) {
      setError("Your passwords do not match.");
      return;
    }
    if (readingImage) {
      setError("Please wait for the profile image to finish uploading.");
      return;
    }

    setSubmitting(true);
    try {
      const email = form.email.trim().toLowerCase();
      const authResponse = await apiRequest(
        registering ? "/auth/signup" : "/auth/login",
        {
          method: "POST",
          body: registering
            ? {
                email,
                password: form.password,
                fullName: form.fullName.trim(),
                phone: form.phone.trim(),
                profileImage: form.profileImage || null,
              }
            : { email, password: form.password },
        },
      );
      const user = saveSession(authResponse);
      const isAdmin = isAdminUser(user);
      const returnPath = location.state?.from?.pathname;
      navigate(isAdmin ? "/admin/dashboard" : returnPath || "/dashboard", {
        replace: true,
      });
    } catch (requestError) {
      setError(
        getApiErrorMessage(
          requestError,
          registering ? "Unable to create your account." : "Unable to sign in.",
        ),
      );
    } finally {
      setSubmitting(false);
    }
  };

  const eyeButton = (visible, toggle, label) => (
    <InputAdornment position="end">
      <IconButton aria-label={label} onClick={toggle} edge="end" size="small">
        {visible ? (
          <VisibilityOff fontSize="small" />
        ) : (
          <Visibility fontSize="small" />
        )}
      </IconButton>
    </InputAdornment>
  );

  const startIcon = (icon) => ({
    startAdornment: <InputAdornment position="start">{icon}</InputAdornment>,
  });

  const passwordMismatch =
    registering &&
    Boolean(form.confirmPassword) &&
    form.confirmPassword !== form.password;

  return (
    <main className="ss-auth relative flex h-[100dvh] items-center justify-center overflow-hidden bg-[#e9efe9] p-3 sm:p-6">
      <style>{styles}</style>

      {/* soft page backdrop */}
      <div className="ss-glow pointer-events-none absolute -left-32 top-0 h-96 w-96 rounded-full bg-[#356348]/20 blur-3xl" />
      <div
        className="ss-glow pointer-events-none absolute -bottom-32 right-0 h-96 w-96 rounded-full bg-[#b76c3e]/20 blur-3xl"
        style={{ animationDelay: "-4s" }}
      />

      <div className="relative grid h-full max-h-[700px] w-full max-w-5xl grid-cols-1 overflow-hidden rounded-3xl bg-white shadow-[0_30px_80px_-20px_rgba(20,50,35,.45)] ring-1 ring-black/5 lg:grid-cols-[0.95fr_1.05fr]">
        {/* ---------- brand panel ---------- */}
        <aside className="relative hidden min-h-0 flex-col justify-between overflow-hidden bg-[#10261c] p-9 text-white lg:flex xl:p-11">
          <div
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                "radial-gradient(120% 80% at 0% 0%, #25503b 0%, transparent 60%), radial-gradient(90% 70% at 100% 100%, rgba(183,108,62,.35) 0%, transparent 60%)",
            }}
          />

          <div className="relative">
            <button
              type="button"
              onClick={() => navigate("/")}
              className="flex items-center gap-3 text-lg font-extrabold tracking-tight"
            >
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/10 ring-1 ring-white/20">
                <MenuBook fontSize="small" />
              </span>
              ShelfStack
            </button>

            <h1 className="ss-serif mt-8 text-4xl font-bold leading-[1.1] xl:text-5xl [@media(max-height:640px)]:mt-5 [@media(max-height:640px)]:text-3xl">
              {registering
                ? "Every reader starts with a first page."
                : "Your library is right where you left it."}
            </h1>
            <p className="mt-4 max-w-sm text-sm leading-6 text-emerald-50/80 [@media(max-height:620px)]:hidden">
              {registering
                ? "Create an account to browse the catalog, borrow books, and keep your favorites in one place."
                : "Sign in to browse the catalog, check your loans, and pick up your favorite reads."}
            </p>

            <ul className="mt-6 grid max-w-sm grid-cols-2 gap-x-4 gap-y-2.5 text-sm text-emerald-50/90 [@media(max-height:680px)]:hidden">
              {BENEFITS.map((benefit) => (
                <li key={benefit} className="flex items-center gap-2">
                  <CheckCircle sx={{ fontSize: 16, color: "#e0b27a" }} />
                  {benefit}
                </li>
              ))}
            </ul>
          </div>

          {/* bookshelf: the one memorable element */}
          <div
            className="relative [@media(max-height:560px)]:hidden"
            aria-hidden="true"
          >
            <div className="flex items-end gap-[5px] px-1">
              {BOOKS.map((book, i) => (
                <div
                  key={i}
                  className={`ss-book relative rounded-t-[3px] shadow-lg ${
                    book.pull ? "ss-pull" : ""
                  }`}
                  style={{
                    height: book.h * 0.85,
                    width: book.w,
                    background: book.c,
                  }}
                >
                  <span className="absolute inset-x-0 top-2 h-[3px] bg-black/20" />
                  <span className="absolute inset-x-0 top-4 h-px bg-white/30" />
                  <span className="absolute inset-x-0 bottom-3 h-[3px] bg-black/20" />
                </div>
              ))}
            </div>
            <div className="h-3 rounded-sm bg-gradient-to-b from-[#8a5a3a] to-[#5c3a24] shadow-[0_8px_16px_rgba(0,0,0,.4)]" />
          </div>
        </aside>

        {/* ---------- form panel ---------- */}
        <section className="ss-noscroll flex min-h-0 flex-col overflow-y-auto px-5 py-4 sm:px-9 sm:py-6 lg:px-10">
          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={() => navigate("/")}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-gray-500 transition hover:text-[#356348]"
            >
              <ArrowBack fontSize="small" />
              Home
            </button>
            <div className="flex items-center gap-3">
              <span className="flex items-center gap-1.5 text-sm font-extrabold text-[#356348] lg:hidden">
                <MenuBook fontSize="small" />
                ShelfStack
              </span>
              <ColorModeToggle />
            </div>
          </div>

          <div className="my-auto w-full py-3">
            <div className="mb-4">
              <h2 className="ss-serif text-2xl font-bold tracking-tight text-gray-900 sm:text-3xl">
                {registering ? "Create your account" : "Welcome back"}
              </h2>
              <p className="mt-1 text-sm text-gray-500 [@media(max-height:760px)]:hidden">
                {registering
                  ? "Set up your reader profile and start exploring."
                  : "Sign in to continue to your personal library."}
              </p>
            </div>

            {/* sliding tabs */}
            <div className="relative mb-4 grid grid-cols-2 rounded-xl bg-[#edf2ee] p-1">
              <span
                className={`absolute inset-y-1 left-1 w-[calc(50%-4px)] rounded-lg bg-white shadow transition-transform duration-300 ${
                  registering ? "translate-x-full" : "translate-x-0"
                }`}
              />
              {[
                { label: "Sign in", path: "/login", active: !registering },
                {
                  label: "Create account",
                  path: "/register",
                  active: registering,
                },
              ].map((tab) => (
                <button
                  key={tab.path}
                  type="button"
                  onClick={() => navigate(tab.path)}
                  className={`relative z-10 rounded-lg py-2 text-sm font-bold transition-colors ${
                    tab.active
                      ? "text-[#356348]"
                      : "text-gray-500 hover:text-gray-800"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {DEMO_MODE && !registering && (
              <Alert
                severity="info"
                sx={{ mb: 1.5, py: 0, borderRadius: 2, fontSize: 13 }}
              >
                Demo sign-in: <strong>admin@gmail.com</strong> or{" "}
                <strong>user1@gmail.com</strong>, password{" "}
                <strong>123123</strong>. Users 2–5 use the same password.
              </Alert>
            )}

            {error && (
              <Alert
                severity="error"
                sx={{ mb: 1.5, py: 0, borderRadius: 2, fontSize: 13 }}
              >
                {error}
              </Alert>
            )}

            <form onSubmit={handleSubmit} className="space-y-3">
              {registering && (
                <>
                  <div className="flex items-center gap-3 rounded-xl border border-dashed border-[#356348]/30 bg-[#356348]/5 p-2.5">
                    <Avatar
                      src={form.profileImage || undefined}
                      alt={
                        form.fullName
                          ? `${form.fullName} profile`
                          : "Profile preview"
                      }
                      sx={{
                        width: 48,
                        height: 48,
                        bgcolor: GREEN,
                        fontSize: 20,
                      }}
                    >
                      {!form.profileImage &&
                        (form.fullName.trim().charAt(0).toUpperCase() || (
                          <Person />
                        ))}
                    </Avatar>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-bold leading-tight text-gray-900">
                        Profile picture
                      </p>
                      <p className="truncate text-xs text-gray-500">
                        Optional. PNG or JPEG, up to 2 MB.
                      </p>
                    </div>
                    <Button
                      type="button"
                      variant="outlined"
                      size="small"
                      startIcon={<CloudUpload />}
                      onClick={() => fileInputRef.current?.click()}
                      disabled={readingImage}
                      sx={{
                        borderRadius: 2,
                        textTransform: "none",
                        color: GREEN,
                        borderColor: GREEN,
                        whiteSpace: "nowrap",
                      }}
                    >
                      {readingImage ? "Reading..." : "Upload"}
                    </Button>
                    {form.profileImage && (
                      <IconButton
                        size="small"
                        aria-label="Remove profile picture"
                        onClick={() =>
                          setForm((current) => ({
                            ...current,
                            profileImage: "",
                          }))
                        }
                      >
                        <Delete fontSize="small" />
                      </IconButton>
                    )}
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/png,image/jpeg"
                      onChange={handleImageChange}
                      className="sr-only"
                      aria-label="Upload a profile picture"
                    />
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <TextField
                      label="Full name"
                      size="small"
                      autoComplete="name"
                      value={form.fullName}
                      onChange={updateForm("fullName")}
                      required
                      fullWidth
                      sx={fieldSx}
                      InputProps={startIcon(
                        <Person fontSize="small" color="action" />,
                      )}
                    />
                    <TextField
                      label="Phone (optional)"
                      size="small"
                      type="tel"
                      autoComplete="tel"
                      value={form.phone}
                      onChange={updateForm("phone")}
                      fullWidth
                      sx={fieldSx}
                      InputProps={startIcon(
                        <Phone fontSize="small" color="action" />,
                      )}
                    />
                  </div>
                </>
              )}

              <TextField
                label="Email address"
                size="small"
                type="email"
                autoComplete="email"
                value={form.email}
                onChange={updateForm("email")}
                required
                fullWidth
                sx={fieldSx}
                InputProps={startIcon(
                  <Email fontSize="small" color="action" />,
                )}
              />

              <div className={registering ? "grid gap-3 sm:grid-cols-2" : ""}>
                <TextField
                  label="Password"
                  size="small"
                  type={showPassword ? "text" : "password"}
                  autoComplete={
                    registering ? "new-password" : "current-password"
                  }
                  value={form.password}
                  onChange={updateForm("password")}
                  required
                  fullWidth
                  sx={fieldSx}
                  InputProps={{
                    ...startIcon(<Lock fontSize="small" color="action" />),
                    endAdornment: eyeButton(
                      showPassword,
                      () => setShowPassword((v) => !v),
                      showPassword ? "Hide password" : "Show password",
                    ),
                  }}
                />
                {registering && (
                  <TextField
                    label="Confirm password"
                    size="small"
                    type={showConfirmPassword ? "text" : "password"}
                    autoComplete="new-password"
                    value={form.confirmPassword}
                    onChange={updateForm("confirmPassword")}
                    required
                    fullWidth
                    error={passwordMismatch}
                    sx={fieldSx}
                    InputProps={{
                      ...startIcon(<Lock fontSize="small" color="action" />),
                      endAdornment: eyeButton(
                        showConfirmPassword,
                        () => setShowConfirmPassword((v) => !v),
                        showConfirmPassword
                          ? "Hide confirmation password"
                          : "Show confirmation password",
                      ),
                    }}
                  />
                )}
              </div>

              <Button
                type="submit"
                variant="contained"
                fullWidth
                disabled={submitting || readingImage}
                sx={{
                  mt: 0.5,
                  py: 1.2,
                  borderRadius: 3,
                  textTransform: "none",
                  fontSize: "0.95rem",
                  fontWeight: 800,
                  background: `linear-gradient(135deg, ${GREEN} 0%, ${COPPER} 100%)`,
                  boxShadow: "0 8px 18px rgba(53,99,72,.25)",
                  "&:hover": {
                    background:
                      "linear-gradient(135deg, #234631 0%, #874a2b 100%)",
                  },
                }}
              >
                {submitting
                  ? "Please wait..."
                  : registering
                    ? "Create my account"
                    : "Sign in to ShelfStack"}
              </Button>
            </form>

            <p className="mt-4 text-center text-sm text-gray-500">
              {registering ? "Already have an account?" : "New to ShelfStack?"}{" "}
              <button
                type="button"
                onClick={() => navigate(registering ? "/login" : "/register")}
                className="font-bold text-[#356348] hover:text-[#b76c3e]"
              >
                {registering ? "Sign in" : "Create an account"}
              </button>
            </p>
          </div>
        </section>
      </div>
    </main>
  );
};

export default AuthPage;
