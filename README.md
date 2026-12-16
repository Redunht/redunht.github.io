# xjmilian.github.io

## CompTIA A+ Core 2 (220-1202)

The Core 2 site lives in `core2/`. It is plain HTML, CSS and JavaScript modules with no build step, so GitHub Pages serves it as is. Core 1 stays in `messer/`.

To preview locally, run `python -m http.server` from the repository root and open http://localhost:8000/core2/. Opening the files directly from disk will not load the study data.

| Content | File |
| --- | --- |
| Domains and objectives | `core2/data/course.json` |
| Course notes (`# 1.1 Title` starts an objective, `## Title` a section) | `core2/data/notes/domain1.md` to `domain4.md` |
| Knowledge checks | `core2/data/checks.json` |
| Practice exam questions | `core2/data/exam-questions.json` |
| Flashcards | `core2/data/flashcards.json` |
| PBQ scenarios | `core2/data/pbq-scenarios.js` |
| Command reference and challenges | `core2/data/commands.js` |
| Security labs | `core2/data/security-labs.js` |

In the question files, `answer` is the zero-based position of the right option, or a list of positions for multiple response.

Progress is saved in the visitor's browser (localStorage key `aplus.core2.v1`). Nothing is sent to a server, and the simulators never run anything on the visitor's computer.
