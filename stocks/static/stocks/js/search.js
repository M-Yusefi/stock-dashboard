// Zoekveld en het ophalen van een aandeel. Vereist format.js, stock-view.js en price-chart.js.

const form = document.getElementById("ticker-search-form");
const input = document.getElementById("ticker-input");
const suggestions = document.getElementById("ticker-suggestions");
const results = document.getElementById("res_container");

let tickers = [];
let selectedPeriod = "1mo";

/** Haalt eenmalig alle tickers op en bewaart ze voor de suggesties. */
async function loadTickers() {
  try {
    const response = await fetch(tickerSuggestionsUrl);

    if (!response.ok) throw new Error("Could not load ticker suggestions.");

    const data = await response.json();

    tickers = Array.isArray(data.tickers) ? data.tickers : [];
  } catch (error) {
    console.error(error);
  }
}

/**
 * Toont hoogstens tien suggesties waarvan het symbool begint met, of de naam
 * voorkomt in, de getypte tekst.
 */
function updateSuggestions() {
  const query = input.value.trim().toUpperCase();

  suggestions.replaceChildren();

  if (!query) return;

  tickers
    .filter(stock =>
      stock.symbol.startsWith(query) ||
      String(stock.name).toUpperCase().includes(query)
    )
    .slice(0, 10)
    .forEach(stock => {
      const option = document.createElement("option");
      option.value = stock.symbol;
      option.label = `${stock.symbol} - ${stock.name} - ${stock.sector} - ${stock.country}`;
      suggestions.appendChild(option);
    });
}

/**
 * Haalt het getypte aandeel op voor de gekozen periode en toont de analysepagina.
 * Bij een fout komt er een foutmelding in beeld.
 */
async function searchTicker(period = selectedPeriod) {
  const ticker = input.value.trim().toUpperCase();

  if (!ticker) return;

  results.classList.remove("dashboard-home", "market-overview");
  results.classList.add("search-results");

  try {
    selectedPeriod = period;

    const response = await fetch(
      `${searchStockUrl}?ticker=${encodeURIComponent(ticker)}&period=${encodeURIComponent(period)}`
    );

    const data = await response.json();

    if (!response.ok) throw new Error(data.message || `Stock search failed (${response.status})`);

    if (!data.historical_analysis || !data.last_trading_day) {
      throw new Error(data.message || "Stock analysis data is incomplete.");
    }

    const company = data.company || {};
    const quote = data.quote || {};
    const history = Array.isArray(data.history) ? data.history : [];
    const news = Array.isArray(data.news) ? data.news : [];
    const analysis = data.historical_analysis;
    const lastDay = data.last_trading_day;
    const code = company.currency || "USD";

    results.innerHTML = stockView({ ticker, period, company, quote, history, news, analysis, lastDay, code });
    drawPriceChart(history, analysis, code);

    results.querySelectorAll(".periode-button").forEach(button => {
      button.addEventListener("click", () => {
        searchTicker(button.dataset.period);
      });
    });
  } catch (error) {
    console.error(error);
    results.innerHTML = `<div class="stock-error" role="alert">
      <h2>Could not load stock data</h2>
      <p>${esc(error.message)}</p>
    </div>`;
  }
}

loadTickers();

input?.addEventListener("input", updateSuggestions);

form?.addEventListener("submit", event => {
  event.preventDefault();
  const ticker = input.value.trim().toUpperCase();

  if (ticker) {
    history.replaceState(null, "", `${window.location.pathname}?ticker=${encodeURIComponent(ticker)}`);
  }

  searchTicker(selectedPeriod);
});

const initialTicker = new URLSearchParams(window.location.search).get("ticker");

if (initialTicker && input) {
  input.value = initialTicker.toUpperCase();
  searchTicker(selectedPeriod);
}
