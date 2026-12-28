document.addEventListener("DOMContentLoaded", function() {
  fetch("menu.html")
    .then(response => {
      if (!response.ok) {
        throw new Error("No se pudo cargar el archivo del menú.");
      }
      return response.text();
    })
    .then(data => {
      const container = document.getElementById("menu-container");
      container.innerHTML = data;

      const menuToggle = container.querySelector(".menu-toggle");
      const navigation = container.querySelector("#site-navigation");
      menuToggle.addEventListener("click", function() {
        const isExpanded = menuToggle.getAttribute("aria-expanded") === "true";
        menuToggle.setAttribute("aria-expanded", String(!isExpanded));
        menuToggle.setAttribute("aria-label", isExpanded ? "Open menu" : "Close menu");
        navigation.classList.toggle("is-open", !isExpanded);
        if (isExpanded) closeOpenSubmenus(navigation);
      });

      function closeOpenSubmenus(parent) {
        parent.querySelectorAll("li.is-open").forEach(function(item) {
          item.classList.remove("is-open");
          const link = Array.from(item.children).find(child => child.tagName === "A");
          if (link) link.setAttribute("aria-expanded", "false");
        });
      }

      navigation.querySelectorAll("li").forEach(function(item) {
        const link = Array.from(item.children).find(child => child.tagName === "A");
        const hasSubmenu = Array.from(item.children).some(child => child.tagName === "UL");
        if (link && hasSubmenu) {
          link.setAttribute("aria-haspopup", "true");
          link.setAttribute("aria-expanded", "false");
        }
      });

      navigation.addEventListener("click", function(event) {
        const link = event.target.closest("a");
        if (!link || !navigation.contains(link) || !window.matchMedia("(max-width: 991px)").matches) return;

        const item = link.parentElement;
        const hasSubmenu = Array.from(item.children).some(child => child.tagName === "UL");
        if (!hasSubmenu) return;

        event.preventDefault();
        const isExpanded = !item.classList.contains("is-open");
        if (!isExpanded) closeOpenSubmenus(item);
        item.classList.toggle("is-open", isExpanded);
        link.setAttribute("aria-expanded", String(isExpanded));
      });

      // Esto es lo que evita que pierdas las banderas o scripts internos:
      // Extrae y vuelve a disparar los <script> que vienen dentro de menu.html
      const scripts = container.querySelectorAll("script");
      scripts.forEach(oldScript => {
        const newScript = document.createElement("script");
        Array.from(oldScript.attributes).forEach(attr => {
          newScript.setAttribute(attr.name, attr.value);
        });
        if (oldScript.src) {
          newScript.src = oldScript.src;
        } else {
          newScript.textContent = oldScript.textContent;
        }
        oldScript.parentNode.replaceChild(newScript, oldScript);
      });
    })
    .catch(error => {
      console.error("Error al cargar el menú:", error);
    });
});

function initializeImageLightbox() {
  const modal = document.createElement("div");
  modal.className = "image-modal";
  modal.setAttribute("role", "dialog");
  modal.setAttribute("aria-modal", "true");
  modal.setAttribute("aria-hidden", "true");
  modal.hidden = true;

  const closeButton = document.createElement("button");
  closeButton.className = "close-modal";
  closeButton.type = "button";
  closeButton.setAttribute("aria-label", "Close image");
  closeButton.textContent = "×";

  const expandedImage = document.createElement("img");
  modal.append(closeButton, expandedImage);
  document.body.appendChild(modal);

  let activeImage = null;
  let previousBodyOverflow = "";

  function closeModal() {
    if (modal.hidden) return;
    modal.hidden = true;
    modal.classList.remove("is-open");
    modal.setAttribute("aria-hidden", "true");
    document.body.style.overflow = previousBodyOverflow;
    if (activeImage && activeImage.isConnected) activeImage.focus();
    activeImage = null;
  }

  function openModal(image) {
    activeImage = image;
    expandedImage.src = image.currentSrc || image.src;
    expandedImage.alt = image.alt || "";
    modal.setAttribute("aria-label", image.alt ? `Image preview: ${image.alt}` : "Image preview");
    previousBodyOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    modal.hidden = false;
    modal.classList.add("is-open");
    modal.setAttribute("aria-hidden", "false");
    closeButton.focus();
  }

  document.querySelectorAll("img").forEach(image => {
    if (image.closest("#menu-container, .image-modal, .gflag")) return;
    image.classList.add("zoomable-img");
    image.tabIndex = 0;
    image.setAttribute("role", "button");
    image.setAttribute("aria-label", image.alt ? `Enlarge image: ${image.alt}` : "Enlarge image");
  });

  document.addEventListener("click", function(event) {
    const image = event.target.closest("img");
    if (!image || image.closest("#menu-container, .image-modal, .gflag")) return;
    if (image.closest("a")) event.preventDefault();
    openModal(image);
  });

  document.addEventListener("keydown", function(event) {
    if (!modal.hidden && event.key === "Escape") {
      closeModal();
      return;
    }

    const image = event.target.closest && event.target.closest("img.zoomable-img");
    if (image && (event.key === "Enter" || event.key === " ")) {
      event.preventDefault();
      openModal(image);
    }
  });

  closeButton.addEventListener("click", closeModal);
  modal.addEventListener("click", function(event) {
    if (event.target === modal) closeModal();
  });
}

document.addEventListener("DOMContentLoaded", initializeImageLightbox);


$(document).ready(function(){
   $(".read").click(function(){
      $(this).prev().toggle();
      $(this).siblings('.dots').toggle();
      if($(this).text()=='read more'){
	$(this).text('read less');
      }
      else{
	$(this).text('read more');
      }
   });
});

function getUtterancesTheme() {
  return document.body.classList.contains("dark-mode") ? "github-dark" : "github-light";
}

function syncUtterancesTheme() {
  var theme = getUtterancesTheme();
  document.querySelectorAll('script[src*="utteranc.es/client.js"]').forEach(function(script) {
    script.setAttribute("theme", theme);
  });
  document.querySelectorAll("iframe.utterances-frame").forEach(function(frame) {
    var frameUrl = new URL(frame.src);
    if (frameUrl.origin !== "https://utteranc.es" || frameUrl.searchParams.get("theme") === theme) return;
    frameUrl.searchParams.set("theme", theme);
    frame.src = frameUrl.href;
  });
}

function initializeUtterancesThemeSync() {
  if (!document.querySelector('script[src*="utteranc.es/client.js"], iframe.utterances-frame')) return;

  var observer = new MutationObserver(function(mutations) {
    mutations.forEach(function(mutation) {
      mutation.addedNodes.forEach(function(node) {
        if (node.nodeType !== 1) return;
        if (node.matches("iframe.utterances-frame") || node.querySelector("iframe.utterances-frame")) {
          syncUtterancesTheme();
        }
      });
    });
  });
  observer.observe(document.documentElement, { childList: true, subtree: true });
  syncUtterancesTheme();
}

// Función para cambiar y recordar el Dark Mode
function toggleDarkMode() {
  document.body.classList.toggle("dark-mode");
  var btn = document.querySelector(".dark-mode-toggle");
  
  if (document.body.classList.contains("dark-mode")) {
    btn.innerHTML = "☀️ Light Mode";
    localStorage.setItem("theme", "dark");
  } else {
    btn.innerHTML = "🌙 Dark Mode";
    localStorage.setItem("theme", "light");
  }
  syncUtterancesTheme();
}

// Activar el modo oscuro automáticamente si el usuario ya lo tenía guardado
window.addEventListener("DOMContentLoaded", function() {
  if (localStorage.getItem("theme") === "dark") {
    document.body.classList.add("dark-mode");
    var btn = document.querySelector(".dark-mode-toggle");
    if (btn) btn.innerHTML = "☀️ Light Mode";
  }
  initializeUtterancesThemeSync();
});

var diagnosticTestPages = {
  "diagnostic-test-spanish": "spanish-test-diagnosis.html",
  "diagnostic-test-japanese": "japanese-test-diagnosis.html",
  "diagnostic-test-english": "english-test-diagnosis.html"
};

var diagnosticTestRequestId = 0;

function scopeDiagnosticTestStyles(css) {
  return css.replace(/(^|})\s*([^{}]+)\{/g, function(match, separator, selectors) {
    var scopedSelectors = selectors.split(",").map(function(selector) {
      selector = selector.trim();
      if (selector === ":root" || selector === "body") {
        return "#diagnostic-test-content";
      }
      return "#diagnostic-test-content " + selector;
    }).join(", ");
    return separator + "\n" + scopedSelectors + " {";
  });
}

