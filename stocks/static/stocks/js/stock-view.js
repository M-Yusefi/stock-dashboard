// HTML van de analysepagina. Vereist format.js en news.js.

// Keuzeknoppen onder de grafiek: [waarde voor de API, tekst op de knop].
const PERIODS = [
  ["5d", "5d"], ["1mo", "1m"], ["2mo", "2m"], ["3mo", "3m"], ["6mo", "6m"],
  ["1y", "1y"], ["2y", "2y"], ["5y", "5y"], ["10y", "10y"], ["ytd", "YTD"], ["max", "Max"]
];

/**
 * Maakt de HTML van één cijfertegel. `detailPlacement` bepaalt waar de extra
 * informatie staat: onder de waarde, bij het label of naast het bedrag.
 */
function card(label, amount, detail = "", variant = "", detailPlacement = "below") {
  const inlineLabel = detailPlacement === "label";
  const inlineAmount = detailPlacement === "amount";

  const detailMarkup = detail
    ? detailPlacement === "below"
      ? `<p>${esc(detail)}</p>`
      : `<span class="${inlineLabel ? "stat-date" : "stat-inline-detail"}">${esc(detail)}</span>`
    : "";

  return `<article class="stock-card ${variant}${inlineLabel ? " has-label-detail" : ""}${inlineAmount ? " has-amount-detail" : ""}">
    <span class="stat-label">${esc(label)}${inlineLabel ? detailMarkup : ""}</span>
    <h3>${esc(orNA(amount))}${inlineAmount ? detailMarkup : ""}</h3>
    ${detailPlacement === "below" ? detailMarkup : ""}
  </article>`;
}

/** Maakt een tegel voor elk item in de lijst en plakt de HTML aan elkaar. */
function cardGrid(items) {
  return items.map(item => card(...item)).join("");
}

/** Maakt het bedrijfsprofiel; een lange omschrijving wordt ingekort en is uit te klappen. */
function companyProfile(company, ticker, marketCap) {
  const website = externalUrl(company.website);
  const description = String(orNA(company.description));

  const details = [
    ["Ticker", company.symbol || ticker],
    ["Sector", company.sector],
    ["Industry", company.industry],
    ["Currency", company.currency],
    ["Market cap", formatNumber(marketCap, 0)],
    ["Employees", formatNumber(company.employees, 0)],
    ["Website", website
      ? `<a href="${esc(website)}" target="_blank" rel="noopener noreferrer">${esc(company.website)}</a>`
      : orNA(company.website)]
  ];

  return `<section class="company-information stock-panel" aria-label="Company information">
    <h3 id="company-profile">Company Profile</h3>
    <div>
      <h3>${esc(orNA(company.name))}</h3>

      <dl class="company-profile">
        ${details.map(([label, amount]) => `<div>
          <dt>${esc(label)}</dt>
          <dd>${label === "Website" ? amount : esc(orNA(amount))}</dd>
        </div>`).join("")}
      </dl>

      <p class="company-description">${esc(description.length > 220 ? `${description.slice(0, 217).trimEnd()}...` : description)}</p>

      ${description.length > 220 ? `<details class="company-description-details">
        <summary>Read full company description</summary>
        <p>${esc(description)}</p>
      </details>` : ""}
    </div>
  </section>`;
}

