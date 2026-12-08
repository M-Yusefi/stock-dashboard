from django.db import models


class Stock(models.Model):
    """Databasetabel voor een aandeel: ticker, bedrijfsnaam en aanmaakmoment."""

    ticker = models.CharField(max_length=20)
    company_name = models.CharField(max_length=150)
    created_at = models.DateTimeField(auto_now_add=True)