"""Haalt gegevens op bij Yahoo Finance en zet ze om naar het formaat van de frontend."""

import yfinance as yf

# Kolomnamen van yfinance en de namen die de frontend gebruikt.
HISTORY_COLUMNS = {
    "Date": "date",
    "Open": "open",
    "High": "high",
    "Low": "low",
    "Close": "close",
    "Adj Close": "adjusted_close",
    "Volume": "volume",
    "Dividends": "dividends",
    "Stock Splits": "stock_splits",
}


def get_market_index_data(ticker):
    """Gegevens voor één marktkaart op de startpagina."""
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


def get_stock_data(ticker, period="1mo"):
    """Gegevens voor de analysepagina van een gezocht aandeel."""
    stock = yf.Ticker(ticker.upper())

    info = stock.info
    history = stock.history(period=period, auto_adjust=False)
    raw_news = stock.news

    return {
        "company": _company_info(info),
        "quote": _quote(info),
        "history": _history_records(history),
        "news": _news_about(ticker.upper(), raw_news),
    }


def _company_info(info):
    return {
        "symbol": info.get("symbol"),
        "name": info.get("longName") or info.get("shortName"),
        "sector": info.get("sector"),
        "industry": info.get("industry"),
        "description": info.get("longBusinessSummary"),
        "currency": info.get("currency"),
        "website": info.get("website"),
        "employees": info.get("fullTimeEmployees"),
    }


def _quote(info):
    return {
        "price": info.get("regularMarketPrice") or info.get("currentPrice"),
        "pre_market_price": info.get("preMarketPrice"),
        "previous_close": info.get("regularMarketPreviousClose") or info.get("previousClose"),
        "change": info.get("regularMarketChange"),
        "change_percent": round(info.get("regularMarketChangePercent"), 2),
        "market_state": info.get("marketState"),
        "market_cap": info.get("marketCap"),
        "volume": info.get("regularMarketVolume") or info.get("volume"),
        "average_volume": info.get("averageVolume"),
        "fifty_two_week_high": info.get("fiftyTwoWeekHigh"),
        "fifty_two_week_low": info.get("fiftyTwoWeekLow"),
    }


def _history_records(history):
    """Zet de koers-DataFrame om naar een lijst met één dict per handelsdag."""
    if history.empty:
        return []

    history = history.reset_index()
    history["Date"] = history["Date"].dt.strftime("%Y-%m-%d")

    return history.rename(columns=HISTORY_COLUMNS).to_dict(orient="records")


def _news_about(ticker, raw_news):
    """Houdt alleen de nieuwsartikelen over die de gevraagde ticker noemen."""
    news = []

    for item in raw_news:
        content = item.get("content", item)

        stock_tickers = content.get("finance", {}).get("stockTickers", [])
        mentioned_tickers = [stock_item.get("symbol") for stock_item in stock_tickers]

        if ticker not in mentioned_tickers:
            continue

        thumbnail = content.get("thumbnail") or {}
        provider = content.get("provider") or {}
        article_url = content.get("clickThroughUrl") or content.get("canonicalUrl") or {}

        news.append({
            "title": content.get("title"),
            "summary": content.get("summary"),
            "published_at": content.get("pubDate"),
            "url": article_url.get("url"),
            "provider": provider.get("displayName"),
            "thumbnail": thumbnail.get("originalUrl"),
            "tickers": mentioned_tickers,
        })

    return news