function clearDiagnosticTest() {
  diagnosticTestRequestId++;
  if (window.activeDiagnosticTest) {
    window.activeDiagnosticTest.stopTimer();
    delete window.activeDiagnosticTest;
  }

  var container = document.getElementById("diagnostic-test-container");
  if (container) {
    container.hidden = true;
    container.replaceChildren();
  }

  var styles = document.getElementById("diagnostic-test-styles");
  if (styles) styles.remove();
}

function displayDiagnosticTest(level) {
  var container = document.getElementById("diagnostic-test-container");
  var testPage = diagnosticTestPages[level];
  if (!container || !testPage) return false;

  var coursesPanel = document.getElementById("courses-panel");
  if (coursesPanel) {
    clearLanguageCourseContent();
    setCourseSelectionActive(true);
  }

  clearDiagnosticTest();
  var requestId = diagnosticTestRequestId;
  container.hidden = false;
  container.textContent = "Loading diagnostic test...";

  fetch(testPage)
    .then(function(response) {
      if (!response.ok) {
        throw new Error("Unable to load " + testPage + ": " + response.status);
      }
      return response.text();
    })
    .then(function(html) {
      if (requestId !== diagnosticTestRequestId) return;

      var testDocument = new DOMParser().parseFromString(html, "text/html");
      var title = testDocument.querySelector("main h2");
      var card = testDocument.querySelector(".card");
      var testStyles = testDocument.querySelector("head style");
      var testScript = Array.from(testDocument.scripts).find(function(script) {
        return !script.src && script.textContent.includes("quizDataOriginal");
      });

      if (!title || !card || !testStyles || !testScript) {
        throw new Error("The diagnostic test page is missing required content: " + testPage);
      }

      var content = document.createElement("div");
      content.id = "diagnostic-test-content";
      content.className = "notranslate";
      content.append(title.cloneNode(true), card.cloneNode(true));
      container.replaceChildren(content);
      if (window.updateSiteBreadcrumbs) {
        var course = level.replace("diagnostic-test-", "");
        var courseTitle = course.charAt(0).toUpperCase() + course.slice(1);
        window.updateSiteBreadcrumbs([
          { label: "Offer", href: "/offer.html" },
          { label: courseTitle, href: "/" + course + ".html" },
          { label: "Diagnostic test" }
        ], container);
      }

      var scopedStyles = document.createElement("style");
      scopedStyles.id = "diagnostic-test-styles";
      scopedStyles.textContent = scopeDiagnosticTestStyles(testStyles.textContent);
      document.head.appendChild(scopedStyles);

      var executableTest = document.createElement("script");
      executableTest.textContent =
        "(function() {\n" + testScript.textContent + "\n" +
        "window.activeDiagnosticTest = { stopTimer: stopTimer };\n" +
        "window.finishTestNow = finishTestNow;\n" +
        "window.startTest = startTest;\n" +
        "window.submitAnswer = submitAnswer;\n" +
        "window.continueFromTraining = continueFromTraining;\n" +
        "window.resumeTest = resumeTest;\n" +
        "window.toggleDetailedResults = toggleDetailedResults;\n" +
        "})();";
      document.body.appendChild(executableTest);
      executableTest.remove();
    })
    .catch(function(error) {
      if (requestId !== diagnosticTestRequestId) return;

      container.textContent = "The diagnostic test could not be loaded. Please try again.";
      console.error("Error loading diagnostic test:", error);
    });

  return true;
}

var languageCourseRequestId = 0;

function getLanguageCoursePage(course, level) {
  if (course === "Piano") {
    var pianoPages = {
      Beginner: "beginner.html",
      Basic: "intermediate.html"
    };
    return pianoPages[level] || null;
  }

  if (["Spanish", "Japanese", "English"].indexOf(course) === -1) return null;

  var levelCode = level.slice(0, 2).toLowerCase();
  if (["a1", "a2", "b1", "b2", "c1", "c2"].indexOf(levelCode) === -1) return null;

  return course.toLowerCase() + "-" + levelCode + ".html";
}

function getCourseOfferPage(course, level) {
  var levelCode = level.slice(0, 2).toLowerCase();
  var offerPages = {
    Spanish: {
      a1: "a1-iniciacion.html",
      a2: "a2-basico.html",
      b1: "b1-intermedio.html",
      b2: "b2-intermedioalto.html",
      c1: "c1-avanzado.html",
      c2: "c2-muyavanzado.html"
    },
    Japanese: {
      a1: "a1-nyuumon.html",
      a2: "a2-n5.html",
      b1: "b1-n4.html"
    }
  };
  return offerPages[course] ? offerPages[course][levelCode] || null : null;
}

var courseBookingCalendarUrl = "https://calendar.google.com/calendar/appointments/schedules/AcZssZ0X-OClzhghuFtnUBo5BUVGjqcXLqfepU37dpRHVpPQsou2i0pjJe0G1sICSCCQ7U7twmr9g4Lo?gv=true";

function createCourseBookingTable(headers, cellValues, detailLines, calendarUrl, calendarTitle, calendarHeight, calendarId, signupUrl) {
  var table = document.createElement("table");
  table.className = "course-order-table";
  var headerRow = table.createTHead().insertRow();
  headers.forEach(function(label) {
    var header = document.createElement("th");
    header.textContent = label;
    headerRow.appendChild(header);
  });

  var row = table.createTBody().insertRow();
  cellValues.forEach(function(value) {
    var cell = row.insertCell();
    cell.textContent = value;
  });

  var priceCell = row.insertCell();
  var priceList = document.createElement("ul");
  detailLines.forEach(function(line) {
    var item = document.createElement("li");
    item.textContent = line;
    priceList.appendChild(item);
  });
  priceCell.appendChild(priceList);

  var reservationCell = row.insertCell();
  var orderButton = document.createElement("button");
  orderButton.type = "button";
  orderButton.className = "course-order-button";
  orderButton.textContent = "ORDER";
  orderButton.setAttribute("aria-controls", calendarId);
  orderButton.setAttribute("aria-expanded", "false");
  reservationCell.appendChild(orderButton);
  if (signupUrl) {
    var signupLink = document.createElement("a");
    signupLink.href = signupUrl;
    signupLink.target = "_blank";
    signupLink.rel = "noopener noreferrer";
    signupLink.textContent = "Join this course";
    reservationCell.appendChild(signupLink);
  }

  var calendarContainer = document.createElement("div");
  calendarContainer.id = calendarId;
  calendarContainer.hidden = true;
  calendarContainer.setAttribute("aria-label", calendarTitle);

  orderButton.addEventListener("click", function() {
    var isVisible = !calendarContainer.hidden;
    calendarContainer.hidden = isVisible;
    orderButton.setAttribute("aria-expanded", String(!isVisible));

    if (!isVisible && !calendarContainer.querySelector("iframe")) {
      var calendarFrame = document.createElement("iframe");
      calendarFrame.src = calendarUrl;
      calendarFrame.title = calendarTitle;
      calendarFrame.height = String(calendarHeight);
      if (calendarUrl.indexOf("/calendar/appointments/") !== -1) {
        calendarFrame.className = "course-appointment-calendar-frame";
      }
      calendarFrame.style.position = "static";
      calendarFrame.style.width = "100%";
      calendarFrame.style.height = calendarHeight + "px";
      calendarFrame.style.border = "0";
      calendarContainer.appendChild(calendarFrame);
    }

    if (!isVisible) {
      calendarContainer.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
  });

  return { table: table, calendarContainer: calendarContainer };
}

function formatGroupCourseDate(value) {
  var date = new Date(value + "T00:00:00Z");
  if (Number.isNaN(date.getTime())) {
    throw new Error("A group course has an invalid date.");
  }
  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    timeZone: "UTC"
  }).format(date);
}

