(function() {
  if (!document.getElementById("site-breadcrumbs-styles")) {
    var stylesheet = document.createElement("link");
    stylesheet.id = "site-breadcrumbs-styles";
    stylesheet.rel = "stylesheet";
    stylesheet.href = "/css/breadcrumbs.css";
    document.head.appendChild(stylesheet);
  }

  function linked(label, href) {
    return { label: label, href: href };
  }

  function current(label) {
    return { label: label };
  }

  function home() {
    return linked("Home", "/index.html");
  }

  function courseLevel(filename) {
    var courseMatch = filename.match(/^(spanish|japanese|english)-(?:[abc][12])\.html$/);
    var levelMatch = courseMatch
      ? filename.match(/-([abc][12])\.html$/)
      : filename.match(/^([abc][12])-/);
    if (!levelMatch) return null;

    var course = courseMatch ? courseMatch[1] : null;

    if (!course) {
      if (filename.includes("nyuumon") || /-n[1-5]\d?/.test(filename)) {
        course = "japanese";
      } else if (/(iniciacion|basico|intermedio|avanzado)/.test(filename)) {
        course = "spanish";
      } else if (/(introductory|basic|intermediate|advanced)/.test(filename)) {
        course = "english";
      }
    }

    if (!course) return null;

    var courseLabel = course.charAt(0).toUpperCase() + course.slice(1);
    return [
      linked("Offer", "/offer.html"),
      linked(courseLabel, "/" + course + ".html"),
      current(levelMatch[1].toUpperCase())
    ];
  }

  function pianoLevel(filename) {
    if (["pianobeg.html", "beginner.html", "beginner2.html"].indexOf(filename) !== -1) {
      return "Beginner";
    }
    if (["pianobas.html", "intermediate.html", "intermediate2.html"].indexOf(filename) !== -1) {
      return "Basic";
    }
    return null;
  }

  function pageBreadcrumbs(filename) {
    if (filename === "index.html") return [current("Home")];

    var levelItems = courseLevel(filename);
    if (levelItems) return levelItems;

    var pianoLevelName = pianoLevel(filename);
    if (pianoLevelName) {
      return [
        linked("Offer", "/offer.html"),
        linked("Piano", "/piano.html"),
        current(pianoLevelName)
      ];
    }

    var diagnosticCourses = {
      "spanish-test-diagnosis.html": "Spanish",
      "english-test-diagnosis.html": "English",
      "english-test-diagnosis copy.html": "English",
      "japanese-test-diagnosis.html": "Japanese"
    };
    if (diagnosticCourses[filename]) {
      var course = diagnosticCourses[filename];
      return [
        linked("Offer", "/offer.html"),
        linked(course, "/" + course.toLowerCase() + ".html"),
        current("Diagnostic test")
      ];
    }
    if (filename === "polish-test-diagnosis.html" || filename === "test-diagnostico.html") {
      return [home(), current("Diagnostic test")];
    }

    var blogYear = filename.match(/^blog(20\d{2})\.html$/);
    if (blogYear) {
      return [home(), linked("Blog", "/blog.html"), current(blogYear[1])];
    }
    if (filename === "blog-antiguo.html") {
      return [home(), linked("Blog", "/blog.html"), current("Archive")];
    }

    var coursePages = {
      "spanish.html": "Spanish",
      "japanese.html": "Japanese",
      "english.html": "English",
      "piano.html": "Piano"
    };
    if (coursePages[filename]) {
      return [linked("Offer", "/offer.html"), current(coursePages[filename])];
    }

    var pageLabels = {
      "offer.html": "Offer",
      "offer copy.html": "Offer",
      "blog.html": "Blog",
      "calendar.html": "Calendar",
      "contact.html": "Contact",
      "signup.html": "Sign-up",
      "courses.html": "Courses",
      "maps.html": "Maps",
      "podcast.html": "Podcast",
      "doc-viewer.html": "Document viewer",
      "search.html": "Search",
      "search copy.html": "Search",
      "index-kopia.html": "About",
      "index-kopia 2.html": "About",
      "regulamin.html": "Regulamin",
      "polityka-prywatnosci.html": "Polityka prywatności",
      "zamowienie.html": "Zamówienie"
    };
    if (pageLabels[filename]) {
      return [home(), current(pageLabels[filename])];
    }

    var heading = document.querySelector("main h1, main h2, .img-info h1, .img-info h2, h1, h2");
    var label = heading && heading.textContent.trim();
    if (!label || label === "Rodare") {
      label = decodeURIComponent(filename)
        .replace(/\.html$/i, "")
        .replace(/[-_]+/g, " ")
        .replace(/\b\w/g, function(character) { return character.toUpperCase(); });
    }
    return [home(), current(label)];
  }

  function renderBreadcrumbs() {
    if (document.querySelector(".site-breadcrumbs")) return;

    var filename = decodeURIComponent(window.location.pathname.split("/").pop() || "index.html").toLowerCase();
    var defaultItems = pageBreadcrumbs(filename);
    var navigation = document.createElement("nav");
    navigation.className = "site-breadcrumbs";
    navigation.setAttribute("aria-label", "Breadcrumb");

    function renderItems(items) {
      var list = document.createElement("ol");
      items.forEach(function(item, index) {
        var listItem = document.createElement("li");
        var isCurrent = index === items.length - 1;
        var label = document.createElement(item.href && !isCurrent ? "a" : "span");
        label.textContent = item.label;
        if (item.href && !isCurrent) label.href = item.href;
        if (isCurrent) label.setAttribute("aria-current", "page");
        listItem.appendChild(label);
        list.appendChild(listItem);
      });
      navigation.replaceChildren(list);
    }

    var title = document.querySelector("main h1, main h2") ||
      document.querySelector(".img-info h1, .img-info h2") ||
      document.querySelector("h1") ||
      document.querySelector("h2");
    var offerCards = filename === "offer.html" || filename === "offer copy.html"
      ? document.querySelector(".offer-boxes")
      : null;
    var diagnosticCard = /^(spanish|english|japanese|polish)-test-diagnosis(?: copy)?\.html$|^test-diagnostico\.html$/.test(filename)
      ? document.querySelector(".card")
      : null;
    var insertionPoint = offerCards || title || document.querySelector("main") ||
      document.querySelector(".img-info") ||
      document.querySelector(".card") ||
      document.body.firstElementChild;
    var defaultParent = diagnosticCard
      ? diagnosticCard.parentNode
      : insertionPoint && insertionPoint.parentNode;
    var defaultNextSibling = diagnosticCard ? diagnosticCard.nextSibling : insertionPoint;

    renderItems(defaultItems);
    if (diagnosticCard && diagnosticCard.parentNode) {
      diagnosticCard.parentNode.insertBefore(navigation, diagnosticCard.nextSibling);
    } else if (insertionPoint && insertionPoint.parentNode) {
      insertionPoint.parentNode.insertBefore(navigation, insertionPoint);
    } else {
      document.body.insertBefore(navigation, document.body.firstChild);
    }

    window.updateSiteBreadcrumbs = function(items, target) {
      renderItems(items);
      if (target && target.parentNode) {
        target.parentNode.insertBefore(navigation, target);
      } else if (defaultParent) {
        defaultParent.insertBefore(
          navigation,
          defaultNextSibling && defaultNextSibling.parentNode === defaultParent
            ? defaultNextSibling
            : null
        );
      }
    };
    window.resetSiteBreadcrumbs = function() {
      window.updateSiteBreadcrumbs(defaultItems);
    };
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", renderBreadcrumbs, { once: true });
  } else {
    renderBreadcrumbs();
  }
})();
