"""Berekeningen over de historische koersen van een aandeel.

De invoer is een lijst met één dict per handelsdag, van oud naar nieuw,
met de sleutels date, open, high, low, close en volume.
"""


def analyse(data):
    """Maakt de volledige analyse van een koerslijst.
    Bij een lege lijst komt er een foutmelding terug in plaats van cijfers.
    """
    if not data:
        return {
            "error": "Error",
            "message": "This stock has no value to calculate"
        }

    historical = historical_analysis(data)

    return {
        "historical_analysis": historical,
        "last_trading_day": last_trading_day(data, historical)
    }


def historical_analysis(data):
    """Berekent de cijfers over de hele periode: gemiddelden, uitersten, volume
    en de verandering per dag.
    """
    closing_prices = [day["close"] for day in data]
    trading_volumes = [day["volume"] for day in data]
    daily_ranges = [day["high"] - day["low"] for day in data]

    highest_close_price = max(closing_prices)
    lowest_close_price = min(closing_prices)

    return {
        "average_close_price": round(_average(closing_prices), 2),
        "highest_close_price": round(highest_close_price, 2),
        "lowest_close_price": round(lowest_close_price, 2),

        "highest_close_date": _last_date_with_close(data, highest_close_price),
        "lowest_close_date": _last_date_with_close(data, lowest_close_price),

        "highest_price": round(max(day["high"] for day in data), 2),
        "lowest_price": round(min(day["low"] for day in data), 2),
        "average_daily_range": round(_average(daily_ranges), 2),

        "trading_dates": [day["date"] for day in data],
        "closing_prices": closing_prices,

        "average_volume": round(_average(trading_volumes)),
        "highest_volume": max(trading_volumes),
        "lowest_volume": min(trading_volumes),

        "daily_absolute_changes": [day["close"] - day["open"] for day in data],
        "daily_percentage_changes": [_percentage_change(day) for day in data]
    }


def last_trading_day(data, historical):
    """Geeft de cijfers van de nieuwste dag en vergelijkt de slotkoers
    met de gemiddelde slotkoers van de periode.
    """
    latest = data[-1]

    open_price = latest["open"]
    close_price = round(latest["close"], 2)
    historical_average = historical["average_close_price"]

    return {
        "trading_date": latest["date"],
        "open_price": open_price,
        "close_price": close_price,
        "volume": latest["volume"],

        "average_daily_price": round((open_price + close_price) / 2, 2),

        "below_historical_average": close_price < historical_average,
        "price_difference": round(close_price - historical_average, 2)
    }


def _average(values):
    """Berekent het gemiddelde van een niet-lege lijst getallen."""
    return sum(values) / len(values)


def _percentage_change(day):
    """Verandering van openingskoers naar slotkoers in procenten.
    Geeft 0 als de openingskoers 0 is, om delen door nul te voorkomen.
    """
    if day["open"] == 0:
        return 0

    return (day["close"] - day["open"]) / day["open"] * 100


def _last_date_with_close(data, close_price):
    """Zoekt van nieuw naar oud de datum van de dag met deze slotkoers."""
    return next(day["date"] for day in reversed(data) if day["close"] == close_price)