function createGroupCourseBooking(course, index) {
  if (!course.calendarId || !Array.isArray(course.classDays) || !course.startsOn || !course.endsOn) {
    throw new Error("A group course is missing its calendar schedule.");
  }

  var signupUrl = null;
  if (course.availablePlaces > 0) {
    if (typeof course.signupUrl !== "string") {
      throw new Error("A group course with available places is missing its signup URL.");
    }
    signupUrl = new URL(course.signupUrl, window.location.href);
    if (signupUrl.protocol !== "https:") {
      throw new Error("A group course has an invalid signup URL.");
    }
  }

  var calendarUrl = new URL("https://calendar.google.com/calendar/embed");
  calendarUrl.searchParams.set("mode", "WEEK");
  calendarUrl.searchParams.set("ctz", "Europe/Warsaw");
  calendarUrl.searchParams.set("src", course.calendarId);

  var startDate = new Date(course.startsOn + "T00:00:00Z");
  var endDate = new Date(startDate);
  endDate.setUTCDate(endDate.getUTCDate() + 7);
  function formatCalendarDate(date) {
    return date.toISOString().slice(0, 10).replace(/-/g, "");
  }
  calendarUrl.searchParams.set(
    "dates",
    formatCalendarDate(startDate) + "/" + formatCalendarDate(endDate)
  );

  var calendarId = "course-booking-calendar-" +
    course.calendarId.replace(/[^a-z0-9-]/gi, "-") + "-" + index;
  return createCourseBookingTable(
    ["Course type", "Class days", "Time (Warsaw)", "Start and End date", "Class capacity", "Reservation"],
    [
      "Group course",
      course.classDays.join(" & "),
      course.startTime || "See calendar",
      formatGroupCourseDate(course.startsOn) + " - " + formatGroupCourseDate(course.endsOn)
    ],
    [
      "Minimum: " + course.minimumStudents + " students",
      "Maximum: " + course.maximumStudents + " students",
      "Currently enrolled: " + course.enrolledStudents,
      "Available places: " + course.availablePlaces
    ],
    calendarUrl.href,
    course.title + " group course availability",
    600,
    calendarId,
    signupUrl ? signupUrl.href : null
  );
}

function loadGroupCourseAvailability() {
  return fetch("confirmed-courses.json", { cache: "no-store" })
    .then(function(response) {
      if (!response.ok) {
        throw new Error("Unable to load group course availability: " + response.status);
      }
      return response.json();
    })
    .then(function(data) {
      if (!data ||
        !Array.isArray(data.confirmedCourses) ||
        !Array.isArray(data.pendingCourses)) {
        throw new Error("The group course availability data is invalid.");
      }
      var courses = data.confirmedCourses.concat(data.pendingCourses);
      if (!courses.every(function(course) {
        return course &&
          typeof course.calendarId === "string" &&
          Array.isArray(course.classDays) &&
          typeof course.startsOn === "string" &&
          typeof course.endsOn === "string";
      })) {
        throw new Error("The group course schedule data is invalid.");
      }
      return { courses: courses, unavailable: false };
    })
    .catch(function(error) {
      console.error("Error loading group course availability:", error);
      return { courses: [], unavailable: true };
    });
}

function clearLanguageCourseContent() {
  languageCourseRequestId++;
  if (window.resetSiteBreadcrumbs) window.resetSiteBreadcrumbs();
  setCourseSelectionActive(false);

  var container = document.getElementById("language-course-content");
  if (container) {
    container.hidden = true;
    container.replaceChildren();
  }

  var panel = document.getElementById("courses-panel");
  if (panel) panel.classList.remove("is-expanded");
  updateTourSelection();
}

function setCourseSelectionActive(active) {
  var boxes = document.querySelector(".offer-boxes");
  var toursPanel = document.getElementById("tours-panel");
  if (boxes) {
    boxes.classList.toggle("has-course-selection", active);
    if (active) boxes.classList.remove("has-tour-selection");
  }
  if (toursPanel) toursPanel.hidden = active;
}

function setTourSelectionActive(active) {
  var boxes = document.querySelector(".offer-boxes");
  var coursesPanel = document.getElementById("courses-panel");
  if (boxes) {
    boxes.classList.toggle("has-tour-selection", active);
    if (active) boxes.classList.remove("has-course-selection");
  }
  if (coursesPanel) coursesPanel.hidden = active;
}

function displayLanguageCourse(course, level) {
  var container = document.getElementById("language-course-content");
  var panel = document.getElementById("courses-panel");
  var coursePage = getLanguageCoursePage(course, level);
  if (!container || !panel || !coursePage) return false;

  clearLanguageCourseContent();
  clearDiagnosticTest();
  setCourseSelectionActive(true);
  var requestId = languageCourseRequestId;
  container.hidden = false;
  container.textContent = "Loading course content...";

  var offerPage = getCourseOfferPage(course, level);
  var isLanguageCourse = ["English", "Spanish", "Japanese"].indexOf(course) !== -1;
  var courseRequest = fetch(coursePage).then(function(response) {
    if (!response.ok) {
      throw new Error("Unable to load " + coursePage + ": " + response.status);
    }
    return response.text();
  });
  var offerRequest = offerPage ? fetch(offerPage).then(function(response) {
    if (!response.ok) {
      throw new Error("Unable to load " + offerPage + ": " + response.status);
    }
    return response.text();
  }) : Promise.resolve(null);
  var availabilityRequest = isLanguageCourse
    ? loadGroupCourseAvailability()
    : Promise.resolve({ courses: [], unavailable: false });

  Promise.all([courseRequest, offerRequest, availabilityRequest])
    .then(function(pages) {
      if (requestId !== languageCourseRequestId) return;

      var courseDocument = new DOMParser().parseFromString(pages[0], "text/html");
      var practiceArticle = courseDocument.querySelector("main .img-info");
      if (!practiceArticle) {
        throw new Error("The course page is missing its content: " + coursePage);
      }

      var offerArticle = null;
      if (pages[1]) {
        var offerDocument = new DOMParser().parseFromString(pages[1], "text/html");
        offerArticle = offerDocument.querySelector("main .img-info");
        if (!offerArticle) {
          throw new Error("The course offer page is missing its content: " + offerPage);
        }
      }

      var courseContent = (offerArticle || practiceArticle).cloneNode(true);
      courseContent.querySelectorAll("#results, .course-selection, h1").forEach(function(element) {
        element.remove();
      });
      var individualBooking = null;
      var groupBookings = [];
      if (isLanguageCourse) {
        individualBooking = createCourseBookingTable(
          ["Course type", "Date", "60-min price", "Reservation"],
          ["Online individual", "Upon agreement. Click on 'Order' and book your first lesson from the calendar"],
          ["Price: 110zł/hr"],
          courseBookingCalendarUrl,
          "Dostępność Rodrigo",
          760,
          "course-booking-calendar-individual"
        );
        groupBookings = pages[2].courses.filter(function(groupCourse) {
          return groupCourse.language === course &&
            groupCourse.level === level.slice(0, 2).toUpperCase();
        }).map(function(groupCourse, index) {
          return createGroupCourseBooking(groupCourse, index);
        });
      }

      if (offerArticle) {
        var sourceOrderButton = courseContent.querySelector("#order");
        var bookingTable = sourceOrderButton && sourceOrderButton.closest("table");
        if (!bookingTable) {
          throw new Error("The course offer page is missing its booking table: " + offerPage);
        }
        bookingTable.replaceWith(individualBooking.table);

        var readMoreButton = Array.from(courseContent.querySelectorAll("button")).find(function(button) {
          return button.textContent.trim().toLowerCase() === "read more";
        });
        var introductionParagraph = readMoreButton && readMoreButton.closest("p");
        var readMoreContent = Array.from(courseContent.querySelectorAll('[id^="content"]')).find(function(content) {
          return content.style.display === "none";
        });
        if (!readMoreButton || !introductionParagraph || !readMoreContent) {
          throw new Error("The course offer page is missing its introduction or Read More content: " + offerPage);
        }

        var introduction = introductionParagraph.cloneNode(true);
        introduction.querySelectorAll("button").forEach(function(button) {
          button.remove();
        });
        readMoreContent.insertBefore(introduction, readMoreContent.firstChild);

        var bookingElements = [individualBooking.table, individualBooking.calendarContainer];
        groupBookings.forEach(function(groupBooking) {
          bookingElements.push(groupBooking.table, groupBooking.calendarContainer);
        });
        if (pages[2].unavailable) {
          var availabilityMessage = document.createElement("p");
          availabilityMessage.setAttribute("role", "status");
          availabilityMessage.textContent = "Group course availability is temporarily unavailable.";
          bookingElements.push(availabilityMessage);
        }
        introductionParagraph.before.apply(introductionParagraph, bookingElements);
        var lastCalendar = groupBookings.length
          ? groupBookings[groupBookings.length - 1]
          : individualBooking;
        lastCalendar.calendarContainer.after(readMoreButton);
        introductionParagraph.remove();

        courseContent.querySelectorAll('[id^="form-"]').forEach(function(form) {
          var formWrapper = form.closest(".responsive");
          if (formWrapper && !formWrapper.querySelector("table")) {
            formWrapper.remove();
          } else {
            form.remove();
          }
        });
      } else if (isLanguageCourse) {
        var languageBookingElements = [individualBooking.table, individualBooking.calendarContainer];
        groupBookings.forEach(function(groupBooking) {
          languageBookingElements.push(groupBooking.table, groupBooking.calendarContainer);
        });
        if (pages[2].unavailable) {
          var groupAvailabilityMessage = document.createElement("p");
          groupAvailabilityMessage.setAttribute("role", "status");
          groupAvailabilityMessage.textContent = "Group course availability is temporarily unavailable.";
          languageBookingElements.push(groupAvailabilityMessage);
        }

        var courseIntroduction = courseContent.querySelector("p");
        if (courseIntroduction) {
          courseIntroduction.before.apply(courseIntroduction, languageBookingElements);
        } else {
          courseContent.append.apply(courseContent, languageBookingElements);
        }
      }

      if (offerArticle) {
        courseContent.querySelectorAll(".responsive").forEach(function(wrapper) {
          wrapper.style.paddingBottom = "0";
        });

        var practiceContent = practiceArticle.cloneNode(true);
        practiceContent.querySelectorAll("#results, .course-selection, h1").forEach(function(element) {
          element.remove();
        });

        var practiceTitle = practiceContent.querySelector("h2");
        if (practiceTitle) {
          var practiceDescription = practiceTitle.nextElementSibling;
          practiceTitle.remove();
          if (practiceDescription && practiceDescription.tagName === "P") {
            practiceDescription.remove();
          }
        }

        while (practiceContent.firstChild) {
          courseContent.appendChild(practiceContent.firstChild);
        }
      }
      container.replaceChildren(courseContent);
      if (window.updateSiteBreadcrumbs) {
        var levelLabel = course === "Piano" ? level : level.split("(")[0].trim();
        window.updateSiteBreadcrumbs([
          { label: "Offer", href: "/offer.html" },
          { label: course, href: "/" + course.toLowerCase() + ".html" },
          { label: levelLabel }
        ], courseContent.querySelector("h2"));
      }
    })
    .catch(function(error) {
      if (requestId !== languageCourseRequestId) return;

      container.textContent = "The course content could not be loaded. Please try again.";
      console.error("Error loading course content:", error);
    });

  return true;
}

