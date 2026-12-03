import React from "react";
import { useNavigate, useParams, useSearchParams } from "react-router";
import { Alert, Button } from "@mui/material";
import { apiRequest, getApiErrorMessage } from "../../api/client";

const RETURN_TO_STORAGE_KEY = "shelfstack-subscription-return-to";

const PaymentSuccess = () => {
  const { paymentId } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const razorpayPaymentId = searchParams.get("razorpay_payment_id");
  const [status, setStatus] = React.useState(() =>
    razorpayPaymentId ? "verifying" : "failed",
  );
  const [error, setError] = React.useState(() =>
    razorpayPaymentId ? "" : "The payment provider did not return a payment ID.",
  );

  React.useEffect(() => {
    let active = true;
    if (!razorpayPaymentId) {
      return () => {
        active = false;
      };
    }

    apiRequest("/api/payments/verify", {
      method: "POST",
      body: { razorpayPaymentId },
    })
      .then((payment) => {
        if (
          String(payment?.id) !== String(paymentId) ||
          payment?.status !== "SUCCESS"
        ) {
          throw new Error("The payment could not be verified.");
        }
        if (active) setStatus("success");
      })
      .catch((requestError) => {
        if (active) {
          setStatus("failed");
          setError(
            getApiErrorMessage(requestError, "Could not verify this payment."),
          );
        }
      });

    return () => {
      active = false;
    };
  }, [paymentId, razorpayPaymentId]);

  const continueToLibrary = () => {
    const returnTo =
      localStorage.getItem(RETURN_TO_STORAGE_KEY) || "/subscriptions";
    localStorage.removeItem(RETURN_TO_STORAGE_KEY);
    navigate(returnTo, { replace: true });
  };

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 p-6">
      <section className="w-full max-w-lg rounded-2xl bg-white p-8 text-center shadow-lg">
        <h1 className="text-2xl font-bold text-gray-900">
          {status === "verifying"
            ? "Verifying your payment"
            : status === "success"
              ? "Payment successful"
              : "Payment verification failed"}
        </h1>
        <p className="mt-3 text-gray-600">
          {status === "verifying"
            ? "Please wait while ShelfStack confirms your membership."
            : status === "success"
              ? "Your membership is active. Continue to your book or subscription page."
              : "Your membership has not been activated."}
        </p>
        {error && (
          <Alert severity="error" sx={{ mt: 3, textAlign: "left" }}>
            {error}
          </Alert>
        )}
        {status !== "verifying" && (
          <Button
            variant="contained"
            onClick={continueToLibrary}
            sx={{ mt: 3, textTransform: "none", fontWeight: 700 }}
          >
            Continue
          </Button>
        )}
      </section>
    </main>
  );
};

export default PaymentSuccess;
