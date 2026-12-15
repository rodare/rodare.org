(function () {
  const searchState = window.rodareSearchState || (window.rodareSearchState = {});

  function loadIndex() {
    if (!searchState.indexPromise) {
      searchState.indexPromise = fetch(new URL("search.json", document.baseURI))
        .then(response => {
          if (!response.ok) {
            throw new Error(`Search index request failed: ${response.status}`);
          }
          return response.json();
        })
        .then(data => {
          if (!Array.isArray(data)) {
            throw new Error("Search index has an invalid format.");
          }
          searchState.records = data.map(item => ({
            item,
            title: normalize(item.title),
            text: normalize(item.text).replace(/\s+/g, " ")
          }));
          return searchState.records;
        })
        .catch(error => {
          searchState.indexPromise = null;
          throw error;
        });
    }
    return searchState.indexPromise;
  }

  function normalize(value) {
    return String(value || "")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLocaleLowerCase();
  }

  function getTerms(query) {
    const normalizedQuery = normalize(query);
    const phrases = [];
    const quotePattern = /"([^"]+)"|“([^”]+)”|'([^']+)'|‘([^’]+)’/g;
    const remainingQuery = normalizedQuery.replace(quotePattern, function(match, straightDouble, curlyDouble, straightSingle, curlySingle) {
      const phrase = straightDouble || curlyDouble || straightSingle || curlySingle;
      if (phrase) phrases.push(phrase.trim().replace(/\s+/g, " "));
      return " ";
    });

    return phrases.concat(remainingQuery.trim().split(/\s+/).filter(Boolean));
  }

  function getSearchPhrase(query) {
    return normalize(query)
      .replace(/["'“”‘’]/g, "")
      .trim()
      .replace(/\s+/g, " ");
  }

  function getMatches(index, query) {
    const terms = getTerms(query);
    const phrase = getSearchPhrase(query);
    if (!terms.length) return [];

    return index
      .map(record => {
        const searchable = `${record.title} ${record.text}`.replace(/\s+/g, " ");
        if (!terms.every(term => searchable.includes(term))) return null;

        const score = terms.reduce((total, term) => {
          return total + (record.title.includes(term) ? 5 : 0) + (record.text.includes(term) ? 1 : 0);
        }, 0) + (phrase.includes(" ") && searchable.includes(phrase) ? 20 : 0);
        return { item: record.item, score };
      })
      .filter(Boolean)
      .sort((a, b) => b.score - a.score)
      .map(match => match.item);
  }

  function normalizedOffsets(text) {
    const chars = [];
    const offsets = [];

    for (let index = 0; index < text.length;) {
      const character = String.fromCodePoint(text.codePointAt(index));
      const normalizedCharacter = normalize(character);
      for (let i = 0; i < normalizedCharacter.length; i++) {
        chars.push(normalizedCharacter[i]);
        offsets.push({ start: index, end: index + character.length });
      }
      index += character.length;
    }

    return { text: chars.join(""), offsets };
  }

  function appendHighlightedText(element, text, terms) {
    const normalized = normalizedOffsets(text);
    const ranges = [];

    terms.forEach(term => {
      let position = normalized.text.indexOf(term);
      while (position !== -1) {
        const start = normalized.offsets[position].start;
        const end = normalized.offsets[position + term.length - 1].end;
        ranges.push({ start, end });
        position = normalized.text.indexOf(term, position + term.length);
      }
    });

    ranges.sort((a, b) => a.start - b.start);
    const merged = [];
    ranges.forEach(range => {
      const previous = merged[merged.length - 1];
      if (previous && range.start <= previous.end) {
        previous.end = Math.max(previous.end, range.end);
      } else {
        merged.push({ start: range.start, end: range.end });
      }
    });

    let cursor = 0;
    merged.forEach(range => {
      element.appendChild(document.createTextNode(text.slice(cursor, range.start)));
      const mark = document.createElement("mark");
      mark.textContent = text.slice(range.start, range.end);
      if (/\s/.test(text[range.start - 1] || "") && /\s/.test(text[range.end] || "")) {
        mark.classList.add("search-highlight-spaced");
        mark.style.marginInline = "0.15em";
      }
      element.appendChild(mark);
      cursor = range.end;
    });
    element.appendChild(document.createTextNode(text.slice(cursor)));
  }

  function makeSnippet(text, terms, phrase) {
    const normalized = normalizedOffsets(text);
    let firstMatch = null;

    if (phrase.includes(" ")) {
      const position = normalized.text.indexOf(phrase);
      if (position !== -1) firstMatch = { position, length: phrase.length };
    }

    if (!firstMatch) {
      terms.forEach(term => {
        const position = normalized.text.indexOf(term);
        if (position !== -1 && (!firstMatch || position < firstMatch.position)) {
          firstMatch = { position, length: term.length };
        }
      });
    }

    if (!firstMatch) return text.slice(0, 180);

    const matchStart = normalized.offsets[firstMatch.position].start;
    const matchEnd = normalized.offsets[firstMatch.position + firstMatch.length - 1].end;
    const start = Math.max(0, matchStart - 65);
    const end = Math.min(text.length, matchEnd + 90);
    return `${start ? "..." : ""}${text.slice(start, end)}${end < text.length ? "..." : ""}`;
  }

  function createResult(item, query) {
    const result = document.createElement("article");
    result.className = "site-search-result";
    const phrase = getSearchPhrase(query);

    const link = document.createElement("a");
    let url = new URL(item.url, document.baseURI);
    let isExternal = url.origin !== window.location.origin;
    if (item.kind === "Google Doc") {
      const viewerUrl = new URL("doc-viewer.html", document.baseURI);
      viewerUrl.searchParams.set("doc", url.href);
      viewerUrl.searchParams.set("title", item.title || "Google Doc");
      viewerUrl.searchParams.set("q", query);
      url = viewerUrl;
      isExternal = false;
    }
    if (!isExternal) {
      if (item.kind !== "Google Doc") {
        url.searchParams.set("highlight", query);
      }
    }
    link.href = url.href;
    if (isExternal) {
      link.target = "_blank";
      link.rel = "noopener noreferrer";
    }
    appendHighlightedText(link, item.title || item.url, getTerms(query));
    result.appendChild(link);

    if (item.kind) {
      const type = document.createElement("span");
      type.className = "site-search-kind";
      type.textContent = item.kind;
      result.appendChild(type);
    }

    const snippet = document.createElement("p");
    appendHighlightedText(snippet, makeSnippet(item.text || "", getTerms(query), phrase), getTerms(query));
    result.appendChild(snippet);
    return result;
  }

  function initializeInput(input) {
    if (input.dataset.searchInitialized === "true") return;
    input.dataset.searchInitialized = "true";

    const mode = input.dataset.siteSearch;
    const results = document.getElementById(input.getAttribute("aria-controls"));
    const status = mode === "page" ? document.getElementById("searchPageStatus") : null;
    if (!results) return;

    const hideResults = () => {
      if (mode === "suggestions") {
        results.hidden = true;
        input.setAttribute("aria-expanded", "false");
      }
    };

    const showResults = async query => {
      if (!query) {
        results.replaceChildren();
        hideResults();
        if (status) status.textContent = "";
        return;
      }

      results.hidden = false;
      results.replaceChildren();
      if (status) status.textContent = "Searching...";
      else {
        const loading = document.createElement("p");
        loading.className = "site-search-message";
        loading.textContent = "Searching...";
        results.appendChild(loading);
        input.setAttribute("aria-expanded", "true");
      }

      try {
        const index = await loadIndex();
        const matches = getMatches(index, query);
        results.replaceChildren();
        if (status) status.textContent = `${matches.length} result${matches.length === 1 ? "" : "s"}`;

        const visibleMatches = mode === "suggestions" ? matches.slice(0, 7) : matches;
        visibleMatches.forEach(item => results.appendChild(createResult(item, query)));

        if (!matches.length) {
          const message = document.createElement("p");
          message.className = "site-search-message";
          message.textContent = "No results found.";
          results.appendChild(message);
        } else if (mode === "suggestions" && matches.length > visibleMatches.length) {
          const more = document.createElement("a");
          more.className = "site-search-all-results";
          more.href = `search.html?q=${encodeURIComponent(query)}`;
          more.textContent = `See all ${matches.length} results`;
          results.appendChild(more);
        }
      } catch (error) {
        console.error("Search could not be completed:", error);
        results.replaceChildren();
        const message = document.createElement("p");
        message.className = "site-search-message";
        message.textContent = "Search is temporarily unavailable.";
        results.appendChild(message);
        if (status) status.textContent = message.textContent;
        else input.setAttribute("aria-expanded", "true");
      }
    };

    input.addEventListener("input", () => showResults(input.value.trim()));
    input.addEventListener("keydown", event => {
      if (event.key === "Escape") {
        hideResults();
        input.blur();
      } else if (event.key === "Enter" && input.value.trim()) {
        event.preventDefault();
        const query = encodeURIComponent(input.value.trim());
        if (mode === "page") {
          history.replaceState(null, "", `?q=${query}`);
          showResults(input.value.trim());
        } else {
          window.location.href = `search.html?q=${query}`;
        }
      }
    });

    if (mode === "suggestions") {
      document.addEventListener("click", event => {
        if (!input.parentElement.contains(event.target)) hideResults();
      });
    }

    if (mode === "page") {
      const query = new URLSearchParams(window.location.search).get("q") || "";
      if (query) {
        input.value = query;
        showResults(query);
      }
    }
  }

  function initializeSearchFields() {
    document.querySelectorAll("[data-site-search]").forEach(initializeInput);
  }

  initializeSearchFields();
  document.addEventListener("DOMContentLoaded", initializeSearchFields);
})();