function updateTourSelection() {
  var place = document.getElementById("tour-place");
  var tour = document.getElementById("tour-type");
  var panel = document.getElementById("tours-panel");
  var summary = document.getElementById("tour-selection-summary");
  if (!place || !tour || !panel || !summary) return;

  var hasSelection = place.value !== "" && tour.value !== "";
  panel.classList.toggle("is-expanded", hasSelection);
  summary.hidden = !hasSelection;
  summary.textContent = hasSelection ? place.value + " — " + tour.value : "";
  setTourSelectionActive(hasSelection);

  if (hasSelection && window.updateSiteBreadcrumbs) {
    window.updateSiteBreadcrumbs([
      { label: "Offer", href: "/offer.html" },
      { label: place.value, href: "/maps.html" },
      { label: tour.value }
    ], summary);
  } else if (window.resetSiteBreadcrumbs) {
    window.resetSiteBreadcrumbs();
  }
}

function initializeTourSelection() {
  var place = document.getElementById("tour-place");
  var tour = document.getElementById("tour-type");
  if (!place || !tour) return;

  var placeValues = {
    ojcow: "Ojców",
    zakrzowek: "Zakrzówek"
  };
  var tourValues = {
    "hiking-level-1": "Hiking level 1",
    "hiking-level-2": "Hiking level 2",
    "biking-level-1": "Biking level 1",
    "biking-level-2": "Biking level 2"
  };
  var params = new URLSearchParams(window.location.search);
  var selectedPlace = placeValues[params.get("place")];
  var selectedTour = tourValues[params.get("tour")];
  if (!selectedPlace || !selectedTour) return;

  place.value = selectedPlace;
  tour.value = selectedTour;
  updateTourSelection();
}

function courseLevel(preferredLevel) {
  var course = document.getElementById("input").value;
  var lang = document.documentElement.lang || 'en';

  if (!preferredLevel && course !== "select course" && course !== "select language") {
    localStorage.setItem("selectedCourse", course);
    localStorage.removeItem("selectedLevel");
  }
  
  if (!['en', 'es', 'pl', 'ja'].includes(lang)) {
    lang = 'en';
  }

  var uiTexts = {
    en: { select: "select level", test: "✨ Diagnostic test" },
    es: { select: "seleccionar nivel", test: "✨ Test de diagnóstico" },
    pl: { select: "wybierz poziom", test: "✨ Test diagnostyczny" },
    ja: { select: "レベルを選択", test: "✨ 診断テスト" }
  };

  var courseLevels = {
    Spanish: {
      en: ["A1(introductory)", "A2(basic)", "B1(intermediate)", "B2(upper-intermediate)", "C1(advanced)", "C2(very advanced)"],
      es: ["A1(iniciación)", "A2(básico)", "B1(intermedio)", "B2(intermedio alto)", "C1(avanzado)", "C2(muy avanzado)"],
      pl: ["A1(początkowy)", "A2(podstawowy)", "B1(średnio zaawansowany)", "B2(wyższy średnio zaawansowany)", "C1(zaawansowany)", "C2(biegły)"],
      ja: ["A1(入門)", "A2(初級)", "B1(中級)", "B2(中上級)", "C1(上級)", "C2(最上級)"]
    },
    Japanese: {
      en: ["A1(introductory)", "A2(N5)", "B1(N4)", "B2(N3)", "C1(N2)", "C2(N1)"],
      es: ["A1(introductorio)", "A2(N5)", "B1(N4)", "B2(N3)", "C1(N2)", "C2(N1)"],
      pl: ["A1(wprowadzający)", "A2(N5)", "B1(N4)", "B2(N3)", "C1(N2)", "C2(N1)"],
      ja: ["A1(入門)", "A2(N5)", "B1(N4)", "B2(N3)", "C1(N2)", "C2(N1)"]
    },
    English: {
      en: ["A1(introductory)", "A2(basic)", "B1(intermediate)", "B2(upper-intermediate)", "C1(advanced)", "C2(very advanced)"],
      es: ["A1(introductorio)", "A2(básico)", "B1(intermedio)", "B2(intermedio alto)", "C1(avanzado)", "C2(very advanced)"],
      pl: ["A1(początkowy)", "A2(podstawowy)", "B1(średnio zaawansowany)", "B2(wyższy średnio zaawansowany)", "C1(zaawansowany)", "C2(bardzo zaawansowany)"],
      ja: ["A1(入門)", "A2(初級)", "B1(中級)", "B2(中上級)", "C1(上級)", "C2(最上級)"]
    },
    Piano: {
      en: ["Beginner", "Basic"],
      es: ["Principiante", "Básico"],
      pl: ["Początkujący", "Podstawowy"],
      ja: ["初心者", "基本"]
    }
  };

  var baseValues = {
    Spanish: ["A1(iniciación)", "A2(básico)", "B1(intermedio)", "B2(intermedio alto)", "C1(avanzado)", "C2(muy avanzado)"],
    Japanese: ["A1(入門)", "A2(N5)", "B1(N4)", "B2(N3)", "C1(N2)", "C2(N1)"],
    English: ["A1(introductory)", "A2(basic)", "B1(intermediate)", "B2(upper-intermediate)", "C1(advanced)", "C2(very advanced)"],
    Piano: ["Beginner", "Basic"]
  };

  var options = [{ val: "select level", text: uiTexts[lang].select }];

  if (courseLevels[course]) {
    var levelsTexts = courseLevels[course][lang];
    var levelsValues = baseValues[course];

    for (var i = 0; i < levelsTexts.length; i++) {
      options.push({
        val: levelsValues[i],
        text: levelsTexts[i]
      });
    }

    if (course === "Spanish" || course === "Japanese" || course === "English") {
      options.push({
        val: "diagnostic-test-" + course.toLowerCase(),
        text: uiTexts[lang].test
      });
    }
  }

  var string = "";
  for (var j = 0; j < options.length; j++) {
    // Añadimos una clase o atributo especial para el test si es necesario
    var isTest = options[j].val.includes("diagnostic-test");
    string += "<option value=\"" + options[j].val + "\"" + (isTest ? " style=\"font-weight:bold;\"" : "") + ">" + options[j].text + "</option>";
  }
  document.getElementById("output").innerHTML = string;

  if (preferredLevel) {
    document.getElementById("output").value = preferredLevel;
    displayDiagnosticTest(preferredLevel);
  } else {
    clearDiagnosticTest();
    clearLanguageCourseContent();
  }
}

