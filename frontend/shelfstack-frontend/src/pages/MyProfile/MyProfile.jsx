import React from "react";
import {
  Alert,
  Avatar,
  CircularProgress,
  Snackbar,
  TextField,
} from "@mui/material";
import {
  Badge,
  CheckCircle,
  CloudUpload,
  Delete,
  Edit,
  Email,
  Person,
  Phone,
  Save,
  VerifiedUser,
} from "@mui/icons-material";
import {
  apiRequest,
  getApiErrorMessage,
  readSessionUser,
  updateSessionUser,
} from "../../api/client";
import { readProfileImage } from "../../utils/profileImage";
import {
  PageShell,
  PaperSheet,
  SERIF,
  StatTile,
} from "../shared/LibraryLayout";

const toProfile = (user) => ({
  fullName: user?.fullName || "",
  email: user?.email || "",
  phone: user?.phone || "",
  profileImage: user?.profileImage || user?.profilePicture || "",
});

const profileFields = [
  { key: "fullName", label: "Full name", icon: <Person /> },
  { key: "email", label: "Email address", icon: <Email />, type: "email" },
  { key: "phone", label: "Phone number", icon: <Phone />, type: "tel" },
];

const MyProfile = () => {
  const fileInputRef = React.useRef(null);
  const [profile, setProfile] = React.useState(() =>
    toProfile(readSessionUser()),
  );
  const [draft, setDraft] = React.useState(() => toProfile(readSessionUser()));
  const [activePlanName, setActivePlanName] = React.useState("Loading...");
  const [loading, setLoading] = React.useState(true);
  const [editing, setEditing] = React.useState(false);
  const [saving, setSaving] = React.useState(false);
  const [readingImage, setReadingImage] = React.useState(false);
  const [error, setError] = React.useState("");
  const [notice, setNotice] = React.useState("");

  React.useEffect(() => {
    let active = true;

    const loadProfile = async () => {
      try {
        const user = await apiRequest("/api/users/profile");
        if (!user?.email || !user?.fullName) {
          throw new Error("The server returned invalid profile details.");
        }
        if (active) {
          const nextProfile = toProfile(user);
          setProfile(nextProfile);
          setDraft(nextProfile);
        }

        try {
          const subscription = await apiRequest(
            "/api/subscriptions/user/active",
          );
          if (active)
            setActivePlanName(subscription?.planName || "Active plan");
        } catch (subscriptionError) {
          const message = getApiErrorMessage(subscriptionError, "");
          if (/no active subscription found/i.test(message)) {
            if (active) setActivePlanName("No active plan");
          } else {
            throw subscriptionError;
          }
        }
      } catch (requestError) {
        if (active) {
          setError(
            getApiErrorMessage(requestError, "Could not load your profile."),
          );
          setActivePlanName("Unavailable");
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    loadProfile();
    return () => {
      active = false;
    };
  }, []);

  const completedFields = [
    profile.fullName,
    profile.email,
    profile.phone,
    profile.profileImage,
  ].filter((value) => Boolean(value?.trim?.() || value)).length;
  const completion = Math.round((completedFields / 4) * 100);

  const startEditing = () => {
    setDraft(profile);
    setError("");
    setEditing(true);
  };

  const cancelEditing = () => {
    setDraft(profile);
    setError("");
    setEditing(false);
  };

  const handleImageChange = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    setError("");
    setReadingImage(true);
    try {
      const profileImage = await readProfileImage(file);
      setDraft((current) => ({ ...current, profileImage }));
    } catch (imageError) {
      setError(imageError.message);
    } finally {
      setReadingImage(false);
    }
  };

  const saveProfile = async (event) => {
    event.preventDefault();
    setError("");
    if (!draft.fullName.trim()) {
      setError("Please enter your full name.");
      return;
    }

    setSaving(true);
    try {
      const updatedUser = await apiRequest("/api/users/profile", {
        method: "PUT",
        body: {
          fullName: draft.fullName.trim(),
          phone: draft.phone.trim() || null,
          profileImage: draft.profileImage || null,
        },
      });
      if (!updatedUser?.email || !updatedUser?.fullName) {
        throw new Error("The server returned invalid profile details.");
      }

      const updatedProfile = toProfile(updatedUser);
      setProfile(updatedProfile);
      setDraft(updatedProfile);
      updateSessionUser(updatedUser);
      setEditing(false);
      setNotice("Your profile has been updated.");
    } catch (requestError) {
      setError(
        getApiErrorMessage(requestError, "Could not save your profile."),
      );
    } finally {
      setSaving(false);
    }
  };

  const shownProfile = editing ? draft : profile;

  if (loading) {
    return (
      <PageShell>
        <div className="relative z-10 flex min-h-[60dvh] items-center justify-center">
          <div className="flex items-center gap-3 text-slate-200">
            <CircularProgress size={24} sx={{ color: "#a5b4fc" }} />
            <span>Loading your profile...</span>
          </div>
        </div>
      </PageShell>
    );
  }

  return (
    <PageShell image={shownProfile.profileImage || undefined}>
      {/* Hero */}
      <section className="relative z-10 mx-auto max-w-7xl px-4 pb-20 pt-10 sm:px-6 sm:pt-14 lg:px-8 lg:pb-24">
        <div className="flex flex-col items-center gap-8 text-white sm:flex-row sm:items-center">
          <div className="relative shrink-0">
            <div
              aria-hidden
              className="absolute inset-0 -m-3 rounded-full bg-gradient-to-br from-indigo-500/50 to-purple-500/50 blur-2xl"
            />
            <Avatar
              src={shownProfile.profileImage || undefined}
              alt={shownProfile.fullName || "Reader profile"}
              sx={{
                position: "relative",
                width: 136,
                height: 136,
                bgcolor: "#4f46e5",
                border: "4px solid rgba(255,255,255,.82)",
                boxShadow: "0 20px 45px rgba(15,23,42,.45)",
                fontSize: 52,
              }}
            >
              {shownProfile.fullName.charAt(0).toUpperCase() || (
                <Person sx={{ fontSize: 56 }} />
              )}
            </Avatar>

            {editing && (
              <div className="absolute -bottom-2 -right-2 flex gap-1.5">
                <button
                  type="button"
                  aria-label="Choose a new profile picture"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={readingImage || saving}
                  className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 text-white shadow-lg ring-2 ring-white/60 transition hover:-translate-y-0.5 disabled:opacity-60"
                >
                  {readingImage ? (
                    <CircularProgress size={19} color="inherit" />
                  ) : (
                    <CloudUpload fontSize="small" />
                  )}
                </button>
                {draft.profileImage && (
                  <button
                    type="button"
                    aria-label="Remove profile picture"
                    onClick={() =>
                      setDraft((current) => ({ ...current, profileImage: "" }))
                    }
                    disabled={saving}
                    className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-red-600 shadow-lg transition hover:-translate-y-0.5 hover:bg-red-50 disabled:opacity-60"
                  >
                    <Delete fontSize="small" />
                  </button>
                )}
              </div>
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

          <div className="min-w-0 flex-1 text-center sm:text-left">
            <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-1.5 text-xs font-bold uppercase tracking-wider text-indigo-100 ring-1 ring-white/20 backdrop-blur sm:text-sm sm:normal-case sm:tracking-normal">
              <Badge sx={{ fontSize: 18 }} />
              {activePlanName}
            </span>
            <h1
              style={SERIF}
              className="mt-4 truncate text-[clamp(2rem,5vw,3.5rem)] font-bold leading-[1.1] tracking-tight"
            >
              {shownProfile.fullName || "ShelfStack reader"}
            </h1>
            <p className="mt-2 truncate text-slate-300">{shownProfile.email}</p>
            {editing ? (
              <p className="mt-3 text-sm text-indigo-100">
                Choose a PNG or JPEG picture up to 2 MB.
              </p>
            ) : (
              <button
                type="button"
                onClick={startEditing}
                className="mt-6 inline-flex items-center gap-2 rounded-full bg-white px-6 py-3 font-bold text-indigo-700 shadow-xl shadow-indigo-950/40 transition hover:-translate-y-0.5 hover:bg-indigo-50"
              >
                <Edit fontSize="small" />
                Edit profile
              </button>
            )}
          </div>
        </div>
      </section>

      <PaperSheet>
        {error && (
          <Alert severity="error" sx={{ mb: 3, borderRadius: 3 }}>
            {error}
          </Alert>
        )}

        {/* Summary tiles */}
        <div className="mb-10 grid grid-cols-1 gap-4 md:grid-cols-3 lg:gap-6">
          <StatTile
            label="Membership"
            value={activePlanName}
            sub="Your current library plan"
            icon={<Badge />}
            tone="from-indigo-500 to-blue-500"
          />
          <StatTile
            label="Account"
            value="Reader"
            sub="Signed in to your library"
            icon={<VerifiedUser />}
            tone="from-emerald-600 to-amber-600"
          />
          <div className="group rounded-3xl bg-white p-4 shadow-sm ring-1 ring-slate-100 transition duration-300 hover:-translate-y-1 hover:shadow-xl sm:p-5">
            <div className="flex items-center gap-4">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-purple-500 to-fuchsia-500 text-white shadow-lg transition-transform duration-300 group-hover:-rotate-6 group-hover:scale-110">
                <CheckCircle />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold text-slate-500 sm:text-sm">
                  Profile complete
                </p>
                <p className="text-xl font-extrabold leading-tight text-slate-900 sm:text-2xl">
                  {completion}%
                </p>
              </div>
            </div>
            <div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-100">
              <div
                className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-purple-600 transition-all"
                style={{ width: `${completion}%` }}
              />
            </div>
            <p className="mt-2 text-xs text-slate-500">
              Add a phone number and picture to complete your profile.
            </p>
          </div>
        </div>

        {/* Personal information */}
        <section className="relative overflow-hidden rounded-3xl bg-white p-5 shadow-sm ring-1 ring-slate-100 sm:p-8">
          <div
            aria-hidden
            className="absolute -right-16 -top-16 h-44 w-44 rounded-full bg-gradient-to-br from-indigo-100 to-purple-100 blur-2xl"
          />
          <div className="relative mb-6 flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-sm font-bold uppercase tracking-widest text-indigo-600">
                Your details
              </p>
              <h2
                style={SERIF}
                className="mt-2 text-3xl font-bold text-slate-900"
              >
                Personal information
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Your email is read-only. Update your name, phone, or picture.
              </p>
            </div>
            {editing && (
              <span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-bold text-indigo-700 ring-1 ring-indigo-100">
                Editing
              </span>
            )}
          </div>

          <form onSubmit={saveProfile} className="relative">
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
              {profileFields.map((field) => {
                const isEmail = field.key === "email";
                return (
                  <TextField
                    key={field.key}
                    label={field.label}
                    type={field.type || "text"}
                    value={editing ? draft[field.key] : profile[field.key]}
                    onChange={(event) =>
                      setDraft((current) => ({
                        ...current,
                        [field.key]: event.target.value,
                      }))
                    }
                    disabled={!editing || isEmail || saving}
                    fullWidth
                    helperText={
                      isEmail ? "Email address cannot be changed here." : " "
                    }
                    slotProps={{
                      input: {
                        startAdornment: (
                          <span className="mr-3 flex text-indigo-500">
                            {field.icon}
                          </span>
                        ),
                      },
                    }}
                    sx={{
                      "& .MuiOutlinedInput-root": { borderRadius: 999 },
                      "& .MuiOutlinedInput-root.Mui-focused fieldset": {
                        borderColor: "primary.main",
                      },
                      "& .MuiInputLabel-root.Mui-focused": {
                        color: "primary.main",
                      },
                      "& .MuiOutlinedInput-root.Mui-disabled": {
                        bgcolor: "action.disabledBackground",
                      },
                    }}
                  />
                );
              })}
            </div>

            {editing && (
              <div className="mt-6 flex flex-wrap justify-end gap-3">
                <button
                  type="button"
                  onClick={cancelEditing}
                  disabled={saving}
                  className="rounded-full bg-white px-6 py-3 text-sm font-bold text-slate-700 ring-1 ring-slate-200 transition hover:bg-slate-50 disabled:opacity-60"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving || readingImage}
                  className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-indigo-500 to-purple-600 px-6 py-3 text-sm font-bold text-white shadow-lg shadow-indigo-900/30 transition hover:-translate-y-0.5 hover:shadow-purple-900/40 disabled:cursor-wait disabled:opacity-60 disabled:hover:translate-y-0"
                >
                  {saving ? (
                    <CircularProgress size={18} color="inherit" />
                  ) : (
                    <Save fontSize="small" />
                  )}
                  {saving ? "Saving..." : "Save changes"}
                </button>
              </div>
            )}
          </form>
        </section>
      </PaperSheet>

      <Snackbar
        open={Boolean(notice)}
        autoHideDuration={3500}
        onClose={() => setNotice("")}
      >
        <Alert
          severity="success"
          variant="filled"
          onClose={() => setNotice("")}
          sx={{ width: "100%" }}
        >
          {notice}
        </Alert>
      </Snackbar>
    </PageShell>
  );
};

export default MyProfile;
