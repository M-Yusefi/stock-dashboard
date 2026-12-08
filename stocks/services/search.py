"""Service voor zoeken: tickersuggesties en de gegevens van een aandeel."""

import json

import yfinance as yf
from django.conf import settings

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

# Velden uit het tickerbestand die de zoeksuggesties nodig hebben.
TICKER_FIELDS = ("symbol", "name", "sector", "country", "ipoyear", "industry")


def load_ticker_data():
    """Leest het tickerbestand en houdt per aandeel alleen de velden over
    die de zoeksuggesties nodig hebben.
    """
    ticker_file = settings.BASE_DIR / "nasdaq_full_tickers.json"
    stocks = json.loads(ticker_file.read_text(encoding="utf-8"))

    return [{field: stock[field] for field in TICKER_FIELDS} for stock in stocks]


def get_stock_data(ticker, period="1mo"):
    """Haalt bij Yahoo Finance alles op voor de analysepagina:
    bedrijfsinfo, actuele koers, koershistorie en nieuws.
    """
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
    """Kiest de bedrijfsgegevens uit het antwoord van Yahoo en geeft ze vaste namen."""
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
    """Kiest de actuele koersgegevens uit het antwoord van Yahoo.
    Sommige velden hebben een reserve voor als de eerste waarde ontbreekt.
    """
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
    """Zet de koerstabel van yfinance om naar een lijst met één dict per handelsdag,
    zodat die als JSON verstuurd kan worden.
    """
    if history.empty:
        return []

    history = history.reset_index()
    history["Date"] = history["Date"].dt.strftime("%Y-%m-%d")

    return history.rename(columns=HISTORY_COLUMNS).to_dict(orient="records")


def _news_about(ticker, raw_news):
    """Houdt alleen de artikelen over die de gevraagde ticker noemen
    en zet ze om naar het formaat van de nieuwskaarten.
    """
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
