// Nieuwstijdlijn. Vereist format.js en de variabele newsPlaceholderUrl uit base.html.

/**
 * Bouwt de HTML van de nieuwskaarten, nieuwste artikel eerst.
 * Zonder nieuws komt de tekst `emptyMessage` in beeld.
 */
function renderNewsTimeline(news, emptyMessage = "No recent news found for this ticker.") {
  if (!news.length) return `<p class="empty-state">${esc(emptyMessage)}</p>`;

  return `<ol class="news-timeline">${[...news]
    .sort((a, b) => new Date(b.published_at || 0) - new Date(a.published_at || 0))
    .map(article => {
      const articleUrl = externalUrl(article.url);
      const imageUrl = externalUrl(article.thumbnail) || newsPlaceholderUrl;
      const title = esc(orNA(article.title));
      return `<li class="news-timeline-item">
        <article class="news-card">
          <div class="news-meta">
            <time>${esc(formatDate(article.published_at, true))}</time>
            <span>${esc(orNA(article.provider))}</span>
          </div>
          <img class="news-thumbnail" src="${esc(imageUrl)}" alt="" loading="lazy">
          <div class="news-summery stock-panel">
            <h4>${articleUrl ? `<a href="${esc(articleUrl)}" target="_blank" rel="noopener noreferrer">${title}</a>` : title}</h4>
            ${article.summary ? `<p class="news-summary">${esc(article.summary)}</p>` : ""}
            ${article.tickers?.length ? `<p class="news-tickers">Related tickers: ${esc(article.tickers.join(", "))}</p>` : ""}
          </div>
        </article>
      </li>`;
    }).join("")}</ol>`;
}
