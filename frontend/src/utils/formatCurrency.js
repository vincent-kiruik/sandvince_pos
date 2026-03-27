export const formatKES = (amount) =>
  new Intl.NumberFormat("en-KE", {
    style: "currency",
    currency: "KES",
    minimumFractionDigits: 2,
  }).format(amount);

export const formatNumber = (num) => new Intl.NumberFormat("en-KE").format(num);
