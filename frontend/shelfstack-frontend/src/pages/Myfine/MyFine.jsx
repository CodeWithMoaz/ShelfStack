import React from "react";
import {
  CheckCircle,
  Payments,
  ReceiptLong,
  WarningAmber,
} from "@mui/icons-material";
import { Alert } from "@mui/material";
import FineCard from "./FineCard";
import { apiRequest, getApiErrorMessage } from "../../api/client";
import { formatEgyptianCurrency } from "../../utils/currency";
import {
  GlassCard,
  PageHero,
  PageShell,
  PaperSheet,
  SERIF,
  StatTile,
} from "../shared/LibraryLayout";

const tabs = [
  { label: "All fines", value: null },
  { label: "Outstanding", value: "OUTSTANDING" },
  { label: "Paid", value: "PAID" },
];

const isPastDue = (date) => {
  if (!date) return false;
  const dueDate = new Date(`${date}T00:00:00`);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return !Number.isNaN(dueDate.getTime()) && dueDate < today;
};

const formatDate = (date) =>
  date
    ? new Date(date).toLocaleDateString(undefined, {
        year: "numeric",
        month: "short",
        day: "numeric",
      })
    : "—";

const SkeletonFine = () => (
  <div className="flex animate-pulse gap-4 rounded-3xl bg-white p-5 ring-1 ring-slate-100">
    <div className="aspect-[2/3] w-24 shrink-0 rounded-lg bg-slate-200" />
    <div className="flex-1 space-y-3 py-2">
      <div className="h-4 w-24 rounded-full bg-slate-100" />
      <div className="h-5 w-2/3 rounded-full bg-slate-200" />
      <div className="h-4 w-1/3 rounded-full bg-slate-100" />
    </div>
  </div>
);

