const formatoMoneda = new Intl.NumberFormat("es-MX", { style: "currency", currency: "MXN" });

export const moneda = (n) => formatoMoneda.format(Number(n) || 0);

export const fechaCorta = (f) =>
  new Date(f).toLocaleDateString("es-MX", { day: "2-digit", month: "short", year: "numeric" });

export const fechaHora = (f) =>
  new Date(f).toLocaleString("es-MX", { dateStyle: "medium", timeStyle: "short" });