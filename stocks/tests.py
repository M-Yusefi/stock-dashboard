from unittest.mock import patch

import pandas as pd
from django.test import SimpleTestCase
from django.urls import reverse

from .analytics.stock_analyse import analyse
from .services.index import MARKETS, get_market_index_data
from .services.search import get_stock_data


def day(date, open_price, high, low, close, volume=1000):
    """Maakt testgegevens voor één handelsdag."""
    return {
        "date": date, "open": open_price, "high": high,
        "low": low, "close": close, "volume": volume,
    }


class AnalyseTests(SimpleTestCase):
    """Tests voor de berekeningen in stock_analyse."""

    def test_empty_history_returns_message(self):
        """Zonder koersen komt er een melding in plaats van een fout."""
        self.assertEqual(analyse([])["message"], "This stock has no value to calculate")

    def test_period_statistics(self):
        """Controleert de cijfers over de periode, ook bij een openingskoers van 0."""
        result = analyse([
            day("2026-11-16", 100, 112, 99, 110, 1000),
            day("2026-11-17", 0, 95, 85, 90, 3000),
            day("2026-11-18", 100, 111, 98, 110, 2000),
        ])["historical_analysis"]

        self.assertEqual(result["average_close_price"], 103.33)
        self.assertEqual(result["highest_close_date"], "2026-11-18")  # laatste bij gelijke stand
        self.assertEqual(result["lowest_close_date"], "2026-11-17")
        self.assertEqual(result["highest_price"], 112)
        self.assertEqual(result["lowest_price"], 85)
        self.assertEqual(result["average_volume"], 2000)
        self.assertEqual(result["daily_absolute_changes"], [10, 90, 10])
        self.assertEqual(result["daily_percentage_changes"], [10, 0, 10])

    def test_last_trading_day(self):
        """Controleert de cijfers van de nieuwste dag en de vergelijking met het gemiddelde."""
        result = analyse([
            day("2026-11-16", 100, 130, 99, 120),
            day("2026-11-17", 100, 112, 99, 110),
        ])["last_trading_day"]

        self.assertEqual(result["trading_date"], "2026-11-17")
        self.assertEqual(result["average_daily_price"], 105)
        self.assertTrue(result["below_historical_average"])
        self.assertEqual(result["price_difference"], -5)


class ServiceTests(SimpleTestCase):
    """Tests voor de services; Yahoo Finance is vervangen door een nepobject."""

    @patch("stocks.services.search.yf.Ticker")
    def test_stock_data_renames_columns_and_filters_news(self, ticker_class):
        """Kolommen krijgen nieuwe namen en nieuws over andere aandelen valt weg."""
        stock = ticker_class.return_value
        stock.info = {"symbol": "AAPL", "regularMarketChangePercent": 1.234}
        stock.history.return_value = pd.DataFrame(
            {"Close": [10.0], "Adj Close": [9.0]},
            index=pd.DatetimeIndex(["2026-11-17"], name="Date"),
        )
        stock.news = [
            {"content": {"title": "Ja", "finance": {"stockTickers": [{"symbol": "AAPL"}]}}},
            {"content": {"title": "Nee", "finance": {"stockTickers": [{"symbol": "MSFT"}]}}},
        ]

        result = get_stock_data("aapl")

        self.assertEqual(result["quote"]["change_percent"], 1.23)
        self.assertEqual(
            result["history"],
            [{"date": "2026-11-17", "close": 10.0, "adjusted_close": 9.0}],
        )
        self.assertEqual([article["title"] for article in result["news"]], ["Ja"])

    @patch("stocks.services.index.yf.Ticker")
    def test_market_data_calculates_missing_change(self, ticker_class):
        """Ontbreekt de verandering in procenten, dan wordt die zelf berekend."""
        market = ticker_class.return_value
        market.info = {"regularMarketPrice": 110, "previousClose": 100}
        market.history.return_value = pd.DataFrame()
        market.news = []

        result = get_market_index_data("^GSPC")

        self.assertEqual(result["change_percent"], 10)
        self.assertEqual(result["chart"], [])


class ViewTests(SimpleTestCase):
    """Tests voor de URL's en views."""

    def test_unsupported_market_is_rejected(self):
        """Een ticker buiten de marktenlijst geeft status 400."""
        response = self.client.get(reverse("market_index"), {"ticker": "AAPL"})

        self.assertEqual(response.status_code, 400)

    @patch("stocks.views.get_stock_data", return_value={"history": []})
    def test_unknown_period_falls_back_to_one_month(self, get_data):
        """Een onbekende periode wordt vervangen door 1 maand."""
        self.client.get(reverse("search_stock"), {"ticker": "AAPL", "period": "7y"})

        get_data.assert_called_once_with("AAPL", "1mo")

    def test_markets_have_unique_ids(self):
        """Elke markt heeft een eigen id, want de HTML gebruikt die om kaarten te vinden."""
        self.assertEqual(len({market["id"] for market in MARKETS}), len(MARKETS))
