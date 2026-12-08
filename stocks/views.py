import json

from django.conf import settings
from django.http import JsonResponse
from django.shortcuts import render

from .analytics.stock_analyse import analyse
from .services.services import get_market_index_data, get_stock_data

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

DEFAULT_PERIOD = "1mo"
VALID_PERIODS = {
    "5d", "1mo", "2mo", "3mo", "6mo",
    "1y", "2y", "5y", "10y", "ytd", "max",
}

# Velden uit het tickerbestand die de zoeksuggesties nodig hebben.
TICKER_FIELDS = ("symbol", "name", "sector", "country", "ipoyear", "industry")


# Startpagina
def index(request):
    return render(request, "stocks/index.html", {"markets": MARKETS})


def market_index(request):
    ticker = request.GET.get("ticker")

    if ticker not in MARKET_SYMBOLS:
        return JsonResponse({"error": "Unsupported market."}, status=400)

    try:
        return JsonResponse(get_market_index_data(ticker))
    except Exception as exc:
        return JsonResponse({"error": str(exc)}, status=502)


# Zoeken
def load_ticker_data():
    ticker_file = settings.BASE_DIR / "nasdaq_full_tickers.json"
    stocks = json.loads(ticker_file.read_text(encoding="utf-8"))

    return [{field: stock[field] for field in TICKER_FIELDS} for stock in stocks]


def ticker_suggestions(request):
    return JsonResponse({"tickers": load_ticker_data()})


def search_stock(request):
    ticker = request.GET.get("ticker")
    period = request.GET.get("period", DEFAULT_PERIOD)

    if period not in VALID_PERIODS:
        period = DEFAULT_PERIOD

    stock_data = get_stock_data(ticker, period)

    return JsonResponse({**stock_data, **analyse(stock_data["history"])})
