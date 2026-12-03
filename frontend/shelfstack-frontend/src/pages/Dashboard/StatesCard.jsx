import { Card, CardContent } from "@mui/material";
import React from "react";

const StatesCard = ({ bgColor, icon, value, title, subtitle, textColor }) => {
  return (
    <Card
      sx={{
        height: "100%",
        borderRadius: 3,
        border: "1px solid rgba(226,232,240,.85)",
        boxShadow: "0 8px 24px rgba(15,23,42,.06)",
        transition: "transform .2s ease, box-shadow .2s ease",
        "&:hover": {
          transform: "translateY(-3px)",
          boxShadow: "0 14px 30px rgba(15,23,42,.1)",
        },
      }}
    >
      <CardContent sx={{ p: 2.5 }}>
        <div className="mb-5 flex items-start justify-between gap-3">
          <div className={`rounded-2xl p-3 ${bgColor}`}>{icon}</div>
          <span
            className={`text-3xl font-extrabold tracking-tight ${textColor}`}
          >
            {value}
          </span>
        </div>
        <p className="font-bold text-gray-800">{title}</p>
        <p className="mt-1 text-sm leading-5 text-gray-500">{subtitle}</p>
      </CardContent>
    </Card>
  );
};

export default StatesCard;