/** Maakt de uitklapbare koerstabel, nieuwste dag bovenaan, met stijging en daling gekleurd. */
function historyTable(history, analysis, code) {
  const rows = history.map((record, index) => ({ record, index }))
    .reverse()
    .map(({ record, index }) => {
      const change = Number(analysis.daily_absolute_changes[index]);
      const className = change > 0 ? "price-up" : change < 0 ? "price-down" : "";

      return `<tr>
        <td>${esc(formatDate(record.date))}</td>
        <td>${esc(formatCurrency(record.open, code))}</td>
        <td>${esc(formatCurrency(record.high, code))}</td>
        <td>${esc(formatCurrency(record.low, code))}</td>
        <td>${esc(formatCurrency(record.close, code))}</td>
        <td>${esc(formatCurrency(record.adjusted_close, code))}</td>
        <td>${esc(formatNumber(record.volume, 0))}</td>
        <td class="${className}">${esc(formatCurrency(analysis.daily_absolute_changes[index], code))}</td>
        <td class="${className}">${esc(formatNumber(analysis.daily_percentage_changes[index], 4))}%</td>
        <td>${esc(formatNumber(record.dividends))}</td>
        <td>${esc(formatNumber(record.stock_splits))}</td>
      </tr>`;
    })
    .join("");

  return `<details class="history-details">
    <summary>Show all ${history.length} trading days</summary>
    <div class="history-table-container">
      <table class="history-table">
        <thead><tr>
          <th>Date</th><th>Open</th><th>High</th><th>Low</th><th>Close</th>
          <th>Adjusted close</th><th>Volume</th><th>Daily change</th>
          <th>Daily change %</th><th>Dividends</th><th>Stock splits</th>
        </tr></thead>
        <tbody>${rows}</tbody>
      </table>
    </div>
  </details>`;
}

/** Maakt de periodeknoppen en markeert de gekozen periode. */
function periodButtons(selected) {
  return `<div class="periode-buttons" aria-label="Historical period">
    ${PERIODS.map(([period, label]) => `
      <button type="button"
        class="periode-button${selected === period ? " active" : ""}"
        data-period="${period}"
        aria-pressed="${selected === period}">
        ${esc(label)}
      </button>
    `).join("")}
  </div>`;
}

/** Maakt de kop met naam, koers, dagverandering, pre-marketkoers en beursstatus. */
function stockHeader(ticker, company, quote, code) {
  const change = Number(quote.change);
  const hasMarketChange = quote.change !== null
    && quote.change !== undefined
    && Number.isFinite(change);
  const changeClass = change < 0 ? "stock-price-down" : "stock-price-up";
  const sign = change > 0 ? "+" : "";
  const changeText = quote.change == null
    ? ""
    : `${sign}${formatCurrency(quote.change, code)} (${sign}${formatNumber(quote.change_percent, 4)}%)`;
  const preMarketPrice = quote.pre_market_price;
  const hasPreMarketPrice = !isMissing(preMarketPrice)
    && Number.isFinite(Number(preMarketPrice));
  const regularMarketPrice = Number(quote.price);
  const hasRegularMarketPrice = !isMissing(quote.price)
    && Number.isFinite(regularMarketPrice)
    && regularMarketPrice !== 0;
  const preMarketChangePercent = hasPreMarketPrice && hasRegularMarketPrice
    ? (Number(preMarketPrice) - regularMarketPrice) / regularMarketPrice * 100
    : null;
  const preMarketClass = hasRegularMarketPrice && Number(preMarketPrice) >= regularMarketPrice
    ? "stock-price-up"
    : "stock-price-down";
  const preMarketPriceMarkup = hasPreMarketPrice
    ? `<span class="pre-market-quote ${preMarketClass}">Pre-market: ${esc(formatCurrency(preMarketPrice, code))}${preMarketChangePercent === null
      ? ""
      : ` (${preMarketChangePercent > 0 ? "+" : ""}${formatNumber(preMarketChangePercent, 2)}%)`}</span>`
    : "";
  const marketState = String(quote.market_state ?? "").trim();
  const marketIsOpen = ["REGULAR", "OPEN"].includes(marketState.toUpperCase());
  const marketStatusClass = marketIsOpen ? "market-status-open" : "market-status-closed";
  const marketStatusText = marketState || "N/V";

  return `<header class="stock-header">
        <div class="header-left">
          <div class="stock-identity">
            <span class="stock-label">${esc(ticker)}</span>
            <h1 class="company-name">${esc(orNA(company.name))}</h1>
          </div>
          <div class="stock-quote-summary">
            <strong class="stock-current-price">${esc(formatCurrency(quote.price, code))}</strong>
            <span class="stock-daily-change ${hasMarketChange ? changeClass : ""}">${changeText ? esc(changeText) : "Market quote details unavailable"}</span>
            ${preMarketPriceMarkup}
          </div>
        </div>

        <div class="header-right">
          <span class="market-status ${marketStatusClass}">
            <span class="market-status-dot" aria-hidden="true"></span>${esc(marketStatusText)}
          </span>
        </div>
      </header>`;
}