const MyFine = () => {
  const [activeTab, setActiveTab] = React.useState(0);
  const [fines, setFines] = React.useState([]);
  const [loading, setLoading] = React.useState(true);
  const [paying, setPaying] = React.useState(false);
  const [error, setError] = React.useState("");
  const [notice, setNotice] = React.useState("");

  React.useEffect(() => {
    let active = true;
    setLoading(true);
    apiRequest("/api/fines/my")
      .then((result) => {
        if (!Array.isArray(result)) {
          throw new Error("The server returned an invalid fine list.");
        }
        if (active) {
          setFines(
            result
              .filter((fine) => fine.status !== "WAIVED")
              .map((fine) => {
                const status = ["PENDING", "PARTIALLY_PAID"].includes(
                  fine.status,
                )
                  ? "OUTSTANDING"
                  : fine.status;
                return {
                  ...fine,
                  status,
                  overdue: status === "OUTSTANDING" && isPastDue(fine.dueDate),
                  amount: Number(fine.amountOutstanding ?? fine.amount ?? 0),
                  issuedDate: formatDate(fine.createdAt),
                  paidDate: fine.paidAt ? formatDate(fine.paidAt) : "",
                };
              }),
          );
          setError("");
        }
      })
      .catch((requestError) => {
        if (active) {
          setFines([]);
          setError(getApiErrorMessage(requestError, "Could not load fines."));
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const selectedStatus = tabs[activeTab].value;
  const filteredFines =
    selectedStatus === null
      ? fines
      : fines.filter((fine) => fine.status === selectedStatus);

  const outstanding = fines.filter((fine) => fine.status === "OUTSTANDING");
  const overdueFines = outstanding.filter((fine) => fine.overdue);
  const paid = fines.filter((fine) => fine.status === "PAID");
  const outstandingAmount = outstanding.reduce(
    (sum, fine) => sum + fine.amount,
    0,
  );
  const paidAmount = paid.reduce((sum, fine) => sum + fine.amount, 0);

  const handlePay = async (fineId) => {
    setPaying(true);
    setError("");
    setNotice("");
    try {
      const paidFine = await apiRequest(`/api/fines/${fineId}/pay`, {
        method: "POST",
      });
      if (paidFine?.status !== "PAID") {
        throw new Error("The server did not confirm that the fine was paid.");
      }
      setFines((currentFines) =>
        currentFines.map((fine) =>
          fine.id === fineId
            ? {
                ...fine,
                ...paidFine,
                status: "PAID",
                overdue: false,
                paidDate: formatDate(paidFine.paidAt),
              }
            : fine,
        ),
      );
      setNotice(
        "Fine marked as paid. This is a demo payment; no real charge was made.",
      );
    } catch (requestError) {
      setError(
        getApiErrorMessage(requestError, "Could not mark the fine as paid."),
      );
    } finally {
      setPaying(false);
    }
  };

  const statCards = [
    {
      label: "Total fines",
      value: fines.length,
      icon: <ReceiptLong />,
      tone: "from-indigo-500 to-blue-500",
    },
    {
      label: "Outstanding",
      value: formatEgyptianCurrency(outstandingAmount),
      icon: <Payments />,
      tone: "from-purple-500 to-fuchsia-500",
    },
    {
      label: "Total paid",
      value: formatEgyptianCurrency(paidAmount),
      icon: <CheckCircle />,
      tone: "from-emerald-600 to-amber-600",
    },
  ];

  const balanceAside = (
    <GlassCard className="p-6">
      <div className="flex items-center gap-3">
        <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 shadow-lg">
          <Payments fontSize="small" />
        </span>
        <p className="text-[11px] font-bold uppercase tracking-wider text-indigo-200">
          Balance to pay
        </p>
      </div>
      <p
        style={SERIF}
        className="mt-4 text-4xl font-bold leading-tight sm:text-5xl"
      >
        {formatEgyptianCurrency(outstandingAmount)}
      </p>
      <p className="mt-2 text-sm text-slate-300">
        {outstanding.length} {outstanding.length === 1 ? "fine" : "fines"}{" "}
        outstanding
      </p>
      {overdueFines.length > 0 && (
        <p className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-red-500/20 px-3 py-1 text-xs font-bold text-red-100 ring-1 ring-red-300/30">
          <WarningAmber sx={{ fontSize: 16 }} />
          {overdueFines.length} past deadline
        </p>
      )}
    </GlassCard>
  );

  return (
    <PageShell>
      <PageHero
        badge="Your account"
        badgeIcon={<ReceiptLong sx={{ fontSize: 18 }} />}
        title="My fines"
        accent="Settle up, keep reading."
        subtitle="View outstanding charges and track your fine payments."
        aside={balanceAside}
      />

      <PaperSheet>
        {error && (
          <Alert severity="error" sx={{ mb: 2, borderRadius: 3 }}>
            {error}
          </Alert>
        )}
        {notice && (
          <Alert
            severity="success"
            sx={{ mb: 2, borderRadius: 3 }}
            onClose={() => setNotice("")}
          >
            {notice}
          </Alert>
        )}
        <Alert severity="info" sx={{ mb: 2, borderRadius: 3 }}>
          Fines must be paid within 7 days of being issued. Unpaid overdue fines
          are escalated to library staff and may result in account restriction
          or closure.
        </Alert>
        {overdueFines.length > 0 && (
          <Alert severity="error" sx={{ mb: 2, borderRadius: 3 }}>
            {overdueFines.length === 1
              ? "A fine is past its 7-day payment deadline."
              : `${overdueFines.length} fines are past their 7-day payment deadline.`}{" "}
            Please pay the outstanding balance to avoid account restriction or
            closure by library staff.
          </Alert>
        )}

        {/* stats */}
        <div className="mb-8 mt-6 grid grid-cols-1 gap-4 sm:grid-cols-3 lg:gap-6">
          {statCards.map((stat) => (
            <StatTile key={stat.label} {...stat} />
          ))}
        </div>

        {/* tabs */}
        <div
          role="tablist"
          aria-label="fine tabs"
          className="-mx-4 mb-6 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:mx-0 sm:px-0 [&::-webkit-scrollbar]:hidden"
        >
          {tabs.map((tab, index) => {
            const selected = activeTab === index;
            return (
              <button
                key={tab.label}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => setActiveTab(index)}
                className={`shrink-0 whitespace-nowrap rounded-full px-5 py-2 text-sm font-bold transition ${
                  selected
                    ? "bg-gradient-to-r from-indigo-500 to-purple-600 text-white shadow-lg shadow-indigo-900/30"
                    : "bg-white text-slate-600 ring-1 ring-slate-200 hover:text-indigo-700 hover:ring-indigo-300"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {loading ? (
          <div className="space-y-4" aria-label="Loading fines">
            {Array.from({ length: 3 }).map((_, i) => (
              <SkeletonFine key={i} />
            ))}
          </div>
        ) : paying ? (
          <div className="flex items-center justify-center gap-3 py-14 text-slate-600">
            <span className="h-5 w-5 animate-spin rounded-full border-2 border-indigo-600 border-t-transparent" />
            Recording payment...
          </div>
        ) : filteredFines.length === 0 ? (
          <div className="rounded-3xl bg-white px-6 py-16 text-center ring-1 ring-slate-100">
            <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-500 to-purple-600 text-white shadow-lg">
              <ReceiptLong />
            </span>
            <h2
              style={SERIF}
              className="mt-5 text-2xl font-bold text-slate-900"
            >
              No fines found in this category
            </h2>
            <p className="mt-2 text-sm text-slate-500">
              Return your books on time and this list stays empty.
            </p>
          </div>
        ) : (
          <div className="space-y-5">
            {filteredFines.map((fine) => (
              <FineCard key={fine.id} fine={fine} onPay={handlePay} />
            ))}
          </div>
        )}
      </PaperSheet>
    </PageShell>
  );
};

export default MyFine;
