import React from "react";
import { Alert } from "@mui/material";
import {
  AutoStories,
  CalendarMonth,
  CardMembership,
  CheckCircle,
  MenuBook,
  Payments,
} from "@mui/icons-material";
import { apiRequest, getApiErrorMessage } from "../../api/client";
import { formatEgyptianCurrency } from "../../utils/currency";
import {
  GlassCard,
  PageHero,
  PageShell,
  PaperSheet,
  SERIF,
  SectionHeading,
  StatTile,
} from "../shared/LibraryLayout";

const SkeletonPlan = () => (
  <div className="animate-pulse rounded-3xl bg-white p-6 ring-1 ring-slate-100">
    <div className="h-12 w-12 rounded-2xl bg-slate-200" />
    <div className="mt-5 h-6 w-1/2 rounded-full bg-slate-200" />
    <div className="mt-3 h-4 w-4/5 rounded-full bg-slate-100" />
    <div className="mt-5 h-20 rounded-2xl bg-slate-100" />
    <div className="mt-5 space-y-3">
      {Array.from({ length: 4 }).map((_, i) => (
        <div key={i} className="h-4 w-full rounded-full bg-slate-100" />
      ))}
    </div>
  </div>
);

const Subscription = () => {
  const [plans, setPlans] = React.useState([]);
  const [activeSubscription, setActiveSubscription] = React.useState(null);
  const [loading, setLoading] = React.useState(true);
  const [selectingPlanId, setSelectingPlanId] = React.useState(null);
  const [error, setError] = React.useState("");
  const [notice, setNotice] = React.useState("");

  const loadData = React.useCallback(async () => {
    try {
      const availablePlans = await apiRequest("/api/subscription-plans");
      if (!Array.isArray(availablePlans)) {
        throw new Error("The server returned invalid subscription plans.");
      }
      setPlans(availablePlans.filter((plan) => plan.isActive !== false));

      try {
        setActiveSubscription(
          await apiRequest("/api/subscriptions/user/active"),
        );
      } catch (requestError) {
        const message = getApiErrorMessage(requestError, "");
        if (!/no active subscription found/i.test(message)) {
          throw requestError;
        }
        setActiveSubscription(null);
      }
      setError("");
    } catch (requestError) {
      setError(
        getApiErrorMessage(requestError, "Could not load subscription plans."),
      );
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    loadData();
  }, [loadData]);

  const choosePlan = async (plan) => {
    setSelectingPlanId(plan.id);
    setError("");
    setNotice("");

    try {
      const result = await apiRequest("/api/subscriptions/subscribe", {
        method: "POST",
        body: { planId: plan.id },
      });

      if (!result?.success) {
        throw new Error(result?.message || "Could not activate this plan.");
      }

      await loadData();
      setNotice(
        result.message ||
          `Your membership is now set to the ${plan.name} plan. No payment was collected.`,
      );
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, "Could not select this plan."));
    } finally {
      setSelectingPlanId(null);
    }
  };

  const activePlan =
    plans.find((plan) => plan.id === activeSubscription?.planId) || null;
  const activePlanName =
    activeSubscription?.planName || activePlan?.name || "No active plan";
  const activeEndDate = activeSubscription?.endDate
    ? new Date(`${activeSubscription.endDate}T00:00:00`).toLocaleDateString()
    : "—";
  const maxBooksAllowed =
    activeSubscription?.maxBookAllowed ?? activePlan?.maxBooksAllowed;
  const maxReservationsAllowed =
    activeSubscription?.maxReservationsAllowed ??
    activePlan?.maxReservationsAllowed ??
    maxBooksAllowed;
  const maxCopiesPerBook =
    activeSubscription?.maxCopiesPerBook ?? activePlan?.maxCopiesPerBook ?? 1;

  const membershipAside = (
    <GlassCard className="p-6">
      <div className="flex items-center gap-3">
        <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 shadow-lg">
          <CardMembership fontSize="small" />
        </span>
        <p className="text-[11px] font-bold uppercase tracking-wider text-indigo-200">
          Current membership
        </p>
      </div>
      <p style={SERIF} className="mt-4 text-4xl font-bold leading-tight">
        {loading ? "Loading…" : activePlanName}
      </p>
      <p className="mt-2 text-sm text-slate-300">
        {activeSubscription
          ? `Valid until ${activeEndDate}`
          : "Pick a plan below to start borrowing."}
      </p>
      <p className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-emerald-400/15 px-3 py-1 text-xs font-bold text-emerald-100 ring-1 ring-emerald-300/30">
        <CheckCircle sx={{ fontSize: 16 }} />
        No checkout required
      </p>
    </GlassCard>
  );

  return (
    <PageShell>
      <PageHero
        badge="Membership"
        badgeIcon={<AutoStories sx={{ fontSize: 18 }} />}
        title="Choose your reading plan."
        accent="Switch whenever you like."
        subtitle="Changes are saved to your account immediately and no payment is collected."
        aside={membershipAside}
      />

      <PaperSheet>
        {error && (
          <Alert severity="error" sx={{ mb: 3, borderRadius: 3 }}>
            {error}
          </Alert>
        )}
        {notice && (
          <Alert severity="success" sx={{ mb: 3, borderRadius: 3 }}>
            {notice}
          </Alert>
        )}

        {/* Current membership */}
        <section className="mb-14 grid grid-cols-1 gap-4 md:grid-cols-3 lg:gap-6">
          <StatTile
            label="Current plan"
            value={activePlanName}
            icon={<CardMembership />}
            tone="from-indigo-500 to-blue-500"
          />
          <StatTile
            label="Membership valid until"
            value={activeEndDate}
            icon={<CalendarMonth />}
            tone="from-purple-500 to-fuchsia-500"
          />
          <StatTile
            label="Plan limits"
            value={
              maxReservationsAllowed
                ? `${maxReservationsAllowed} reservations`
                : "Choose a plan"
            }
            sub={`${maxBooksAllowed || 0} active loans, ${maxCopiesPerBook || 0} copies per title`}
            icon={<MenuBook />}
            tone="from-emerald-600 to-amber-600"
          />
        </section>

        <SectionHeading
          eyebrow="Available plans"
          title="Find the plan that fits your shelf"
          text="Select a plan to activate it or switch your current membership. Plans switch without payment."
        />

        {loading ? (
          <div
            className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3"
            aria-label="Loading your membership"
          >
            {Array.from({ length: 3 }).map((_, i) => (
              <SkeletonPlan key={i} />
            ))}
          </div>
        ) : plans.length === 0 ? (
          <div className="rounded-3xl bg-white px-6 py-16 text-center ring-1 ring-slate-100">
            <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-500 to-purple-600 text-white shadow-lg">
              <Payments />
            </span>
            <h2
              style={SERIF}
              className="mt-5 text-2xl font-bold text-slate-900"
            >
              No membership plans are available
            </h2>
            <p className="mt-2 text-sm text-slate-500">
              Please check again later or contact the library.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 pt-3 md:grid-cols-2 xl:grid-cols-3 lg:gap-6">
            {plans.map((plan) => {
              const isActive = activeSubscription?.planId === plan.id;
              const isSelecting = selectingPlanId === plan.id;
              const dark = Boolean(plan.isFeatured);
              const features = [
                `Reserve up to ${plan.maxReservationsAllowed ?? plan.maxBooksAllowed} copies at a time`,
                `Keep up to ${plan.maxBooksAllowed} active loan copies`,
                `Reserve or borrow up to ${plan.maxCopiesPerBook ?? 1} copies of one title`,
                `Keep each book for up to ${plan.maxDaysPerBook} days`,
                `${plan.durationDays}-day membership`,
              ];

              return (
                <article
                  key={plan.id}
                  className={`group relative flex flex-col overflow-hidden rounded-3xl p-5 transition duration-300 hover:-translate-y-1 sm:p-6 ${
                    dark
                      ? "bg-gradient-to-br from-indigo-950 via-indigo-900 to-purple-900 text-white shadow-2xl"
                      : "bg-white shadow-sm ring-1 ring-slate-100 hover:shadow-2xl hover:shadow-indigo-100"
                  } ${
                    isActive
                      ? "border-2 border-[#2f7d52] ring-2 ring-[#2f7d52]"
                      : ""
                  }`}
                >
                  {dark ? (
                    <>
                      <div
                        aria-hidden
                        className="absolute -left-16 -top-16 h-56 w-56 rounded-full bg-indigo-400/30 blur-3xl"
                      />
                      <div
                        aria-hidden
                        className="absolute -bottom-20 -right-10 h-64 w-64 rounded-full bg-purple-400/30 blur-3xl"
                      />
                    </>
                  ) : (
                    <div
                      aria-hidden
                      className="absolute -right-16 -top-16 h-40 w-40 rounded-full bg-gradient-to-br from-indigo-100 to-purple-100 opacity-0 blur-2xl transition-opacity duration-500 group-hover:opacity-100"
                    />
                  )}

                  {plan.isFeatured && (
                    <span className="absolute right-5 top-5 rounded-full bg-gradient-to-r from-amber-200 to-amber-400 px-3 py-1 text-xs font-extrabold text-indigo-950 shadow">
                      {plan.badgeText || "Popular"}
                    </span>
                  )}

                  <div className="relative flex flex-1 flex-col">
                    <div className="mb-4 flex items-center justify-between">
                      <span
                        className={`flex h-12 w-12 items-center justify-center rounded-2xl shadow-lg transition-transform duration-300 group-hover:-rotate-6 group-hover:scale-110 ${
                          dark
                            ? "bg-white/10 text-white ring-1 ring-white/20"
                            : "bg-gradient-to-br from-indigo-500 to-purple-600 text-white"
                        }`}
                      >
                        <MenuBook />
                      </span>
                      {isActive && !plan.isFeatured && (
                        <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700 ring-1 ring-emerald-100">
                          Current plan
                        </span>
                      )}
                    </div>

                    <h3 style={SERIF} className="text-2xl font-bold">
                      {plan.name}
                    </h3>
                    {isActive && plan.isFeatured && (
                      <span className="mt-2 w-fit rounded-full bg-emerald-400/20 px-3 py-1 text-xs font-bold text-emerald-100 ring-1 ring-emerald-300/30">
                        Current plan
                      </span>
                    )}
                    <p
                      className={`mt-1.5 min-h-12 text-sm leading-6 ${
                        dark ? "text-slate-300" : "text-slate-500"
                      }`}
                    >
                      {plan.description || "A flexible plan for your reading."}
                    </p>

                    <div
                      className={`my-4 rounded-2xl p-4 ${
                        dark
                          ? "bg-white/10 ring-1 ring-white/15 backdrop-blur"
                          : "bg-slate-50 ring-1 ring-slate-100"
                      }`}
                    >
                      <p
                        className={`text-xs font-semibold ${
                          dark ? "text-indigo-200" : "text-slate-500"
                        }`}
                      >
                        Membership fee
                      </p>
                      <p
                        style={SERIF}
                        className="mt-0.5 text-3xl font-bold leading-tight"
                      >
                        {plan.price > 0
                          ? formatEgyptianCurrency(plan.price)
                          : "No fee"}
                      </p>
                      <p
                        className={`mt-1 text-xs font-medium ${
                          dark ? "text-emerald-200" : "text-emerald-700"
                        }`}
                      >
                        Not charged. Plan changes activate immediately.
                      </p>
                    </div>

                    <ul className="mb-6 flex-1 space-y-2.5">
                      {features.map((feature) => (
                        <li
                          key={feature}
                          className={`flex items-start gap-2 text-sm ${
                            dark ? "text-slate-200" : "text-slate-700"
                          }`}
                        >
                          <CheckCircle
                            sx={{
                              mt: "1px",
                              fontSize: 18,
                              color: dark ? "#6ee7b7" : "#6366f1",
                              flexShrink: 0,
                            }}
                          />
                          {feature}
                        </li>
                      ))}
                    </ul>

                    <button
                      type="button"
                      onClick={() => choosePlan(plan)}
                      disabled={isActive || selectingPlanId !== null}
                      aria-pressed={isActive}
                      className={`w-full rounded-full py-3 text-sm font-bold transition ${
                        isActive
                          ? "cursor-default bg-[#2f7d52] text-white shadow-lg shadow-[#2f7d52]/25 ring-1 ring-[#2f7d52]"
                          : dark
                            ? "bg-white text-indigo-700 shadow-xl hover:-translate-y-0.5 hover:bg-indigo-50 disabled:cursor-wait disabled:opacity-60"
                            : "bg-gradient-to-r from-indigo-500 to-purple-600 text-white shadow-lg shadow-indigo-900/30 hover:-translate-y-0.5 hover:shadow-purple-900/40 disabled:cursor-wait disabled:opacity-60"
                      }`}
                    >
                      {isSelecting
                        ? "Saving membership..."
                        : isActive
                          ? "Current plan"
                          : activeSubscription
                            ? `Switch to ${plan.name}`
                            : `Activate ${plan.name}`}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </PaperSheet>
    </PageShell>
  );
};

export default Subscription;
