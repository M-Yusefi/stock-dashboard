"""Service voor de startpagina: de marktkaarten."""

import yfinance as yf

# Marktkaarten op de startpagina. De template en de API gebruiken allebei deze lijst.
MARKETS = (
    {"id": "sp500", "name": "S&P 500", "ticker": "^GSPC"},
    {"id": "nasdaq", "name": "Nasdaq", "ticker": "^IXIC"},
    {"id": "gold", "name": "Gold", "ticker": "GC=F"},
    {"id": "bitcoin", "name": "Bitcoin", "ticker": "BTC-USD"},
    {"id": "ethereum", "name": "Ethereum", "ticker": "ETH-USD"},
    {"id": "crude-oil", "name": "Crude Oil", "ticker": "CL=F"},
)
MARKET_SYMBOLS = {market["ticker"] for market in MARKETS}


def get_market_index_data(ticker):
    """Haalt bij Yahoo Finance de gegevens voor één marktkaart op:
    koers, verandering in procenten, grafiek van een maand en vier nieuwsberichten.
    """
    index = yf.Ticker(ticker)

    info = index.info
    history = index.history(period="1mo", interval="1d", auto_adjust=False)
    news = index.news[:4]

    price = info.get("regularMarketPrice") or info.get("previousClose")
    previous_close = info.get("regularMarketPreviousClose") or info.get("previousClose")
    change_percent = info.get("regularMarketChangePercent")

    if change_percent is None and price is not None and previous_close:
        change_percent = ((price - previous_close) / previous_close) * 100

    chart = []
    if not history.empty:
        chart = [{"close": close} for close in history["Close"].tolist()]

    return {
        "symbol": ticker,
        "name": info.get("shortName"),
        "price": price,
        "change_percent": change_percent,
        "chart": chart,
        "news": news,
    }
