// Opmaak- en hulpfuncties voor alle pagina-onderdelen.

/** Maakt tekst veilig om in HTML te plaatsen. */
const esc = (value) => String(value ?? "").replace(/[&<>"']/g, char =>
  ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char])
);

/** Waar wanneer de API geen waarde heeft meegegeven. */
const isMissing = (item) => item === null || item === undefined || item === "";

/** Geeft de waarde terug, of "N/V" wanneer die ontbreekt. */
const orNA = (item) => isMissing(item) ? "N/V" : item;

/** Geeft een getal leesbaar terug, of "N/V" wanneer er geen geldige waarde is. */
function formatNumber(item, digits = 2) {
  if (isMissing(item)) return "N/V";

  const parsed = Number(item);

  return Number.isFinite(parsed) ? parsed.toLocaleString(undefined, { maximumFractionDigits: digits }) : String(item);
}

/** Formatteert een waarde als valuta met de opgegeven valuta-code. */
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

/** Zet een datum om naar een leesbare Nederlandse of lokale datumweergave. */
function formatDate(item, withTime = false) {
  if (!item) return "N/V";

  const parsed = new Date(/^\d{4}-\d{2}-\d{2}$/.test(item) ? `${item}T00:00:00` : item);

  return Number.isNaN(parsed.getTime()) ? String(item) : withTime ? parsed.toLocaleString() : parsed.toLocaleDateString();
}

/** Controleert of een link geldige HTTP(S)-URL is en geeft die terug. */
function externalUrl(item) {
  try {
    const url = new URL(item);
    return url.protocol === "http:" || url.protocol === "https:" ? url.href : null;
  } catch {
    return null;
  }
}
