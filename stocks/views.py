from django.http import JsonResponse
from django.shortcuts import render

from .analytics.stock_analyse import analyse
from .services.index import MARKET_SYMBOLS, MARKETS, get_market_index_data
from .services.search import get_stock_data, load_ticker_data

DEFAULT_PERIOD = "1mo"
VALID_PERIODS = {
    "5d", "1mo", "2mo", "3mo", "6mo",
    "1y", "2y", "5y", "10y", "ytd", "max",
}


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
def ticker_suggestions(request):
    return JsonResponse({"tickers": load_ticker_data()})


def search_stock(request):
    ticker = request.GET.get("ticker")
    period = request.GET.get("period", DEFAULT_PERIOD)

    if period not in VALID_PERIODS:
        period = DEFAULT_PERIOD

    stock_data = get_stock_data(ticker, period)

    return JsonResponse({**stock_data, **analyse(stock_data["history"])})
