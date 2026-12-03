import React from "react";
import {
  Button,
  Card,
  CardContent,
  FormControl,
  FormControlLabel,
  InputLabel,
  MenuItem,
  Select,
  Snackbar,
  Switch,
  Typography,
} from "@mui/material";
import {
  Email,
  EventAvailable,
  MenuBook,
  NotificationsActive,
  Save,
} from "@mui/icons-material";

const initialSettings = {
  emailNotifications: true,
  dueDateReminders: true,
  reservationUpdates: true,
  fineUpdates: true,
  readingRecommendations: false,
  reminderDays: 2,
};

const notificationOptions = [
  {
    key: "emailNotifications",
    label: "Email notifications",
    description: "Receive important library updates by email.",
  },
  {
    key: "dueDateReminders",
    label: "Due date reminders",
    description: "Get a reminder before a borrowed book is due.",
  },
  {
    key: "reservationUpdates",
    label: "Reservation updates",
    description: "Know when a reserved book is ready for pickup.",
  },
  {
    key: "fineUpdates",
    label: "Fine and payment updates",
    description: "Receive updates about charges and payments.",
  },
];

const Settings = () => {
  const [settings, setSettings] = React.useState(initialSettings);
  const [draft, setDraft] = React.useState(initialSettings);
  const [savedNotice, setSavedNotice] = React.useState(false);

  const updateSetting = (key, value) => {
    setDraft((current) => ({ ...current, [key]: value }));
  };

  const saveSettings = (event) => {
    event.preventDefault();
    setSettings(draft);
    setSavedNotice(true);
  };

  const resetSettings = () => {
    setDraft(settings);
  };

  return (
    <div className="min-h-screen py-8">
      <div className="px-4 sm:px-6 lg:px-8">
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-gray-900 mb-2 flex items-center space-x-3">
            <span className="text-5xl">⚙️</span>
            <span className="bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent">
              Settings
            </span>
          </h1>
          <p className="text-lg text-gray-600">
            Customize your library notifications and reading preferences
          </p>
        </div>

        <form onSubmit={saveSettings}>
          <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
            <Card
              sx={{
                gridColumn: { xl: "span 2" },
                borderRadius: 4,
                boxShadow: "0 8px 24px rgba(15, 23, 42, 0.08)",
              }}
            >
              <CardContent sx={{ p: { xs: 3, sm: 4 } }}>
                <div className="flex items-start gap-3 mb-5">
                  <div className="p-3 rounded-xl bg-indigo-50 text-indigo-600">
                    <NotificationsActive />
                  </div>
                  <div>
                    <Typography
                      variant="h5"
                      sx={{ fontWeight: 800, color: "text.primary" }}
                    >
                      Notifications
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      Choose which library alerts you want to receive.
                    </Typography>
                  </div>
                </div>

                <div className="divide-y divide-gray-100">
                  {notificationOptions.map((option) => (
                    <div
                      key={option.key}
                      className="flex items-center justify-between gap-4 py-4"
                    >
                      <div>
                        <p className="font-semibold text-gray-900">
                          {option.label}
                        </p>
                        <p className="text-sm text-gray-500 mt-1">
                          {option.description}
                        </p>
                      </div>
                      <Switch
                        checked={draft[option.key]}
                        onChange={(event) =>
                          updateSetting(option.key, event.target.checked)
                        }
                        inputProps={{ "aria-label": option.label }}
                        color="primary"
                      />
                    </div>
                  ))}
                </div>

                <div className="mt-4 rounded-xl bg-indigo-50 p-4">
                  <FormControl fullWidth size="small">
                    <InputLabel id="reminder-days-label">
                      Send due date reminder
                    </InputLabel>
                    <Select
                      labelId="reminder-days-label"
                      id="reminder-days"
                      value={draft.reminderDays}
                      label="Send due date reminder"
                      onChange={(event) =>
                        updateSetting("reminderDays", event.target.value)
                      }
                      disabled={!draft.dueDateReminders}
                      sx={{ bgcolor: "background.paper" }}
                    >
                      <MenuItem value={1}>1 day before due date</MenuItem>
                      <MenuItem value={2}>2 days before due date</MenuItem>
                      <MenuItem value={3}>3 days before due date</MenuItem>
                      <MenuItem value={7}>1 week before due date</MenuItem>
                    </Select>
                  </FormControl>
                </div>
              </CardContent>
            </Card>

            <div className="space-y-6">
              <Card
                sx={{
                  borderRadius: 4,
                  boxShadow: "0 8px 24px rgba(15, 23, 42, 0.08)",
                }}
              >
                <CardContent sx={{ p: 3 }}>
                  <div className="flex items-start gap-3 mb-4">
                    <div className="p-3 rounded-xl bg-purple-50 text-purple-600">
                      <MenuBook />
                    </div>
                    <div>
                      <Typography
                        variant="h6"
                        sx={{ fontWeight: 800, color: "text.primary" }}
                      >
                        Reading preferences
                      </Typography>
                      <Typography variant="body2" color="text.secondary">
                        Keep your library experience relevant.
                      </Typography>
                    </div>
                  </div>

                  <div className="rounded-xl border border-gray-100 p-4">
                    <FormControlLabel
                      control={
                        <Switch
                          checked={draft.readingRecommendations}
                          onChange={(event) =>
                            updateSetting(
                              "readingRecommendations",
                              event.target.checked,
                            )
                          }
                        />
                      }
                      label={
                        <div>
                          <p className="font-semibold text-gray-900">
                            Reading recommendations
                          </p>
                          <p className="text-sm text-gray-500">
                            Show suggestions based on your reading interests.
                          </p>
                        </div>
                      }
                      sx={{
                        m: 0,
                        alignItems: "flex-start",
                        "& .MuiFormControlLabel-label": { pt: 0.5 },
                      }}
                    />
                  </div>
                </CardContent>
              </Card>

              <Card
                sx={{
                  borderRadius: 4,
                  background:
                    "linear-gradient(135deg, #356348 0%, #b76c3e 100%)",
                  color: "white",
                  boxShadow: "0 12px 28px rgba(79, 70, 229, 0.25)",
                }}
              >
                <CardContent sx={{ p: 3 }}>
                  <div className="flex items-center gap-3 mb-3">
                    <Email />
                    <Typography variant="h6" sx={{ fontWeight: 800 }}>
                      Your preferences
                    </Typography>
                  </div>
                  <Typography variant="body2" sx={{ color: "#e0e7ff" }}>
                    Notification and reading preferences can be changed at any
                    time.
                  </Typography>
                  <div className="flex items-center gap-2 mt-4 text-sm font-semibold">
                    <EventAvailable fontSize="small" />
                    Changes apply to this session
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>

          <div className="flex justify-end gap-3 mt-6">
            <Button
              type="button"
              variant="outlined"
              onClick={resetSettings}
              sx={{ textTransform: "none", fontWeight: 700 }}
            >
              Reset changes
            </Button>
            <Button
              type="submit"
              variant="contained"
              startIcon={<Save />}
              sx={{
                textTransform: "none",
                fontWeight: 700,
                background:
                  "linear-gradient(135deg, #356348 0%, #b76c3e 100%)",
              }}
            >
              Save preferences
            </Button>
          </div>
        </form>
      </div>

      <Snackbar
        open={savedNotice}
        autoHideDuration={3000}
        onClose={() => setSavedNotice(false)}
        message="Preferences saved for this session"
      />
    </div>
  );
};

export default Settings;