function courseRedirect() {
  var course = document.getElementById("input").value;
  var level = document.getElementById("output").value;

  if (level === "select level" || course === "select course" || course === "select language") {
    clearDiagnosticTest();
    clearLanguageCourseContent();
    return;
  }

  localStorage.setItem("selectedCourse", course);
  localStorage.setItem("selectedLevel", level);

  if (diagnosticTestPages[level]) {
    if (!document.getElementById("diagnostic-test-container")) {
      location.replace(diagnosticTestPages[level]);
    } else {
      displayDiagnosticTest(level);
    }
    return;
  }

  if (displayLanguageCourse(course, level)) return;

  if (course === "Spanish") {
    if (level === "A1(iniciación)") location.replace("a1-iniciacion.html");
    else if (level === "A2(básico)") location.replace("a2-basico.html");
    else if (level === "B1(intermedio)") location.replace("b1-intermedio.html");
    else if (level === "B2(intermedio alto)") location.replace("b2-intermedioalto.html");
    else if (level === "C1(avanzado)") location.replace("c1-avanzado.html");
    else if (level === "C2(muy avanzado)") location.replace("c2-muyavanzado.html");
  } else if (course === "Japanese") {
    if (level === "A1(入門)") location.replace("a1-nyuumon.html");
    else if (level === "A2(N5)") location.replace("a2-n5.html");
    else if (level === "B1(N4)") location.replace("b1-n4.html");
    else if (level === "B2(N3)") location.replace("b2-n3.html");
    else if (level === "C1(N2)") location.replace("c1-n2.html");
    else if (level === "C2(N1)") location.replace("c2-n1.html");
  } else if (course === "English") {
    if (level === "A1(introductory)") location.replace("a1-introductory.html");
    else if (level === "A2(basic)") location.replace("a2-basic.html");
    else if (level === "B1(intermediate)") location.replace("b1-intermediate.html");
    else if (level === "B2(upper-intermediate)") location.replace("b2-upperintermediate.html");
    else if (level === "C1(advanced)") location.replace("c1-advanced.html");
    else if (level === "C2(very advanced)") location.replace("c2-veryadvanced.html");
  } else if (course === "Piano") {
    if (level === "Beginner") location.replace("beginner.html");
    else if (level === "Basic") location.replace("basic.html");
  }
}

function initializeCourseSelection() {
  var input = document.getElementById("input");
  var output = document.getElementById("output");
  if (!input || !output) return;

  var filename = window.location.pathname.split("/").pop();
  var pageSelections = {
    "a1-iniciacion.html": ["Spanish", "A1(iniciación)"],
    "a1-iniciacion2.html": ["Spanish", "A1(iniciación)"],
    "a1-introductory.html": ["English", "A1(introductory)"],
    "a1-introductory2.html": ["English", "A1(introductory)"],
    "a1-nyuumon.html": ["Japanese", "A1(入門)"],
    "a1-nyuumon2.html": ["Japanese", "A1(入門)"],
    "a2-basic.html": ["English", "A2(basic)"],
    "a2-basic2.html": ["English", "A2(basic)"],
    "a2-basico.html": ["Spanish", "A2(básico)"],
    "a2-basico2.html": ["Spanish", "A2(básico)"],
    "a2-n5.html": ["Japanese", "A2(N5)"],
    "a2-n52.html": ["Japanese", "A2(N5)"],
    "b1-intermediate2.html": ["English", "B1(intermediate)"],
    "b1-intermedio.html": ["Spanish", "B1(intermedio)"],
    "b1-intermedio2.html": ["Spanish", "B1(intermedio)"],
    "b1-n4.html": ["Japanese", "B1(N4)"],
    "b1-n42.html": ["Japanese", "B1(N4)"],
    "b2-intermedioalto.html": ["Spanish", "B2(intermedio alto)"],
    "b2-intermedioalto2.html": ["Spanish", "B2(intermedio alto)"],
    "b2-n3.html": ["Japanese", "B2(N3)"],
    "b2-n32.html": ["Japanese", "B2(N3)"],
    "b2-upperintermediate.html": ["English", "B2(upper-intermediate)"],
    "b2-upperintermediate2.html": ["English", "B2(upper-intermediate)"],
    "c1-advanced.html": ["English", "C1(advanced)"],
    "c1-advanced2.html": ["English", "C1(advanced)"],
    "c1-avanzado.html": ["Spanish", "C1(avanzado)"],
    "c1-avanzado2.html": ["Spanish", "C1(avanzado)"],
    "c1-n2.html": ["Japanese", "C1(N2)"],
    "c1-n22.html": ["Japanese", "C1(N2)"],
    "c2-muyavanzado.html": ["Spanish", "C2(muy avanzado)"],
    "c2-muyavanzado2.html": ["Spanish", "C2(muy avanzado)"],
    "c2-n1.html": ["Japanese", "C2(N1)"],
    "c2-n12.html": ["Japanese", "C2(N1)"],
    "c2-veryadvanced.html": ["English", "C2(very advanced)"],
    "c2-veryadvanced2.html": ["English", "C2(very advanced)"],
    "beginner.html": ["Piano", "Beginner"],
    "beginner2.html": ["Piano", "Beginner"],
    "intermediate.html": ["Piano", "Basic"],
    "intermediate2.html": ["Piano", "Basic"]
  };

  var selection = pageSelections[filename];
  if (!selection && filename === "offer.html") {
    var offerParams = new URLSearchParams(window.location.search);
    var requestedLevel = offerParams.get("level");
    var diagnosticCourses = {
      "diagnostic-test-spanish": "Spanish",
      "diagnostic-test-japanese": "Japanese",
      "diagnostic-test-english": "English"
    };
    if (diagnosticCourses[requestedLevel]) {
      selection = [diagnosticCourses[requestedLevel], requestedLevel];
    } else {
      var requestedCourse = offerParams.get("course");
      if (requestedCourse && requestedLevel) {
        input.value = requestedCourse;
        courseLevel();
        var matchingLevel = Array.from(output.options).find(function(option) {
          return option.value.toLowerCase() === requestedLevel.toLowerCase() ||
            option.value.slice(0, 2).toLowerCase() === requestedLevel.toLowerCase();
        });
        if (matchingLevel) {
          output.value = matchingLevel.value;
          courseRedirect();
        }
        return;
      }
    }
  }

  if (!selection && filename !== "offer.html") {
    var savedCourse = localStorage.getItem("selectedCourse");
    var savedLevel = localStorage.getItem("selectedLevel");
    if (savedCourse && savedLevel) {
      selection = [savedCourse, savedLevel];
    }
  }

  if (!selection) return;

  input.value = selection[0];
  courseLevel(selection[1]);
}

window.addEventListener("DOMContentLoaded", initializeCourseSelection);
window.addEventListener("DOMContentLoaded", initializeTourSelection);

// document.addEventListener("DOMContentLoaded", () => {
//   const params = new URLSearchParams(window.location.search);
//   const highlightTerm = params.get("highlight");
  
//   if (highlightTerm) {
//     const regex = new RegExp(`(${highlightTerm.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, "gi");
//     const mainEl = document.querySelector("main");
//     if (mainEl) {
//       mainEl.innerHTML = mainEl.innerHTML.replace(regex, '<mark>$1</mark>');
//       const firstMark = mainEl.querySelector("mark");
//       if (firstMark) {
//         setTimeout(() => {
//           firstMark.scrollIntoView({ behavior: "smooth", block: "center" });
//         }, 300);
//       }
//     }
//   }
// });

function toggleContent1() {
  // Get the DOM reference
  var contentId = document.getElementById("content1");
  // Toggle
  contentId.style.display == "block" ? contentId.style.display = "none" :
contentId.style.display = "block";
}


function toggleContent2() {
  // Get the DOM reference
  var contentId = document.getElementById("content2");
  // Toggle
  contentId.style.display == "block" ? contentId.style.display = "none" :
contentId.style.display = "block";
}

function toggleContent3() {
  // Get the DOM reference
  var contentId = document.getElementById("content3");
  // Toggle
  contentId.style.display == "block" ? contentId.style.display = "none" :
contentId.style.display = "block";
}

function toggleContent4() {
  // Get the DOM reference
  var contentId = document.getElementById("content4");
  // Toggle
  contentId.style.display == "block" ? contentId.style.display = "none" :
contentId.style.display = "block";
}

function toggleContent5() {
  // Get the DOM reference
  var contentId = document.getElementById("content5");
  // Toggle
  contentId.style.display == "block" ? contentId.style.display = "none" :
contentId.style.display = "block";
}

function toggleContent6() {
  // Get the DOM reference
  var contentId = document.getElementById("content6");
  // Toggle
  contentId.style.display == "block" ? contentId.style.display = "none" :
contentId.style.display = "block";
}

