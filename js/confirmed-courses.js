(function() {
  var confirmedStatus = document.getElementById("confirmed-course-status");
  var confirmedList = document.getElementById("confirmed-course-list");
  var pendingStatus = document.getElementById("pending-course-status");
  var pendingList = document.getElementById("pending-course-list");
  if (!confirmedStatus || !confirmedList || !pendingStatus || !pendingList) return;

  function formatStartDate(value) {
    var date = new Date(value + "T00:00:00Z");
    if (Number.isNaN(date.getTime())) {
      throw new Error("A group course has an invalid start date.");
    }
    return new Intl.DateTimeFormat(document.documentElement.lang || "en", {
      dateStyle: "long",
      timeZone: "UTC"
    }).format(date);
  }

  function validateCourse(course, confirmed) {
    return course &&
      typeof course.title === "string" &&
      typeof course.startsOn === "string" &&
      Number.isInteger(course.minimumStudents) &&
      Number.isInteger(course.maximumStudents) &&
      Number.isInteger(course.enrolledStudents) &&
      Number.isInteger(course.availablePlaces) &&
      Number.isInteger(course.missingToConfirm) &&
      course.minimumStudents >= 1 &&
      course.maximumStudents >= course.minimumStudents &&
      course.enrolledStudents >= 0 &&
      course.enrolledStudents <= course.maximumStudents &&
      course.availablePlaces === course.maximumStudents - course.enrolledStudents &&
      course.missingToConfirm === Math.max(course.minimumStudents - course.enrolledStudents, 0) &&
      confirmed === (course.enrolledStudents >= course.minimumStudents) &&
      (course.availablePlaces === 0 || typeof course.signupUrl === "string");
  }

  function setCalendarToFirstCourse(data) {
    var calendar = document.getElementById("course-calendar");
    var courses = data.confirmedCourses.concat(data.pendingCourses);
    if (!calendar || courses.length === 0) return;

    var firstCourse = courses.reduce(function(first, course) {
      return course.startsOn < first.startsOn ? course : first;
    });
    formatStartDate(firstCourse.startsOn);

    var startDate = new Date(firstCourse.startsOn + "T00:00:00Z");
    var endDate = new Date(startDate);
    endDate.setUTCDate(endDate.getUTCDate() + 7);
    function formatCalendarDate(date) {
      return date.toISOString().slice(0, 10).replace(/-/g, "");
    }

    var calendarUrl = new URL(calendar.src, window.location.href);
    calendarUrl.searchParams.set(
      "dates",
      formatCalendarDate(startDate) + "/" + formatCalendarDate(endDate)
    );
    calendar.src = calendarUrl.href;
  }

  function renderCourses(courses, status, list, emptyMessage, pending) {
    list.replaceChildren();
    if (courses.length === 0) {
      status.textContent = emptyMessage;
      return;
    }

    courses.forEach(function(course) {
      var item = document.createElement("li");
      item.className = "confirmed-course-item";

      var title = document.createElement("h4");
      title.textContent = course.title;
      item.appendChild(title);

      var details = document.createElement("p");
      details.textContent =
        "Starts " + formatStartDate(course.startsOn) + " · " +
        (pending
          ? course.missingToConfirm + (course.missingToConfirm === 1
            ? " more student needed to confirm · "
            : " more students needed to confirm · ")
          : "Minimum met (" + course.minimumStudents + " students) · ") +
        course.enrolledStudents + " of " + course.maximumStudents + " students enrolled · " +
        course.availablePlaces + (course.availablePlaces === 1 ? " place left" : " places left");
      item.appendChild(details);

      if (course.availablePlaces > 0) {
        var link = document.createElement("a");
        var signupUrl = new URL(course.signupUrl, window.location.href);
        if (signupUrl.protocol !== "https:") {
          throw new Error("A group course has an invalid signup URL.");
        }
        link.href = signupUrl.href;
        link.target = "_blank";
        link.rel = "noopener noreferrer";
        link.className = "confirmed-course-join";
        link.textContent = "Join this course";
        item.appendChild(link);
      }

      list.appendChild(item);
    });

    status.textContent =
      pending
        ? courses.length + (courses.length === 1
          ? " group course needs more students."
          : " group courses need more students.")
        : courses.length + (courses.length === 1
          ? " confirmed group course."
          : " confirmed group courses.");
  }

  fetch("confirmed-courses.json", { cache: "no-store" })
    .then(function(response) {
      if (!response.ok) {
        throw new Error("Unable to load course availability: " + response.status);
      }
      return response.json();
    })
    .then(function(data) {
      if (!data ||
        !Array.isArray(data.confirmedCourses) ||
        !Array.isArray(data.pendingCourses) ||
        !data.confirmedCourses.every(function(course) {
          return validateCourse(course, true);
        }) ||
        !data.pendingCourses.every(function(course) {
          return validateCourse(course, false);
        })) {
        throw new Error("The group course availability data is invalid.");
      }
      setCalendarToFirstCourse(data);
      renderCourses(
        data.confirmedCourses,
        confirmedStatus,
        confirmedList,
        "No group courses have reached their minimum number of students yet.",
        false
      );
      renderCourses(
        data.pendingCourses,
        pendingStatus,
        pendingList,
        "No group courses are currently waiting for more students.",
        true
      );
    })
    .catch(function(error) {
      confirmedStatus.textContent = "Course availability is temporarily unavailable. Please try again later.";
      pendingStatus.textContent = "Course availability is temporarily unavailable. Please try again later.";
      console.error("Error loading group course availability:", error);
    });
})();
