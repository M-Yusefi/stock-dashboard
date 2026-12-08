// Opmaak- en hulpfuncties voor alle pagina-onderdelen.

/** Maakt tekens als < en " onschadelijk, zodat tekst veilig in HTML kan (tegen XSS). */
const esc = (value) => String(value ?? "").replace(/[&<>"']/g, char =>
  ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char])
);

/** Geeft true als een waarde ontbreekt: null, undefined of een lege tekst. */
const isMissing = (item) => item === null || item === undefined || item === "";

/** Geeft de waarde terug, of "N/V" wanneer die ontbreekt. */
const orNA = (item) => isMissing(item) ? "N/V" : item;

/**
 * Zet een getal om naar leesbare tekst met hoogstens `digits` decimalen.
 * Ontbreekt de waarde, dan komt er "N/V"; geen getal blijft ongewijzigd.
 */
function formatNumber(item, digits = 2) {
  if (isMissing(item)) return "N/V";

  const parsed = Number(item);

  return Number.isFinite(parsed) ? parsed.toLocaleString(undefined, { maximumFractionDigits: digits }) : String(item);
}

/** Zet een getal om naar een bedrag in de valuta `code` (standaard USD). */
function formatCurrency(item, code = "USD") {
  if (isMissing(item)) return "N/V";

  const parsed = Number(item);

  if (!Number.isFinite(parsed)) return String(item);

  return new Intl.NumberFormat(undefined, {
    style: "currency",
    currency: /^[A-Z]{3}$/.test(code) ? code : "USD",
    maximumFractionDigits: 2
  }).format(parsed);
}

/** Zet een datum om naar de notatie van de browser, eventueel met tijd. */
function formatDate(item, withTime = false) {
  if (!item) return "N/V";

  const parsed = new Date(/^\d{4}-\d{2}-\d{2}$/.test(item) ? `${item}T00:00:00` : item);

  return Number.isNaN(parsed.getTime()) ? String(item) : withTime ? parsed.toLocaleString() : parsed.toLocaleDateString();
}

/**
 * Geeft de link terug als het een geldige http(s)-link is, anders null.
 * Zo komen er geen gevaarlijke links op de pagina.
 */
function externalUrl(item) {
  try {
    const url = new URL(item);
    return url.protocol === "http:" || url.protocol === "https:" ? url.href : null;
  } catch {
    return null;
  }
}