function toggleContent7() {
  // Get the DOM reference
  var contentId = document.getElementById("content7");
  // Toggle
  contentId.style.display == "block" ? contentId.style.display = "none" :
contentId.style.display = "block";
}

function toggleContent8() {
  // Get the DOM reference
  var contentId = document.getElementById("content8");
  // Toggle
  contentId.style.display == "block" ? contentId.style.display = "none" :
contentId.style.display = "block";
}

function toggleContent9() {
  // Get the DOM reference
  var contentId = document.getElementById("content9");
  // Toggle
  contentId.style.display == "block" ? contentId.style.display = "none" :
contentId.style.display = "block";
}

function toggleContent10() {
  // Get the DOM reference
  var contentId = document.getElementById("content10");
  // Toggle
  contentId.style.display == "block" ? contentId.style.display = "none" :
contentId.style.display = "block";
}

function toggleContent11() {
  // Get the DOM reference
  var contentId = document.getElementById("content11");
  // Toggle
  contentId.style.display == "block" ? contentId.style.display = "none" :
contentId.style.display = "block";
}

function toggleContent12() {
  // Get the DOM reference
  var contentId = document.getElementById("content12");
  // Toggle
  contentId.style.display == "block" ? contentId.style.display = "none" :
contentId.style.display = "block";
}

function toggleContent13() {
  // Get the DOM reference
  var contentId = document.getElementById("content13");
  // Toggle
  contentId.style.display == "block" ? contentId.style.display = "none" :
contentId.style.display = "block";
}

function toggleContent14() {
  // Get the DOM reference
  var contentId = document.getElementById("content14");
  // Toggle
  contentId.style.display == "block" ? contentId.style.display = "none" :
contentId.style.display = "block";
}

function toggleContent15() {
  // Get the DOM reference
  var contentId = document.getElementById("content15");
  // Toggle
  contentId.style.display == "block" ? contentId.style.display = "none" :
contentId.style.display = "block";
}

function toggleContent16() {
  // Get the DOM reference
  var contentId = document.getElementById("content16");
  // Toggle
  contentId.style.display == "block" ? contentId.style.display = "none" :
contentId.style.display = "block";
}

function toggleContent17() {
  // Get the DOM reference
  var contentId = document.getElementById("content17");
  // Toggle
  contentId.style.display == "block" ? contentId.style.display = "none" :
contentId.style.display = "block";
}

function toggleContent18() {
  // Get the DOM reference
  var contentId = document.getElementById("content18");
  // Toggle
  contentId.style.display == "block" ? contentId.style.display = "none" :
contentId.style.display = "block";
}

function toggleContent19() {
  // Get the DOM reference
  var contentId = document.getElementById("content19");
  // Toggle
  contentId.style.display == "block" ? contentId.style.display = "none" :
contentId.style.display = "block";
}

function toggleContent20() {
  // Get the DOM reference
  var contentId = document.getElementById("content20");
  // Toggle
  contentId.style.display == "block" ? contentId.style.display = "none" :
contentId.style.display = "block";
}

function toggleContent21() {
  // Get the DOM reference
  var contentId = document.getElementById("content21");
  // Toggle
  contentId.style.display == "block" ? contentId.style.display = "none" :
contentId.style.display = "block";
}

function toggleContent22() {
  // Get the DOM reference
  var contentId = document.getElementById("content22");
  // Toggle
  contentId.style.display == "block" ? contentId.style.display = "none" :
contentId.style.display = "block";
}

function toggleContent23() {
  // Get the DOM reference
  var contentId = document.getElementById("content23");
  // Toggle
  contentId.style.display == "block" ? contentId.style.display = "none" :
contentId.style.display = "block";
}

function toggleContent24() {
  // Get the DOM reference
  var contentId = document.getElementById("content24");
  // Toggle
  contentId.style.display == "block" ? contentId.style.display = "none" :
contentId.style.display = "block";
}

function toggleContent25() {
  // Get the DOM reference
  var contentId = document.getElementById("content25");
  // Toggle
  contentId.style.display == "block" ? contentId.style.display = "none" :
contentId.style.display = "block";
}

function toggleContent26() {
  // Get the DOM reference
  var contentId = document.getElementById("content26");
  // Toggle
  contentId.style.display == "block" ? contentId.style.display = "none" :
contentId.style.display = "block";
}
function toggleContent27() {
  // Get the DOM reference
  var contentId = document.getElementById("content27");
  // Toggle
  contentId.style.display == "block" ? contentId.style.display = "none" :
contentId.style.display = "block";
}
function toggleContent28() {
  // Get the DOM reference
  var contentId = document.getElementById("content28");
  // Toggle
  contentId.style.display == "block" ? contentId.style.display = "none" :
contentId.style.display = "block";
}
function toggleContent29() {
  // Get the DOM reference
  var contentId = document.getElementById("content29");
  // Toggle
  contentId.style.display == "block" ? contentId.style.display = "none" :
contentId.style.display = "block";
}
function toggleContent30() {
  // Get the DOM reference
  var contentId = document.getElementById("content30");
  // Toggle
  contentId.style.display == "block" ? contentId.style.display = "none" :
contentId.style.display = "block";
}
function toggleContent31() {
  // Get the DOM reference
  var contentId = document.getElementById("content31");
  // Toggle
  contentId.style.display == "block" ? contentId.style.display = "none" :
contentId.style.display = "block";
}
function toggleContent32() {
  // Get the DOM reference
  var contentId = document.getElementById("content32");
  // Toggle
  contentId.style.display == "block" ? contentId.style.display = "none" :
contentId.style.display = "block";
}
function toggleContent33() {
  // Get the DOM reference
  var contentId = document.getElementById("content33");
  // Toggle
  contentId.style.display == "block" ? contentId.style.display = "none" :
contentId.style.display = "block";
}

function toggleContent34() {
  // Get the DOM reference
  var contentId = document.getElementById("content34");
  // Toggle
  contentId.style.display == "block" ? contentId.style.display = "none" :
contentId.style.display = "block";
}

function toggleContent35() {
  // Get the DOM reference
  var contentId = document.getElementById("content35");
  // Toggle
  contentId.style.display == "block" ? contentId.style.display = "none" :
contentId.style.display = "block";
}

function toggleContent36() {
  // Get the DOM reference
  var contentId = document.getElementById("content36");
  // Toggle
  contentId.style.display == "block" ? contentId.style.display = "none" :
contentId.style.display = "block";
}

function toggleContent37() {
  // Get the DOM reference
  var contentId = document.getElementById("content37");
  // Toggle
  contentId.style.display == "block" ? contentId.style.display = "none" :
contentId.style.display = "block";
}

function toggleContent38() {
  // Get the DOM reference
  var contentId = document.getElementById("content38");
  // Toggle
  contentId.style.display == "block" ? contentId.style.display = "none" :
contentId.style.display = "block";
}

function toggleContent39() {
  // Get the DOM reference
  var contentId = document.getElementById("content39");
  // Toggle
  contentId.style.display == "block" ? contentId.style.display = "none" :
contentId.style.display = "block";
}

function toggleContent40() {
  // Get the DOM reference
  var contentId = document.getElementById("content40");
  // Toggle
  contentId.style.display == "block" ? contentId.style.display = "none" :
contentId.style.display = "block";
}
function toggleContent41() {
  // Get the DOM reference
  var contentId = document.getElementById("content41");
  // Toggle
  contentId.style.display == "block" ? contentId.style.display = "none" :
contentId.style.display = "block";
}
function toggleContent42() {
  // Get the DOM reference
  var contentId = document.getElementById("content42");
  // Toggle
  contentId.style.display == "block" ? contentId.style.display = "none" :
contentId.style.display = "block";
}
function toggleContent43() {
  // Get the DOM reference
  var contentId = document.getElementById("content43");
  // Toggle
  contentId.style.display == "block" ? contentId.style.display = "none" :
contentId.style.display = "block";
}
function toggleContent44() {
  // Get the DOM reference
  var contentId = document.getElementById("content44");
  // Toggle
  contentId.style.display == "block" ? contentId.style.display = "none" :
contentId.style.display = "block";
}
function toggleContent45() {
  // Get the DOM reference
  var contentId = document.getElementById("content45");
  // Toggle
  contentId.style.display == "block" ? contentId.style.display = "none" :
contentId.style.display = "block";
}
function toggleContent46() {
  // Get the DOM reference
  var contentId = document.getElementById("content46");
  // Toggle
  contentId.style.display == "block" ? contentId.style.display = "none" :
contentId.style.display = "block";
}
function toggleContent47() {
  // Get the DOM reference
  var contentId = document.getElementById("content47");
  // Toggle
  contentId.style.display == "block" ? contentId.style.display = "none" :
contentId.style.display = "block";
}

