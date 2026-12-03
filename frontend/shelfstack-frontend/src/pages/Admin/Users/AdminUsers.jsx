import React from "react";
import {
  AdminPanelSettings,
  Block,
  Delete,
  Groups,
  LockOpen,
  PersonSearch,
  Refresh,
  Search,
  VerifiedUser,
  WarningAmber,
} from "@mui/icons-material";
import {
  Alert,
  Avatar,
  Button,
  Card,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControl,
  InputAdornment,
  InputLabel,
  MenuItem,
  Pagination,
  Select,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
} from "@mui/material";
import {
  apiRequest,
  getApiErrorMessage,
  readSessionUser,
} from "../../../api/client";
import { useLocation, useNavigate } from "react-router";

const PAGE_SIZE = 10;
const SUPER_ADMIN_EMAIL = "admin@gmail.com";

const formatDate = (date) => {
  if (!date) return "Never signed in";
  const parsedDate = new Date(date);
  return Number.isNaN(parsedDate.getTime())
    ? "—"
    : parsedDate.toLocaleString(undefined, {
        dateStyle: "medium",
        timeStyle: "short",
      });
};

const getInitials = (name) =>
  String(name || "Reader")
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();

const AdminUsers = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const query = new URLSearchParams(location.search);
  const overdueOnly = query.get("overdue") === "true";
  const overdueUserId = query.get("userId");
  const signedInUser = readSessionUser();
  const isSuperAdmin =
    signedInUser?.email?.toLocaleLowerCase() === SUPER_ADMIN_EMAIL;
  const [users, setUsers] = React.useState([]);
  const [overdueFines, setOverdueFines] = React.useState([]);
  const [overdueError, setOverdueError] = React.useState("");
  const [search, setSearch] = React.useState("");
  const [roleFilter, setRoleFilter] = React.useState("ALL");
  const [page, setPage] = React.useState(1);
  const [loading, setLoading] = React.useState(true);
  const [refreshKey, setRefreshKey] = React.useState(0);
  const [error, setError] = React.useState("");
  const [notice, setNotice] = React.useState("");
  const [selectedUser, setSelectedUser] = React.useState(null);
  const [confirmationEmail, setConfirmationEmail] = React.useState("");
  const [deleting, setDeleting] = React.useState(false);
  const [updatingUserId, setUpdatingUserId] = React.useState(null);

  React.useEffect(() => {
    let active = true;
    apiRequest("/api/users/list")
      .then((result) => {
        if (!Array.isArray(result)) {
          throw new Error("The server returned an invalid user list.");
        }
        if (active) {
          setUsers(result);
          setError("");
        }
      })
      .catch((requestError) => {
        if (active) {
          setUsers([]);
          setError(
            getApiErrorMessage(requestError, "Could not load library users."),
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    const refreshOverdueFines = () => {
      apiRequest("/api/fines/admin/overdue")
        .then((result) => {
          if (!Array.isArray(result)) {
            throw new Error("The server returned invalid overdue fine alerts.");
          }
          if (active) {
            setOverdueFines(result);
            setOverdueError("");
          }
        })
        .catch((requestError) => {
          if (active) {
            setOverdueFines([]);
            setOverdueError(
              getApiErrorMessage(
                requestError,
                "Could not load overdue fine alerts.",
              ),
            );
          }
        });
    };
    refreshOverdueFines();
    const overdueInterval = window.setInterval(refreshOverdueFines, 3000);

    return () => {
      active = false;
      window.clearInterval(overdueInterval);
    };
  }, [refreshKey]);

  const normalizedSearch = search.trim().toLocaleLowerCase();
  const filteredUsers = users.filter((user) => {
    const role = String(user.role || "").toUpperCase();
    const matchesRole = roleFilter === "ALL" || role === roleFilter;
    const matchesSearch = [
      user.fullName,
      user.email,
      user.phone,
      user.id,
      role,
    ]
      .filter(Boolean)
      .join(" ")
      .toLocaleLowerCase()
      .includes(normalizedSearch);
    const matchesOverdue = !overdueOnly || overdueFines.some(
      (fine) => String(fine.userId) === String(user.id),
    );
    const matchesSelectedUser =
      !overdueUserId || String(user.id) === overdueUserId;
    return matchesRole && matchesSearch && matchesOverdue && matchesSelectedUser;
  });
  const totalPages = Math.ceil(filteredUsers.length / PAGE_SIZE);
  const displayedPage = Math.min(page, Math.max(1, totalPages));
  const pagedUsers = filteredUsers.slice(
    (displayedPage - 1) * PAGE_SIZE,
    displayedPage * PAGE_SIZE,
  );
  const adminCount = users.filter((user) =>
    String(user.role || "").toUpperCase().includes("ADMIN"),
  ).length;
  const memberCount = users.length - adminCount;
  const overdueAccountCount = new Set(
    overdueFines.map((fine) => String(fine.userId)),
  ).size;

  const updateSearch = (value) => {
    setSearch(value);
    setPage(1);
  };

  const updateRoleFilter = (value) => {
    setRoleFilter(value);
    setPage(1);
  };

  const refreshUsers = () => {
    setLoading(true);
    setError("");
    setNotice("");
    setRefreshKey((key) => key + 1);
  };

  const closeDeleteDialog = () => {
    if (deleting) return;
    setSelectedUser(null);
    setConfirmationEmail("");
  };

  const deleteUser = async () => {
    if (!selectedUser || confirmationEmail.trim() !== selectedUser.email) return;

    setDeleting(true);
    setError("");
    setNotice("");
    try {
      const result = await apiRequest(`/api/users/${selectedUser.id}`, {
        method: "DELETE",
      });
      setUsers((currentUsers) =>
        currentUsers.filter((user) => user.id !== selectedUser.id),
      );
      setPage((currentPage) =>
        Math.min(
          currentPage,
          Math.max(1, Math.ceil((filteredUsers.length - 1) / PAGE_SIZE)),
        ),
      );
      setNotice(
        `Deleted ${result.email}: ${result.deletedLoans} loans, ${result.deletedReservations} reservations, and associated account records.`,
      );
      setSelectedUser(null);
      setConfirmationEmail("");
    } catch (requestError) {
      setError(
        getApiErrorMessage(requestError, "Could not delete this account."),
      );
    } finally {
      setDeleting(false);
    }
  };

  const toggleBlocked = async (user) => {
    const blocked = !user.blocked;
    const action = blocked ? "block" : "unblock";
    if (
      !window.confirm(
        `${blocked ? "Block" : "Unblock"} ${user.fullName || user.email}? ${
          blocked
            ? "They will no longer be able to sign in or use the library."
            : "They will be able to sign in and use the library again."
        }`,
      )
    ) {
      return;
    }

    setUpdatingUserId(user.id);
    setError("");
    setNotice("");
    try {
      const updatedUser = await apiRequest(
        `/api/users/${user.id}/block?blocked=${blocked}`,
        { method: "PATCH" },
      );
      setUsers((currentUsers) =>
        currentUsers.map((currentUser) =>
          currentUser.id === user.id
            ? { ...currentUser, ...updatedUser, blocked }
            : currentUser,
        ),
      );
      if (blocked) {
        setOverdueFines((currentFines) =>
          currentFines.filter(
            (fine) => String(fine.userId) !== String(user.id),
          ),
        );
      } else {
        setRefreshKey((key) => key + 1);
      }
      setNotice(
        `${user.fullName || user.email} was ${action}ed successfully.`,
      );
    } catch (requestError) {
      setError(
        getApiErrorMessage(
          requestError,
          `Could not ${action} this account.`,
        ),
      );
    } finally {
      setUpdatingUserId(null);
    }
  };

  return (
    <main className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-indigo-50/60 p-4 sm:p-8">
      <div className="mx-auto max-w-7xl">
        <section className="relative mb-7 overflow-hidden rounded-3xl bg-gradient-to-br from-slate-950 via-indigo-950 to-indigo-700 p-6 text-white shadow-xl sm:p-9">
          <div className="pointer-events-none absolute -right-20 -top-32 h-80 w-80 rounded-full bg-purple-400/20 blur-3xl" />
          <div className="relative flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
            <div className="max-w-2xl">
              <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-sm font-semibold text-indigo-100">
                <VerifiedUser fontSize="small" />
                Library directory
              </div>
              <h1 className="text-4xl font-extrabold tracking-tight sm:text-5xl">
                Members & users
              </h1>
              <p className="mt-3 leading-7 text-indigo-100">
                Search member accounts, review contact details, and see recent
                sign-in activity. Unpaid fines past their 7-day deadline are
                highlighted for review.
              </p>
              <p className="mt-2 text-sm text-indigo-200">
                {isSuperAdmin
                  ? "Your super admin account can also remove other administrators. Your own account is protected."
                  : "Only admin@gmail.com can block or remove administrator accounts. You can still manage member accounts."}
              </p>
            </div>
            <Button
              variant="outlined"
              startIcon={<Refresh />}
              onClick={refreshUsers}
              disabled={loading}
              sx={{
                alignSelf: "flex-start",
                borderRadius: 2.5,
                borderColor: "rgba(255,255,255,.4)",
                px: 2,
                py: 1.1,
                color: "white",
                textTransform: "none",
                fontWeight: 700,
                "&:hover": {
                  borderColor: "white",
                  bgcolor: "rgba(255,255,255,.08)",
                },
              }}
            >
              Refresh directory
            </Button>
          </div>
        </section>

        {error && (
          <Alert
            severity="error"
            sx={{ mb: 3, borderRadius: 2 }}
            action={
              <Button color="inherit" size="small" onClick={refreshUsers}>
                Retry
              </Button>
            }
          >
            {error}
          </Alert>
        )}
        {notice && (
          <Alert
            severity="success"
            sx={{ mb: 3, borderRadius: 2 }}
            onClose={() => setNotice("")}
          >
            {notice}
          </Alert>
        )}
        {overdueError && (
          <Alert severity="warning" sx={{ mb: 3, borderRadius: 2 }}>
            {overdueError}
          </Alert>
        )}
        {overdueOnly && (
          <Alert
            severity="error"
            sx={{ mb: 3, borderRadius: 2 }}
            action={
              <Button
                color="inherit"
                size="small"
                onClick={() => navigate("/admin/users")}
              >
                Show all users
              </Button>
            }
          >
            {overdueAccountCount} unblocked{" "}
            {overdueAccountCount === 1 ? "account is" : "accounts are"} past the
            fine payment deadline. Review and block accounts as needed.
          </Alert>
        )}

        <section className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <Card className="rounded-2xl border border-gray-100 p-5 shadow-sm">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-sm font-bold uppercase tracking-wide text-gray-500">
                  Total accounts
                </p>
                <p className="mt-2 text-3xl font-extrabold text-gray-900">
                  {users.length}
                </p>
              </div>
              <span className="rounded-2xl bg-indigo-50 p-3 text-indigo-700">
                <Groups />
              </span>
            </div>
          </Card>
          <Card className="rounded-2xl border border-gray-100 p-5 shadow-sm">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-sm font-bold uppercase tracking-wide text-gray-500">
                  Library members
                </p>
                <p className="mt-2 text-3xl font-extrabold text-gray-900">
                  {memberCount}
                </p>
              </div>
              <span className="rounded-2xl bg-emerald-50 p-3 text-emerald-700">
                <VerifiedUser />
              </span>
            </div>
          </Card>
          <Card className="rounded-2xl border border-gray-100 p-5 shadow-sm">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-sm font-bold uppercase tracking-wide text-gray-500">
                  Administrators
                </p>
                <p className="mt-2 text-3xl font-extrabold text-gray-900">
                  {adminCount}
                </p>
              </div>
              <span className="rounded-2xl bg-amber-50 p-3 text-amber-700">
                <AdminPanelSettings />
              </span>
            </div>
          </Card>
          <Card className="rounded-2xl border border-red-100 bg-gradient-to-br from-rose-50 to-white p-5 shadow-sm">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-sm font-bold uppercase tracking-wide text-rose-600">
                  Overdue fine accounts
                </p>
                <p className="mt-2 text-3xl font-extrabold text-rose-700">
                  {overdueAccountCount}
                </p>
              </div>
              <span className="rounded-2xl bg-rose-100 p-3 text-rose-700">
                <WarningAmber />
              </span>
            </div>
          </Card>
        </section>

        <Card
          sx={{
            mb: 3,
            overflow: "hidden",
            borderRadius: 3,
            boxShadow: "0 8px 24px rgba(15,23,42,.07)",
          }}
        >
          <div className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
            <div>
              <h2 className="text-lg font-extrabold text-gray-900">
                {overdueOnly ? "Overdue fine accounts" : "Account directory"}
              </h2>
              <p className="mt-1 text-sm text-gray-500">
                {filteredUsers.length}{" "}
                {filteredUsers.length === 1 ? "account" : "accounts"} match your
                filters
              </p>
            </div>
            <div className="flex flex-col gap-3 sm:flex-row">
              <TextField
                value={search}
                onChange={(event) => updateSearch(event.target.value)}
                placeholder="Search name, email, phone or ID"
                size="small"
                sx={{
                  width: { xs: "100%", sm: 330 },
                  bgcolor: "background.paper",
                }}
                slotProps={{
                  input: {
                    startAdornment: (
                      <InputAdornment position="start">
                        <Search sx={{ color: "text.secondary" }} />
                      </InputAdornment>
                    ),
                  },
                }}
              />
              <FormControl size="small" sx={{ minWidth: 165 }}>
                <InputLabel id="user-role-filter-label">Account type</InputLabel>
                <Select
                  labelId="user-role-filter-label"
                  value={roleFilter}
                  label="Account type"
                  onChange={(event) => updateRoleFilter(event.target.value)}
                >
                  <MenuItem value="ALL">All accounts</MenuItem>
                  <MenuItem value="ROLE_USER">Members</MenuItem>
                  <MenuItem value="ROLE_ADMIN">Administrators</MenuItem>
                </Select>
              </FormControl>
            </div>
          </div>

          {loading ? (
            <div className="flex min-h-64 items-center justify-center gap-3 text-gray-600">
              <CircularProgress size={26} />
              <span>Loading library accounts...</span>
            </div>
          ) : error ? (
            <div className="px-6 py-10 text-center text-sm text-gray-500">
              Account data is unavailable. Use Retry to load it again.
            </div>
          ) : pagedUsers.length === 0 ? (
            <div className="px-6 py-14 text-center">
              <PersonSearch sx={{ fontSize: 44, color: "text.secondary" }} />
              <h3 className="mt-3 text-lg font-bold text-gray-900">
                No matching accounts
              </h3>
              <p className="mt-1 text-sm text-gray-500">
                Try changing your search or account-type filter.
              </p>
            </div>
          ) : (
            <>
              <TableContainer>
                <Table>
                  <TableHead>
                    <TableRow sx={{ bgcolor: "background.default" }}>
                      <TableCell sx={{ py: 2, fontWeight: 800 }}>
                        Account
                      </TableCell>
                      <TableCell sx={{ py: 2, fontWeight: 800 }}>
                        Contact
                      </TableCell>
                      <TableCell sx={{ py: 2, fontWeight: 800 }}>
                        Account type
                      </TableCell>
                      <TableCell sx={{ py: 2, fontWeight: 800 }}>
                        Last sign-in
                      </TableCell>
                      <TableCell align="right" sx={{ py: 2, fontWeight: 800 }}>
                        Actions
                      </TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {pagedUsers.map((user) => {
                      const isAdmin = String(user.role || "")
                        .toUpperCase()
                        .includes("ADMIN");
                      const overdueFineCount = overdueFines.filter(
                        (fine) => String(fine.userId) === String(user.id),
                      ).length;
                      const hasOverdueFines = overdueFineCount > 0;
                      const canDelete =
                        user.id !== signedInUser?.id &&
                        (!isAdmin || isSuperAdmin);
                      const canManageAccount =
                        user.id !== signedInUser?.id &&
                        (!isAdmin || isSuperAdmin);
                      return (
                        <TableRow
                          key={user.id}
                          hover
                          sx={{
                            "&:last-child td": { borderBottom: 0 },
                          }}
                        >
                          <TableCell sx={{ py: 2 }}>
                            <div className="flex items-center gap-3">
                              <Avatar
                                src={user.profileImage || undefined}
                                alt={user.fullName || "Library user"}
                                sx={{
                                  width: 44,
                                  height: 44,
                                  bgcolor: isAdmin ? "#92400e" : "#4338ca",
                                  fontWeight: 800,
                                }}
                              >
                                {getInitials(user.fullName)}
                              </Avatar>
                              <div className="min-w-0">
                                <div className="flex items-center gap-2">
                                  <p className="truncate font-bold text-gray-900">
                                    {user.fullName || "Unnamed account"}
                                  </p>
                                  {hasOverdueFines && (
                                    <span
                                      role="status"
                                      aria-label={`${overdueFineCount} overdue fines`}
                                      title={`${overdueFineCount} overdue ${
                                        overdueFineCount === 1 ? "fine" : "fines"
                                      }`}
                                      className="h-2.5 w-2.5 shrink-0 rounded-full bg-rose-500 shadow-[0_0_0_4px_rgba(244,63,94,0.14)]"
                                    />
                                  )}
                                </div>
                                <p className="text-xs font-medium text-gray-400">
                                  Member ID · {user.id}
                                </p>
                              </div>
                            </div>
                          </TableCell>
                          <TableCell sx={{ py: 2 }}>
                            <p className="font-medium text-gray-800">
                              {user.email || "No email"}
                            </p>
                            <p className="mt-1 text-sm text-gray-500">
                              {user.phone || "No phone number"}
                            </p>
                          </TableCell>
                          <TableCell sx={{ py: 2 }}>
                            <div className="flex flex-wrap gap-1.5">
                              <Chip
                                size="small"
                                icon={
                                  isAdmin ? (
                                    <AdminPanelSettings />
                                  ) : (
                                    <VerifiedUser />
                                  )
                                }
                                label={isAdmin ? "Administrator" : "Member"}
                                color={isAdmin ? "warning" : "primary"}
                                variant={isAdmin ? "filled" : "outlined"}
                              />
                              {user.blocked && (
                                <Chip
                                  size="small"
                                  label="Blocked"
                                  color="error"
                                  variant="outlined"
                                />
                              )}
                              {hasOverdueFines && (
                                <Chip
                                  size="small"
                                  icon={<WarningAmber />}
                                  label={`${overdueFineCount} overdue ${
                                    overdueFineCount === 1 ? "fine" : "fines"
                                  }`}
                                  color="error"
                                  variant="filled"
                                />
                              )}
                            </div>
                          </TableCell>
                          <TableCell sx={{ py: 2 }}>
                            <span
                              className={
                                user.lastLogin
                                  ? "text-sm font-medium text-gray-700"
                                  : "text-sm text-gray-400"
                              }
                            >
                              {formatDate(user.lastLogin)}
                            </span>
                          </TableCell>
                          <TableCell align="right" sx={{ py: 2 }}>
                            {(canManageAccount || canDelete) && (
                              <div className="flex justify-end gap-2">
                                {canManageAccount && (
                                  <Button
                                    size="small"
                                    color={
                                      user.blocked
                                        ? "success"
                                        : hasOverdueFines
                                          ? "error"
                                          : "warning"
                                    }
                                    variant="outlined"
                                    startIcon={
                                      updatingUserId === user.id ? (
                                        <CircularProgress size={14} />
                                      ) : user.blocked ? (
                                        <LockOpen />
                                      ) : (
                                        <Block />
                                      )
                                    }
                                    onClick={() => toggleBlocked(user)}
                                    disabled={updatingUserId !== null}
                                    sx={{
                                      borderRadius: 2,
                                      textTransform: "none",
                                      fontWeight: 700,
                                    }}
                                  >
                                    {user.blocked
                                      ? "Unblock"
                                      : hasOverdueFines
                                        ? "Block overdue"
                                        : "Block"}
                                  </Button>
                                )}
                                {canDelete && (
                              <Button
                                size="small"
                                color="error"
                                variant="outlined"
                                startIcon={<Delete />}
                                onClick={() => {
                                  setSelectedUser(user);
                                  setConfirmationEmail("");
                                  setError("");
                                }}
                                sx={{
                                  borderRadius: 2,
                                  textTransform: "none",
                                  fontWeight: 700,
                                }}
                              >
                                {isAdmin ? "Remove admin" : "Delete"}
                              </Button>
                                )}
                              </div>
                            )}
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </TableContainer>
              {totalPages > 1 && (
                <div className="flex flex-col items-center justify-between gap-3 border-t border-gray-100 px-5 py-4 sm:flex-row">
                  <p className="text-sm text-gray-500">
                    Showing {(page - 1) * PAGE_SIZE + 1}–
                    {Math.min(page * PAGE_SIZE, filteredUsers.length)} of{" "}
                    {filteredUsers.length}
                  </p>
                  <Pagination
                    page={displayedPage}
                    count={totalPages}
                    onChange={(event, nextPage) => setPage(nextPage)}
                    color="primary"
                    shape="rounded"
                  />
                </div>
              )}
            </>
          )}
        </Card>
      </div>

      <Dialog
        open={Boolean(selectedUser)}
        onClose={closeDeleteDialog}
        fullWidth
        maxWidth="sm"
        aria-labelledby="delete-user-title"
      >
        <DialogTitle id="delete-user-title" sx={{ fontWeight: 800 }}>
          Permanently delete this account?
        </DialogTitle>
        <DialogContent>
          <Alert severity="warning" sx={{ mb: 2 }}>
            This cannot be undone. The account, reservations, loans, fines,
            payments, subscriptions, reviews, wishlist items, and reset tokens
            will be deleted. Books currently on loan will be returned to
            inventory.
          </Alert>
          <p className="mb-3 text-sm leading-6 text-gray-600">
            To confirm, enter this account’s email address:
          </p>
          <p className="mb-3 break-all rounded-lg bg-slate-100 px-3 py-2 font-mono text-sm font-bold text-gray-900">
            {selectedUser?.email}
          </p>
          <TextField
            fullWidth
            autoFocus
            label="Confirm email"
            value={confirmationEmail}
            onChange={(event) => setConfirmationEmail(event.target.value)}
            disabled={deleting}
            autoComplete="off"
          />
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={closeDeleteDialog} disabled={deleting}>
            Cancel
          </Button>
          <Button
            color="error"
            variant="contained"
            startIcon={deleting ? <CircularProgress size={16} color="inherit" /> : <Delete />}
            onClick={deleteUser}
            disabled={
              deleting ||
              !selectedUser ||
              confirmationEmail.trim() !== selectedUser.email
            }
            sx={{ textTransform: "none", fontWeight: 800 }}
          >
            {deleting ? "Deleting account..." : "Delete permanently"}
          </Button>
        </DialogActions>
      </Dialog>
    </main>
  );
};

export default AdminUsers;
