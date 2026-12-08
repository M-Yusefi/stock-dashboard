// Koersgrafiek van de analysepagina (Chart.js 2.9). Vereist format.js.

let priceChart = null;

/** Voegt een punt toe waar de koers het gemiddelde kruist, zodat de kleur precies daar wisselt. */
function buildChartPoints(history, averagePrice) {
  const chartPoints = [];

  history.forEach((record, index) => {
    const price = Number(record.close);
    chartPoints.push({ x: index, price, historyIndex: index });

    const nextPrice = history[index + 1] ? Number(history[index + 1].close) : null;
    if (
      nextPrice !== null
      && ((price < averagePrice && nextPrice > averagePrice)
        || (price > averagePrice && nextPrice < averagePrice))
    ) {
      const crossingPosition = index + (averagePrice - price) / (nextPrice - price);
      chartPoints.push({ x: crossingPosition, price: averagePrice, historyIndex: null });
    }
  });

  return chartPoints;
}

/** Tekent de koersgeschiedenis, gemiddelden en hoogste en laagste slotkoersen. */
function drawPriceChart(history, analysis, code) {
  const canvas = document.getElementById("myChart");

  if (!canvas) return;

  if (priceChart) priceChart.destroy();

  const averagePrice = Number(analysis.average_close_price);
  const chartPoints = buildChartPoints(history, averagePrice);

  const chartDateForPosition = position => {
    const index = Math.max(0, Math.min(history.length - 1, Math.round(Number(position))));
    return history[index]?.date || "";
  };
  const chartAxisDate = position => {
    const numericPosition = Number(position);
    if (numericPosition < 0 || numericPosition > history.length - 1) return "";
    const isoDate = chartDateForPosition(position);
    const [, month, day] = isoDate.split("-");
    return month && day ? `${month}/${day}` : isoDate;
  };
  const chartDateForTooltip = items => {
    if (!items.length) return "";
    const point = chartPoints[items[0].index];
    return point ? chartDateForPosition(point.x) : "";
  };
  const themeColors = getComputedStyle(document.documentElement);
  const themeColor = name => themeColors.getPropertyValue(name).trim();
  const marketUp = themeColor("--market-up");
  const marketUpRgb = themeColor("--market-up-rgb");
  const marketDown = themeColor("--market-down");
  const marketDownRgb = themeColor("--market-down-rgb");
  const accent = themeColor("--accent-secondary");
  const accentRgb = themeColor("--accent-secondary-rgb");
  const mutedText = themeColor("--text-muted");
  const chartWidth = window.innerWidth;
  const xAxisTickLimit = chartWidth <= 380 ? 5 : chartWidth <= 600 ? 7 : 12;
  const axisFontSize = chartWidth <= 600 ? 11 : 12;

  // Eén los punt op de dag van de hoogste of laagste slotkoers.
  const closeMarker = (label, markerDate, price, color) => ({
    label,
    data: chartPoints.map(point => ({
      x: point.x,
      y: point.historyIndex !== null && history[point.historyIndex].date === markerDate
        ? price
        : null
    })),
    borderColor: color,
    backgroundColor: color,
    pointRadius: 4,
    pointHoverRadius: 6,
    showLine: false,
    fill: false
  });

  priceChart = new Chart(canvas.getContext("2d"), {
    type: "line",
    data: {
      datasets: [
        {
          label: "Closing price above average",
          data: chartPoints.map(point => ({
            x: point.x,
            y: point.price >= averagePrice ? point.price : null
          })),
          borderColor: marketUp,
          backgroundColor: `rgba(${marketUpRgb}, .08)`,
          pointRadius: 0,
          pointHoverRadius: 4,
          lineTension: 0.2,
          fill: 2
        },
        {
          label: "Closing price below average",
          data: chartPoints.map(point => ({
            x: point.x,
            y: point.price <= averagePrice ? point.price : null
          })),
          borderColor: marketDown,
          backgroundColor: `rgba(${marketDownRgb}, .08)`,
          pointRadius: 0,
          pointHoverRadius: 4,
          lineTension: 0.2,
          fill: 2
        },
        {
          label: "Historical average",
          data: chartPoints.map(point => ({ x: point.x, y: averagePrice })),
          borderColor: accent,
          borderDash: [4, 4],
          pointRadius: 0,
          fill: false
        },
        closeMarker("Highest close price", analysis.highest_close_date, analysis.highest_close_price, accent),
        closeMarker("Lowest close price", analysis.lowest_close_date, analysis.lowest_close_price, mutedText)        
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      legend: { display: false },
      tooltips: {
        mode: "index",
        intersect: false,
        backgroundColor: "rgba(11, 11, 20, .96)",
        titleFontColor: "#f8fafc",
        bodyFontColor: "#cbd5e1",
        borderColor: `rgba(${accentRgb}, .2)`,
        borderWidth: 1,
        callbacks: {
          title: chartDateForTooltip,
          label: (item, chartData) =>
            `${chartData.datasets[item.datasetIndex].label}: ${formatCurrency(item.yLabel, code)}`
        }
      },
      scales: {
        xAxes: [{
          type: "linear",
          ticks: {
            min: -0.5,
            max: history.length - 0.5,
            autoSkip: true,
            maxTicksLimit: xAxisTickLimit,
            maxRotation: 0,
            fontColor: mutedText,
            fontSize: axisFontSize,
            callback: chartAxisDate
          },
          gridLines: { color: "rgba(148, 163, 184, .08)", drawBorder: false }
        }],
        yAxes: [{
          ticks: {
            callback: item => formatCurrency(item, code),
            fontColor: mutedText,
            fontSize: axisFontSize
          },
          gridLines: { color: "rgba(148, 163, 184, .08)", drawBorder: false }
        }]
      }
    }
  });
}