function toggleContent48() {
  // Get the DOM reference
  var contentId = document.getElementById("content48");
  // Toggle
  contentId.style.display == "block" ? contentId.style.display = "none" :
contentId.style.display = "block";
}

function toggleContent49() {
  // Get the DOM reference
  var contentId = document.getElementById("content49");
  // Toggle
  contentId.style.display == "block" ? contentId.style.display = "none" :
contentId.style.display = "block";
}

function toggleContent50() {
  // Get the DOM reference
  var contentId = document.getElementById("content50");
  // Toggle
  contentId.style.display == "block" ? contentId.style.display = "none" :
contentId.style.display = "block";
}

function toggleContent51() {
  // Get the DOM reference
  var contentId = document.getElementById("content51");
  // Toggle
  contentId.style.display == "block" ? contentId.style.display = "none" :
contentId.style.display = "block";
}

function toggleContent52() {
  // Get the DOM reference
  var contentId = document.getElementById("content52");
  // Toggle
  contentId.style.display == "block" ? contentId.style.display = "none" :
contentId.style.display = "block";
}

function toggleContent53() {
  // Get the DOM reference
  var contentId = document.getElementById("content53");
  // Toggle
  contentId.style.display == "block" ? contentId.style.display = "none" :
contentId.style.display = "block";
}

function toggleContent54() {
  // Get the DOM reference
  var contentId = document.getElementById("content54");
  // Toggle
  contentId.style.display == "block" ? contentId.style.display = "none" :
contentId.style.display = "block";
}

function toggleContent55() {
  // Get the DOM reference
  var contentId = document.getElementById("content55");
  // Toggle
  contentId.style.display == "block" ? contentId.style.display = "none" :
contentId.style.display = "block";
}

function toggleContent56() {
  // Get the DOM reference
  var contentId = document.getElementById("content56");
  // Toggle
  contentId.style.display == "block" ? contentId.style.display = "none" :
contentId.style.display = "block";
}

function toggleContent57() {
  // Get the DOM reference
  var contentId = document.getElementById("content57");
  // Toggle
  contentId.style.display == "block" ? contentId.style.display = "none" :
contentId.style.display = "block";
}
function toggleContent58() {
  // Get the DOM reference
  var contentId = document.getElementById("content58");
  // Toggle
  contentId.style.display == "block" ? contentId.style.display = "none" :
contentId.style.display = "block";
}

function toggleContent59() {
  // Get the DOM reference
  var contentId = document.getElementById("form-spaA1o");
  // Toggle
  contentId.style.display == "block" ? contentId.style.display = "none" :
contentId.style.display = "block"; window.scrollBy(0, 200);
}

function toggleContent60() {
  // Get the DOM reference
  var contentId = document.getElementById("content60");
  // Toggle
  contentId.style.display == "block" ? contentId.style.display = "none" :
contentId.style.display = "block"; window.scrollBy(0, 150);
}

function toggleContent61() {
  // Get the DOM reference
  var contentId = document.getElementById("form-spaA1s");
  // Toggle
  contentId.style.display == "block" ? contentId.style.display = "none" :
contentId.style.display = "block"; window.scrollBy(0, 200);
}

function toggleContent62() {
  // Get the DOM reference
  var contentId = document.getElementById("content62");
  // Toggle
  contentId.style.display == "block" ? contentId.style.display = "none" :
contentId.style.display = "block"; window.scrollBy(0, 150);
}

function toggleContent63() {
  // Get the DOM reference
  var contentId = document.getElementById("form-spaA2o");
  // Toggle
  contentId.style.display == "block" ? contentId.style.display = "none" :
contentId.style.display = "block"; window.scrollBy(0, 200);
}

function toggleContent64() {
  // Get the DOM reference
  var contentId = document.getElementById("content64");
  // Toggle
  contentId.style.display == "block" ? contentId.style.display = "none" :
contentId.style.display = "block"; window.scrollBy(0, 150);
}

function toggleContent65() {
  // Get the DOM reference
  var contentId = document.getElementById("form-spaA2s");
  // Toggle
  contentId.style.display == "block" ? contentId.style.display = "none" :
contentId.style.display = "block"; window.scrollBy(0, 200);
}

function toggleContent66() {
  // Get the DOM reference
  var contentId = document.getElementById("content66");
  // Toggle
  contentId.style.display == "block" ? contentId.style.display = "none" :
contentId.style.display = "block"; window.scrollBy(0, 150);
}

function toggleContent67() {
  // Get the DOM reference
  var contentId = document.getElementById("form-spaB1o");
  // Toggle
  contentId.style.display == "block" ? contentId.style.display = "none" :
contentId.style.display = "block"; window.scrollBy(0, 200);
}

function toggleContent68() {
  // Get the DOM reference
  var contentId = document.getElementById("content68");
  // Toggle
  contentId.style.display == "block" ? contentId.style.display = "none" :
contentId.style.display = "block"; window.scrollBy(0, 150);
}
function toggleContent69() {
  // Get the DOM reference
  var contentId = document.getElementById("form-spaB1s");
  // Toggle
  contentId.style.display == "block" ? contentId.style.display = "none" :
contentId.style.display = "block"; window.scrollBy(0, 200);
}

function toggleContent70() {
  // Get the DOM reference
  var contentId = document.getElementById("content70");
  // Toggle
  contentId.style.display == "block" ? contentId.style.display = "none" :
contentId.style.display = "block"; window.scrollBy(0, 150);
}
function toggleContent71() {
  // Get the DOM reference
  var contentId = document.getElementById("form-spaB2o");
  // Toggle
  contentId.style.display == "block" ? contentId.style.display = "none" :
contentId.style.display = "block"; window.scrollBy(0, 200);
}

function toggleContent72() {
  // Get the DOM reference
  var contentId = document.getElementById("content72");
  // Toggle
  contentId.style.display == "block" ? contentId.style.display = "none" :
contentId.style.display = "block"; window.scrollBy(0, 150);
}
function toggleContent73() {
  // Get the DOM reference
  var contentId = document.getElementById("form-spaB2s");
  // Toggle
  contentId.style.display == "block" ? contentId.style.display = "none" :
contentId.style.display = "block"; window.scrollBy(0, 200);
}

function toggleContent74() {
  // Get the DOM reference
  var contentId = document.getElementById("content74");
  // Toggle
  contentId.style.display == "block" ? contentId.style.display = "none" :
contentId.style.display = "block"; window.scrollBy(0, 150);
}
function toggleContent75() {
  // Get the DOM reference
  var contentId = document.getElementById("form-spaC1o");
  // Toggle
  contentId.style.display == "block" ? contentId.style.display = "none" :
contentId.style.display = "block"; window.scrollBy(0, 200);
}

function toggleContent76() {
  // Get the DOM reference
  var contentId = document.getElementById("content76");
  // Toggle
  contentId.style.display == "block" ? contentId.style.display = "none" :
contentId.style.display = "block"; window.scrollBy(0, 150);
}

function toggleContent77() {
  // Get the DOM reference
  var contentId = document.getElementById("form-spaC1s");
  // Toggle
  contentId.style.display == "block" ? contentId.style.display = "none" :
contentId.style.display = "block"; window.scrollBy(0, 200);
}

function toggleContent78() {
  // Get the DOM reference
  var contentId = document.getElementById("content78");
  // Toggle
  contentId.style.display == "block" ? contentId.style.display = "none" :
contentId.style.display = "block"; window.scrollBy(0, 150);
}

function toggleContent79() {
  // Get the DOM reference
  var contentId = document.getElementById("form-spaC2o");
  // Toggle
  contentId.style.display == "block" ? contentId.style.display = "none" :
contentId.style.display = "block"; window.scrollBy(0, 200);
}

function toggleContent80aaa() {
  // Get the DOM reference
  var contentId = document.getElementById("content80aa");
  // Toggle
  contentId.style.display == "block" ? contentId.style.display = "none" :
contentId.style.display = "block"; window.scrollBy(0, 150);
}

function toggleContent81() {
  // Get the DOM reference
  var contentId = document.getElementById("form-spaC2s");
  // Toggle
  contentId.style.display == "block" ? contentId.style.display = "none" :
contentId.style.display = "block"; window.scrollBy(0, 200);
}

function toggleContent82() {
  // Get the DOM reference
  var contentId = document.getElementById("content82");
  // Toggle
  contentId.style.display == "block" ? contentId.style.display = "none" :
contentId.style.display = "block"; window.scrollBy(0, 150);
}

