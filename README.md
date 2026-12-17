# redunht.github.io

Study site for three separate CompTIA courses. It is plain HTML, CSS and JavaScript modules with no build step, so GitHub Pages serves it as is.

| Course | Start page | Content | Progress key in localStorage |
| --- | --- | --- | --- |
| A+ Core 1 (220-1201) | `core1/` | `messer/`, `practice/`, `pbq/`, `subnetting/`; objective list in `core1/data/course.json` | `aplus.core1.v1` |
| A+ Core 2 (220-1202) | `core2/` | `core2/data/` | `aplus.core2.v1` |
| Security+ V8 (SY0-801) | `secplus/` | `secplus/data/` | `secplus.v8.v1` |

Security+ follows the SY0-801 exam objectives, document version 2.0. Both A+ courses follow version 4.0 of their objectives documents.

To preview locally, run `python -m http.server` from the repository root and open http://localhost:8000/. Opening the files directly from disk will not load the study data.

## Shared code

All courses use the pages, styles and simulators in `core2/assets/`. A page chooses its course with `<html data-course="core1|core2|secplus">`. Names, navigation, flashcard decks, labs and storage keys for each course are in `core2/assets/js/lib/courses.js`. `core1/progress.js` saves results from the older Core 1 pages.

## Editing Core 2 and Security+ content

| Content | File in the course's `data/` folder |
| --- | --- |
| Domains and objectives | `course.json` |
| Course notes | `notes/domain1.md` and so on |
| Knowledge checks | `checks.json` |
| Practice exam questions | `exam-questions.json` |
| Flashcards | `flashcards.json` |
| Performance tasks | `pbq-scenarios.js` |
| Command reference and challenges (Core 2) | `commands.js` |
| Security labs (Core 2) | `security-labs.js` |

In notes, `# 1.1 Title` starts an objective and `## Title` a section. A ` ```flow ` block draws numbered steps, one per line. A ` ```zones ` block draws layers, one per line as `Name: item, item`.

In question files, `answer` is the zero-based position of the right option, or a list of positions for multiple response. Saved exams refer to questions by their text, so every question needs unique wording.

### Performance task types

| `type` | Content |
| --- | --- |
| `match` | `targets` and `items`, where each item names its `target` |
| `order` | `items` in the correct order |
| `tree` | `nodes`; each choice has `text`, `feedback`, and for the right one `good` and `next` |
| `form` | `fields` of type `select`, `checks`, `number` or `textarea` |
| `logs` | `columns` and `logs`; events marked `flag: true` should be flagged. Optional `fields` add questions |
| `rules` | Firewall `rules`, the `choices` for each column, and the `flows` used for marking |
| `desktop`, `terminal` | Core 2 Windows simulator; checks are described in `core2/assets/js/sim/rules.js` |

In Security+, `lab` places a task on the `incident`, `architecture` or `governance` page. `exhibit` shows evidence as `lines` or as a table with `head` and `rows`.

All questions and scenarios are original study material, not actual exam questions. Nothing is sent to a server, and the simulators never scan, contact or change a real system.
