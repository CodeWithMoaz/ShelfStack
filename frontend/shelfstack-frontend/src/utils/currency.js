const egyptianCurrencyFormatter = new Intl.NumberFormat("en-EG", {
  style: "currency",
  currency: "EGP",
});

export const formatEgyptianCurrency = (amount) =>
  egyptianCurrencyFormatter.format(Number(amount));