function toggleContent83() {
  // Get the DOM reference
  var contentId = document.getElementById("form-japN6o");
  // Toggle
  contentId.style.display == "block" ? contentId.style.display = "none" :
contentId.style.display = "block"; window.scrollBy(0, 200);
}

function toggleContent84() {
  // Get the DOM reference
  var contentId = document.getElementById("content84");
  // Toggle
  contentId.style.display == "block" ? contentId.style.display = "none" :
contentId.style.display = "block"; window.scrollBy(0, 150);
}
function toggleContent85() {
  // Get the DOM reference
  var contentId = document.getElementById("form-japA1o");
  // Toggle
  contentId.style.display == "block" ? contentId.style.display = "none" :
contentId.style.display = "block"; window.scrollBy(0, 200);
}

function toggleContent86() {
  // Get the DOM reference
  var contentId = document.getElementById("content86");
  // Toggle
  contentId.style.display == "block" ? contentId.style.display = "none" :
contentId.style.display = "block"; window.scrollBy(0, 150);
}

function toggleContent87() {
  // Get the DOM reference
  var contentId = document.getElementById("form-japA1s");
  // Toggle
  contentId.style.display == "block" ? contentId.style.display = "none" :
contentId.style.display = "block"; window.scrollBy(0, 200);
}

function toggleContent88() {
  // Get the DOM reference
  var contentId = document.getElementById("content88");
  // Toggle
  contentId.style.display == "block" ? contentId.style.display = "none" :
contentId.style.display = "block"; window.scrollBy(0, 150);
}
function toggleContent89() {
  // Get the DOM reference
  var contentId = document.getElementById("form-japA2o");
  // Toggle
  contentId.style.display == "block" ? contentId.style.display = "none" :
contentId.style.display = "block"; window.scrollBy(0, 200);
}

function toggleContent90() {
  // Get the DOM reference
  var contentId = document.getElementById("content90");
  // Toggle
  contentId.style.display == "block" ? contentId.style.display = "none" :
contentId.style.display = "block"; window.scrollBy(0, 150);
}
function toggleContent91() {
  // Get the DOM reference
  var contentId = document.getElementById("form-japA2s");
  // Toggle
  contentId.style.display == "block" ? contentId.style.display = "none" :
contentId.style.display = "block"; window.scrollBy(0, 200);
}

function toggleContent92() {
  // Get the DOM reference
  var contentId = document.getElementById("content92");
  // Toggle
  contentId.style.display == "block" ? contentId.style.display = "none" :
contentId.style.display = "block"; window.scrollBy(0, 150);
}

function toggleContent93() {
  // Get the DOM reference
  var contentId = document.getElementById("form-japB1o");
  // Toggle
  contentId.style.display == "block" ? contentId.style.display = "none" :
contentId.style.display = "block"; window.scrollBy(0, 200);
}

function toggleContent94() {
  // Get the DOM reference
  var contentId = document.getElementById("content94");
  // Toggle
  contentId.style.display == "block" ? contentId.style.display = "none" :
contentId.style.display = "block"; window.scrollBy(0, 150);
}
function toggleContent95() {
  // Get the DOM reference
  var contentId = document.getElementById("form-japB1s");
  // Toggle
  contentId.style.display == "block" ? contentId.style.display = "none" :
contentId.style.display = "block"; window.scrollBy(0, 200);
}

function toggleContent96() {
  // Get the DOM reference
  var contentId = document.getElementById("content96");
  // Toggle
  contentId.style.display == "block" ? contentId.style.display = "none" :
contentId.style.display = "block"; window.scrollBy(0, 150);
}

function toggleContent97() {
  // Get the DOM reference
  var contentId = document.getElementById("content97");
  // Toggle
  contentId.style.display == "block" ? contentId.style.display = "none" :
contentId.style.display = "block"; window.scrollBy(0, 150);
}

function toggleContent98() {
  // Get the DOM reference
  var contentId = document.getElementById("content98");
  // Toggle
  contentId.style.display == "block" ? contentId.style.display = "none" :
contentId.style.display = "block"; window.scrollBy(0, 150);
}

function toggleContent99() {
  // Get the DOM reference
  var contentId = document.getElementById("content99");
  // Toggle
  contentId.style.display == "block" ? contentId.style.display = "none" :
contentId.style.display = "block"; window.scrollBy(0, 150);
}


function toggleContent100() {
  // Get the DOM reference
  var contentId = document.getElementById("content100");
  // Toggle
  contentId.style.display == "block" ? contentId.style.display = "none" :
contentId.style.display = "block"; window.scrollBy(0, 150);
}

function toggleContent101() {
  // Get the DOM reference
  var contentId = document.getElementById("content101");
  // Toggle
  contentId.style.display == "block" ? contentId.style.display = "none" :
contentId.style.display = "block"; window.scrollBy(0, 150);
}

function toggleContent102() {
  // Get the DOM reference
  var contentId = document.getElementById("content102");
  // Toggle
  contentId.style.display == "block" ? contentId.style.display = "none" :
contentId.style.display = "block"; window.scrollBy(0, 150);
}

function toggleContent103() {
  // Get the DOM reference
  var contentId = document.getElementById("content103");
  // Toggle
  contentId.style.display == "block" ? contentId.style.display = "none" :
contentId.style.display = "block"; window.scrollBy(0, 150);
}

function toggleContent104() {
  // Get the DOM reference
  var contentId = document.getElementById("content104");
  // Toggle
  contentId.style.display == "block" ? contentId.style.display = "none" :
contentId.style.display = "block"; window.scrollBy(0, 150);
}

function toggleContent105() {
  // Get the DOM reference
  var contentId = document.getElementById("content105");
  // Toggle
  contentId.style.display == "block" ? contentId.style.display = "none" :
contentId.style.display = "block"; window.scrollBy(0, 150);
}

function toggleContent106() {
  // Get the DOM reference
  var contentId = document.getElementById("content106");
  // Toggle
  contentId.style.display == "block" ? contentId.style.display = "none" :
contentId.style.display = "block"; window.scrollBy(0, 150);
}

function toggleContent107() {
  // Get the DOM reference
  var contentId = document.getElementById("content107");
  // Toggle
  contentId.style.display == "block" ? contentId.style.display = "none" :
contentId.style.display = "block"; window.scrollBy(0, 150);
}

function toggleContent108() {
  // Get the DOM reference
  var contentId = document.getElementById("content108");
  // Toggle
  contentId.style.display == "block" ? contentId.style.display = "none" :
contentId.style.display = "block"; window.scrollBy(0, 150);
}

function toggleContent109() {
  // Get the DOM reference
  var contentId = document.getElementById("content109");
  // Toggle
  contentId.style.display == "block" ? contentId.style.display = "none" :
contentId.style.display = "block"; window.scrollBy(0, 150);
}

function toggleContent110() {
  // Get the DOM reference
  var contentId = document.getElementById("content110");
  // Toggle
  contentId.style.display == "block" ? contentId.style.display = "none" :
contentId.style.display = "block"; window.scrollBy(0, 150);
}

function toggleContent111() {
  // Get the DOM reference
  var contentId = document.getElementById("content111");
  // Toggle
  contentId.style.display == "block" ? contentId.style.display = "none" :
contentId.style.display = "block"; window.scrollBy(0, 150);
}

function toggleContent112() {
  // Get the DOM reference
  var contentId = document.getElementById("content112");
  // Toggle
  contentId.style.display == "block" ? contentId.style.display = "none" :
contentId.style.display = "block"; window.scrollBy(0, 150);
}

function toggleContent113() {
  // Get the DOM reference
  var contentId = document.getElementById("content113");
  // Toggle
  contentId.style.display == "block" ? contentId.style.display = "none" :
contentId.style.display = "block"; window.scrollBy(0, 150);
}

function toggleContent114() {
  // Get the DOM reference
  var contentId = document.getElementById("content114");
  // Toggle
  contentId.style.display == "block" ? contentId.style.display = "none" :
contentId.style.display = "block"; window.scrollBy(0, 150);
}

function toggleContent115() {
  // Get the DOM reference
  var contentId = document.getElementById("content115");
  // Toggle
  contentId.style.display == "block" ? contentId.style.display = "none" :
contentId.style.display = "block"; window.scrollBy(0, 150);
}

function toggleContent116() {
  // Get the DOM reference
  var contentId = document.getElementById("content116");
  // Toggle
  contentId.style.display == "block" ? contentId.style.display = "none" :
contentId.style.display = "block"; window.scrollBy(0, 150);
}