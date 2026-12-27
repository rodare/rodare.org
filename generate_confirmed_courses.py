#!/usr/bin/env python3
import json
import re
from datetime import datetime, timezone, date
from html import unescape
from pathlib import Path
from urllib.parse import urlparse
from urllib.request import Request, urlopen


CALENDAR_URL = (
    "https://calendar.google.com/calendar/ical/"
    "e6c8af1a915f5c549e6f0a05d01abdb67f8f78ec7f7f3c39ec5c1063e5a8ec57"
    "%40group.calendar.google.com/public/basic.ics"
)
OUTPUT_PATH = Path(__file__).with_name("confirmed-courses.json")
COURSE_NAME_TRANSLATIONS = {
    "angielski": "English",
    "hiszpański": "Spanish",
    "japoński": "Japanese",
}


def unfold_ical_lines(content):
    unfolded = []
    for line in content.splitlines():
        if line.startswith((" ", "\t")) and unfolded:
            unfolded[-1] += line[1:]
        else:
            unfolded.append(line)
    return unfolded


def unescape_ical_text(value):
    return (
        value.replace(r"\n", "\n")
        .replace(r"\N", "\n")
        .replace(r"\,", ",")
        .replace(r"\;", ";")
        .replace(r"\\", "\\")
    )


def parse_ical_events(content):
    events = []
    current_event = None

    for line in unfold_ical_lines(content):
        if line == "BEGIN:VEVENT":
            current_event = {}
        elif line == "END:VEVENT" and current_event is not None:
            events.append(current_event)
            current_event = None
        elif current_event is not None and ":" in line:
            property_name, value = line.split(":", 1)
            key = property_name.split(";", 1)[0].upper()
            if key in {"DESCRIPTION", "DTSTART", "RRULE", "SUMMARY", "UID"}:
                current_event[key] = unescape_ical_text(value)

    return events


def parse_ical_date(value):
    match = re.match(r"^(\d{4})(\d{2})(\d{2})", value or "")
    if not match:
        raise ValueError("Calendar event has an invalid start date")
    return date(int(match.group(1)), int(match.group(2)), int(match.group(3)))


def event_is_active(event, today):
    start_date = parse_ical_date(event.get("DTSTART", ""))
    recurrence = event.get("RRULE", "")
    until_match = re.search(r"(?:^|;)UNTIL=(\d{8})", recurrence)
    if until_match:
        return date(
            int(until_match.group(1)[0:4]),
            int(until_match.group(1)[4:6]),
            int(until_match.group(1)[6:8]),
        ) >= today
    return start_date >= today or bool(recurrence)


def parse_participant_limit(description, label):
    match = re.search(
        rf"(?im)^\s*{label}\s*:\s*(\d+)\s*$",
        description,
    )
    return int(match.group(1)) if match else None


def parse_enrollment(description):
    for line in description.splitlines():
        if not re.search(
            r"✅|participant|student|registered|enrolled|signup|sign-up|zapis|confirmed",
            line,
            re.IGNORECASE,
        ):
            continue
        match = re.search(r"\((\d+)\s*/\s*(\d+)", line)
        if match:
            return int(match.group(1)), int(match.group(2))
    return None


def parse_signup_url(description, title):
    signup_marker = re.search(
        r"(?im)^\s*(?:🎟[^\n]*|signup link\s*:|sign-up link\s*:|link do zapisu[^\n]*)",
        description,
    )
    if not signup_marker:
        return None

    match = re.search(
        r"<a\b[^>]*\bhref\s*=\s*['\"]([^'\"]+)['\"]",
        description[signup_marker.end():],
        re.IGNORECASE,
    )
    if not match:
        return None

    url = unescape(match.group(1))
    if urlparse(url).scheme.lower() != "https":
        raise ValueError(f"{title} has a non-HTTPS signup link")
    return url


def translate_course_title(title):
    match = re.match(r"^([^\s]+)(.*)$", title.strip())
    if not match:
        return title.strip()
    translated = COURSE_NAME_TRANSLATIONS.get(match.group(1).lower())
    return translated + match.group(2) if translated else title.strip()


def extract_course_availability(content, today=None):
    today = today or datetime.now(timezone.utc).date()
    confirmed_courses = []
    pending_courses = []
    seen_courses = set()

    for event in parse_ical_events(content):
        title = event.get("SUMMARY", "").strip()
        description = event.get("DESCRIPTION", "")
        minimum = parse_participant_limit(description, "Min participants")
        maximum = parse_participant_limit(description, "Max participants")
        if minimum is None or maximum is None:
            continue

        start_date = parse_ical_date(event.get("DTSTART", ""))
        if not event_is_active(event, today):
            continue

        enrollment = parse_enrollment(description)
        if enrollment is None:
            raise ValueError(f"{title} is missing its signup count")
        enrolled, listed_maximum = enrollment
        if minimum < 1 or maximum < minimum or listed_maximum != maximum or enrolled > maximum:
            raise ValueError(f"{title} has inconsistent signup counts")

        signup_url = parse_signup_url(description, title)
        if enrolled < maximum and not signup_url:
            raise ValueError(f"{title} has available seats but no signup link")

        course_key = event.get("UID") or (title.casefold(), start_date.isoformat(), signup_url)
        if course_key in seen_courses:
            continue
        seen_courses.add(course_key)
        course = {
            "title": translate_course_title(title),
            "startsOn": start_date.isoformat(),
            "minimumStudents": minimum,
            "maximumStudents": maximum,
            "enrolledStudents": enrolled,
            "availablePlaces": maximum - enrolled,
            "missingToConfirm": max(minimum - enrolled, 0),
            "signupUrl": signup_url,
        }
        if enrolled >= minimum:
            confirmed_courses.append(course)
        else:
            pending_courses.append(course)

    for courses in (confirmed_courses, pending_courses):
        courses.sort(key=lambda course: (course["startsOn"], course["title"].casefold()))
    return {"confirmedCourses": confirmed_courses, "pendingCourses": pending_courses}


def main():
    request = Request(CALENDAR_URL, headers={"User-Agent": "rodare-confirmed-courses/1.0"})
    with urlopen(request, timeout=30) as response:
        content = response.read().decode("utf-8")

    data = extract_course_availability(content)
    OUTPUT_PATH.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(
        "Wrote "
        f"{len(data['confirmedCourses'])} confirmed and "
        f"{len(data['pendingCourses'])} pending group course(s)."
    )


if __name__ == "__main__":
    main()