/** Zet alle onderdelen samen tot de HTML van de analysepagina van één aandeel. */
function stockView({ ticker, period, company, quote, history, news, analysis, lastDay, code }) {
  const quoteStatistics = [
    ["Previous close", formatCurrency(quote.previous_close, code)],
    ["Trading volume", formatNumber(quote.volume, 0)],
    ["Average volume", formatNumber(quote.average_volume, 0)],
    ["52-week range", `${formatCurrency(quote.fifty_two_week_low, code)} – ${formatCurrency(quote.fifty_two_week_high, code)}`]
  ];

  const historyCards = [
    ["Highest close price", formatCurrency(analysis.highest_close_price, code), formatDate(analysis.highest_close_date), "", "label"],
    ["Lowest close price", formatCurrency(analysis.lowest_close_price, code), formatDate(analysis.lowest_close_date), "", "label"],
    ["Highest intraday price", formatCurrency(analysis.highest_price, code)],
    ["Lowest intraday price", formatCurrency(analysis.lowest_price, code)],
    ["Average close price", formatCurrency(analysis.average_close_price, code)],
    ["Average daily range", formatCurrency(analysis.average_daily_range, code)],
    ["Average volume", formatNumber(analysis.average_volume, 0)],
    ["Highest volume", formatNumber(analysis.highest_volume, 0)],
    ["Lowest volume", formatNumber(analysis.lowest_volume, 0)]
  ];

  const dayCards = [
    ["Trading date", formatDate(lastDay.trading_date)],
    ["Opening price", formatCurrency(lastDay.open_price, code)],
    ["Closing price", formatCurrency(lastDay.close_price, code)],
    ["Average daily price", formatCurrency(lastDay.average_daily_price, code)],
    ["Trading volume", formatNumber(lastDay.volume, 0)],
    ["Vs. historical average", formatCurrency(Math.abs(Number(lastDay.price_difference)), code),
      lastDay.below_historical_average ? "Below" : "At or above",
      lastDay.below_historical_average ? "red" : "green", "amount"]
  ];

  return `<section class="stock-analysis">
      ${stockHeader(ticker, company, quote, code)}
      <div class="chart-market-overview">
        <div class="chart-column">
          <div class="stock-chart-container stock-panel">
            <div class="chart-heading">
              <h2>Price history</h2>
              <div class="chart-legend" role="group" aria-label="Chart legend">
                <span><i class="chart-legend-mark closing"></i>Closing price</span>
                <span><i class="chart-legend-mark average"></i>Historical average</span>
              </div>
            </div>
            <div class="chart-canvas">
              <canvas id="myChart" role="img" aria-label="Historical closing prices"></canvas>
            </div>
            ${periodButtons(period)}
          </div>
        </div>

        <section class="market-section stock-panel">
          <h3>Market snapshot</h3>
          <dl class="market-stat-list">
            ${quoteStatistics.map(([label, amount]) => `<div>
              <dt>${esc(label)}</dt>
              <dd>${esc(amount)}</dd>
            </div>`).join("")}
          </dl>
        </section>
      </div>

      <div class="analysis-row">
        <section class="analysis-column stock-panel">
          <h3>Historical analysis</h3>
          <div class="stock-statistics">
            ${cardGrid(historyCards)}
          </div>
        </section>

        <section class="analysis-column stock-panel">
          <h3>Last trading day</h3>
          <div class="stock-statistics">
            ${cardGrid(dayCards)}
          </div>
        </section>
      </div>

      <div class="secondary-overview">
        <div class="historical-data stock-panel">
          <section class="stock-data-section"><h3>Historical data</h3>${historyTable(history, analysis, code)}</section>
        </div>
        ${companyProfile(company, ticker, quote.market_cap)}
      </div>

      <section class="stock-data-section stock-panel">
        <h3>News timeline <span class="news-count">${news.length}</span></h3>
        ${renderNewsTimeline(news)}
      </section>
    </section>`;
}
