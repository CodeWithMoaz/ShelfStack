import React from "react";
import { Button } from "@mui/material";
import { useNavigate } from "react-router";
import CurrentLoanCard from "./CurrentLoanCard";

const CurrentLoans = ({ loans = [] }) => {
  const navigate = useNavigate();

  return (
    <section className="p-5 sm:p-7">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h3 className="text-2xl font-extrabold text-gray-900">
            Books you’re currently reading
          </h3>
          <p className="mt-1 text-sm text-gray-500">
            Active loans and overdue books from your account.
          </p>
        </div>
        {loans.length > 0 && (
          <Button
            onClick={() => navigate("/my-loans")}
            sx={{ textTransform: "none", fontWeight: 700 }}
          >
            View all loans
          </Button>
        )}
      </div>

      {loans.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-indigo-200 bg-indigo-50/50 px-5 py-12 text-center">
          <p className="text-lg font-bold text-gray-800">Your shelf is clear</p>
          <p className="mt-2 text-sm text-gray-600">
            Check out a book and it will appear here.
          </p>
          <Button
            variant="contained"
            onClick={() => navigate("/books")}
            sx={{
              mt: 2.5,
              borderRadius: 2,
              textTransform: "none",
              fontWeight: 700,
              background: "linear-gradient(135deg, #356348 0%, #b76c3e 100%)",
            }}
          >
            Browse books
          </Button>
        </div>
      ) : (
        <div className="space-y-3">
          {loans.map((loan) => (
            <CurrentLoanCard key={loan.id} loan={loan} />
          ))}
        </div>
      )}
    </section>
  );
};

export default CurrentLoans;
