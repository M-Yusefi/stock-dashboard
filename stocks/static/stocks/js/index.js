// De markten staan in services/index.py; de template zet ze als marktkaarten op de pagina.
const markets = Array.from(document.querySelectorAll(".market-card"), card => ({
  id: card.dataset.market,
  ticker: card.dataset.ticker
}));

const searchForm = document.getElementById("ticker-search-form");
const hasTickerQuery = new URLSearchParams(window.location.search).has("ticker");
const marketNewsContainer = document.getElementById("market-news-content");
const marketNewsCount = document.getElementById("market-news-count");
const marketNewsByMarket = new Map();
let marketRefreshInterval;

/** Zet een API-waarde om naar een getal; een ontbrekende waarde wordt NaN. */
function toNumber(value) {
  if (value === null || value === undefined || value === "") return NaN;

  return Number(value);
}

/** Zet de eerste vier nieuwsberichten van Yahoo om naar het formaat van de nieuwskaarten. */
function normalizeMarketNews(articles) {
  if (!Array.isArray(articles)) return [];

  return articles.slice(0, 4).map(article => {
    const content = article?.content || article || {};
    const provider = content.provider;
    const thumbnail = content.thumbnail || {};
    const destination = content.clickThroughUrl || content.canonicalUrl || {};
    const tickers = content.finance?.stockTickers;

    return {
      title: content.title,
      summary: content.summary || content.description,
      published_at: content.pubDate,
      url: destination.url || article?.link || article?.url,
      provider: typeof provider === "string" ? provider : provider?.displayName,
      thumbnail: thumbnail.originalUrl || thumbnail.resolutions?.[0]?.url,
      tickers: Array.isArray(tickers)
        ? tickers.map(item => item.symbol).filter(Boolean)
        : []
    };
  });
}

/** Voegt het nieuws van alle markten samen, haalt dubbele artikelen weg en toont het. */
function renderMarketNews() {
  if (!marketNewsContainer) return;

  const allNews = markets.flatMap(market => marketNewsByMarket.get(market.id) || []);
  // Meerdere markten kunnen hetzelfde artikel teruggeven; toon elk artikel één keer.
  const news = [...new Map(allNews.map(article => [article.title || article.url, article])).values()];

  if (marketNewsCount) marketNewsCount.textContent = String(news.length);
  marketNewsContainer.innerHTML = marketNewsByMarket.size
    ? renderNewsTimeline(news, "No recent market news found.")
    : '<p class="empty-state">Loading latest market news...</p>';
}

/** Tekent de kleine lijngrafiek van een marktkaart als SVG, met een gekleurd vlak eronder. */
function drawIndexChart(chart, chartData, trendClass) {
  if (!chart) return;

  const closes = chartData
    .map(item => toNumber(item.close))
    .filter(Number.isFinite);

  if (!closes.length) return;

  const width = 520;
  const height = 170;
  const padding = 8;
  const min = Math.min(...closes);
  const max = Math.max(...closes);
  const range = max - min || 1;
  const points = closes.map((close, index) => {
    const x = padding
      + (index / Math.max(closes.length - 1, 1)) * (width - padding * 2);
    const y = padding + ((max - close) / range) * (height - padding * 2);

    return [x, y];
  });
  const line = points.map((point, index) =>
    `${index === 0 ? "M" : "L"} ${point[0].toFixed(1)} ${point[1].toFixed(1)}`
  ).join(" ");
  const area = `${line} L ${width - padding} ${height} L ${padding} ${height} Z`;

  chart.innerHTML = `<path class="market-chart-area ${trendClass}" d="${area}"></path>
    <path class="market-chart-line ${trendClass}" d="${line}"></path>`;
}

/**
 * Haalt de gegevens van één markt op en werkt prijs, verandering, grafiek en nieuws bij.
 * Bij een fout toont de kaart dat er geen gegevens zijn.
 */
async function loadMarketIndex(market) {
  const priceElement = document.getElementById(`market-${market.id}-price`);
  const changeElement = document.getElementById(`market-${market.id}-change`);
  const chartElement = document.getElementById(`market-${market.id}-chart`);

  if (!priceElement || !changeElement || !chartElement) return;

  try {
    const url = `${marketIndexUrl}?ticker=${encodeURIComponent(market.ticker)}`;
    const response = await fetch(url);
    const data = await response.json();

    if (!response.ok) throw new Error(data.error || "Could not load market data.");
    if (!priceElement.isConnected) return;

    marketNewsByMarket.set(market.id, normalizeMarketNews(data.news));
    renderMarketNews();

    const price = toNumber(data.price);
    const changePercent = toNumber(data.change_percent);
    const trendClass = changePercent > 0
      ? "positive"
      : changePercent < 0
        ? "negative"
        : "";

    priceElement.textContent = Number.isFinite(price)
      ? price.toFixed(2)
      : "N/A";
    changeElement.textContent = Number.isFinite(changePercent)
      ? `${changePercent >= 0 ? "+" : ""}${changePercent.toFixed(2)}%`
      : "Change unavailable";
    changeElement.className = `market-card-change ${trendClass}`;
    drawIndexChart(chartElement, Array.isArray(data.chart) ? data.chart : [], trendClass);
  } catch (error) {
    if (!priceElement.isConnected) return;

    console.error(`Unable to load ${market.id} market data:`, error);
    marketNewsByMarket.set(market.id, []);
    renderMarketNews();
    priceElement.textContent = "Unavailable";
    changeElement.textContent = "Live data unavailable";
    changeElement.className = "market-card-change unavailable";
  }
}


/** Laadt alle marktkaarten tegelijk; dit gebeurt ook bij elke verversing. */
function loadMarketOverview() {
  markets.forEach(loadMarketIndex);
}

// Stopt het verversen zodra de gebruiker een aandeel zoekt.
searchForm?.addEventListener(
  "submit",
  () => {
    clearInterval(marketRefreshInterval);
  },
  { once: true }
);

if (!hasTickerQuery) {
  loadMarketOverview();
  marketRefreshInterval = setInterval(loadMarketOverview, 60000);
}
