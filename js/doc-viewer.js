function normalizeText(value) {
  return String(value || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase();
}

function getNormalizedOffsets(text) {
  const chars = [];
  const offsets = [];

  for (let index = 0; index < text.length;) {
    const character = String.fromCodePoint(text.codePointAt(index));
    const normalized = normalizeText(character);
    if (/\s/.test(character)) {
      if (chars[chars.length - 1] === " ") {
        offsets[offsets.length - 1].end = index + character.length;
      } else {
        chars.push(" ");
        offsets.push({ start: index, end: index + character.length });
      }
    } else {
      for (let i = 0; i < normalized.length; i++) {
        chars.push(normalized[i]);
        offsets.push({ start: index, end: index + character.length });
      }
    }
    index += character.length;
  }

  return { text: chars.join(""), offsets };
}

function findHighlightRanges(text, query) {
  const normalized = getNormalizedOffsets(text);
  const phrase = normalizeText(query).trim().replace(/\s+/g, " ");
  const ranges = [];

  function addMatches(term) {
    let position = normalized.text.indexOf(term);
    while (position !== -1) {
      ranges.push({
        start: normalized.offsets[position].start,
        end: normalized.offsets[position + term.length - 1].end
      });
      position = normalized.text.indexOf(term, position + term.length);
    }
  }

  if (phrase) addMatches(phrase);
  if (!ranges.length) {
    normalizeText(query).trim().split(/\s+/).filter(Boolean).forEach(addMatches);
  }

  ranges.sort((a, b) => a.start - b.start);
  return ranges.reduce((merged, range) => {
    const previous = merged[merged.length - 1];
    if (previous && range.start <= previous.end) {
      previous.end = Math.max(previous.end, range.end);
    } else {
      merged.push({ start: range.start, end: range.end });
    }
    return merged;
  }, []);
}

function renderDocumentText(container, text, query) {
  const ranges = findHighlightRanges(text, query);
  let cursor = 0;

  ranges.forEach(range => {
    container.appendChild(document.createTextNode(text.slice(cursor, range.start)));
    const mark = document.createElement("mark");
    mark.className = "doc-viewer-highlight";
    mark.textContent = text.slice(range.start, range.end);
    container.appendChild(mark);
    cursor = range.end;
  });
  container.appendChild(document.createTextNode(text.slice(cursor)));

  const firstMatch = container.querySelector(".doc-viewer-highlight");
  if (firstMatch) {
    requestAnimationFrame(() => firstMatch.scrollIntoView({ behavior: "smooth", block: "center" }));
  }
}

let documentTextReady = false;
let waitingForTranslationLibrary = false;

function translateLoadedDocumentText() {
  if (!documentTextReady || typeof window.doGTranslate !== "function") return;

  let savedLanguage;
  try {
    savedLanguage = JSON.parse(localStorage.getItem("__GT_TRANSLATE_LANGS") || "null");
  } catch (error) {
    console.error("Could not read the saved translation language:", error);
    return;
  }

  if (!savedLanguage || !savedLanguage.tgtLang) return;
  const sourceLanguage = savedLanguage.srcLang || "en";
  if (savedLanguage.tgtLang === sourceLanguage) return;

  if (window.__GT && window.__GT.translator && window.__GT.translator.libReady) {
    window.doGTranslate(`${sourceLanguage}|${savedLanguage.tgtLang}`);
    return;
  }

  if (!window.gt_translate_script) {
    window.doGTranslate(`${sourceLanguage}|${savedLanguage.tgtLang}`);
  }

  if (window.gt_translate_script && !waitingForTranslationLibrary) {
    waitingForTranslationLibrary = true;
    window.gt_translate_script.addEventListener("load", function() {
      waitingForTranslationLibrary = false;
      translateLoadedDocumentText();
    }, { once: true });
  }
}

document.addEventListener("gtranslate-ready", translateLoadedDocumentText);

document.addEventListener("DOMContentLoaded", async function() {
  const params = new URLSearchParams(window.location.search);
  const documentUrl = params.get("doc");
  const title = params.get("title") || "Google Doc";
  const query = params.get("q") || "";
  const titleElement = document.getElementById("docViewerTitle");
  const status = document.getElementById("docViewerStatus");
  const textContainer = document.getElementById("docViewerText");
  const details = document.getElementById("originalDocDetails");
  const frame = document.getElementById("googleDocFrame");
  const backLink = document.getElementById("docViewerBack");

  titleElement.textContent = title;
  document.title = `${title} | Rodare`;
  if (query) backLink.href = `search.html?q=${encodeURIComponent(query)}`;

  let documentPageUrl;
  try {
    documentPageUrl = new URL(documentUrl);
    const isPublicGoogleDoc =
      documentPageUrl.protocol === "https:" &&
      documentPageUrl.hostname === "docs.google.com" &&
      /^\/document\/d\/e\/[A-Za-z0-9_-]+\/pub\/?$/.test(documentPageUrl.pathname);

    if (!isPublicGoogleDoc) throw new Error("Unsupported or non-public Google Doc URL.");
  } catch (error) {
    console.error("Could not display Google Doc:", error);
    status.textContent = "This public Google Doc cannot be displayed here.";
    textContainer.hidden = true;
    return;
  }

  const documentUrlWithoutQuery = `${documentPageUrl.origin}${documentPageUrl.pathname.replace(/\/$/, "")}`;
  frame.title = `Original Google Doc: ${title}`;
  details.hidden = false;
  details.addEventListener("toggle", function() {
    if (details.open && !frame.hasAttribute("src")) {
      documentPageUrl.search = "";
      documentPageUrl.searchParams.set("embedded", "true");
      frame.src = documentPageUrl.href;
    }
  });

  try {
    const response = await fetch(new URL("search.json", document.baseURI));
    if (!response.ok) throw new Error(`Search index request failed: ${response.status}`);
    const index = await response.json();
    if (!Array.isArray(index)) throw new Error("Search index has an invalid format.");

    const record = index.find(item => {
      if (item.kind !== "Google Doc") return false;
      try {
        const indexedUrl = new URL(item.url);
        return `${indexedUrl.origin}${indexedUrl.pathname.replace(/\/$/, "")}` === documentUrlWithoutQuery;
      } catch (error) {
        return false;
      }
    });

    if (!record || !record.text) throw new Error("Indexed document text was not found.");
    renderDocumentText(textContainer, record.text, query);
    documentTextReady = true;
    translateLoadedDocumentText();
    status.hidden = true;
  } catch (error) {
    console.error("Could not load indexed Google Doc text:", error);
    status.textContent = "Searchable document text is unavailable. You can still open the original Google Doc below.";
  }
});
