# Online Examination

Public live demo of the Online Examination app. It runs entirely in the browser with seeded examinations and localStorage.

## Run it

Open `index.html` in any modern browser. No server, build step or internet
connection is required.

Demo student accounts:

| Student ID | Password |
| --- | --- |
| `OE-1001` | `1234` |
| `OE-1002` | `2345` |
| `OE-1003` | `3456` |

## Files

```text
online-examination-live-source/
├── index.html        Page structure: login, dashboard, examinations,
│                     instructions, exam console, receipt, setup, APIs
├── css/
│   └── style.css     Reference UI style: off-white background, white
│                     large-radius cards, vivid orange/peach gradient,
│                     black pill buttons, gauge, mobile bottom pill nav
├── js/
│   └── script.js     All application logic and seeded data
└── README.md
```

## Features

- Authorised student sign-in with demo accounts
- Dashboard with semicircular completion gauge, open/submitted stats,
  next scheduled examination and in-progress alert
- Examination list with search and All / Open / Scheduled / Closed /
  Submitted filters
- Seeded examinations in open, scheduled and closed windows
- Instructions screen with duration, marks, pass mark and acceptance check
- Timed exam console: countdown, single-choice and multiple-select
  questions, question palette, flagging, answered status, clear answer,
  previous/next navigation
- Answers auto-save to `localStorage` on every change; leaving and
  returning resumes the attempt; expiry auto-submits (including attempts
  that expired while the page was closed)
- Submission receipt with score preview, pass range, timestamps,
  answer review and the structured Part 3 evaluation payload
  (copy or download as JSON)
- Exam Setup: configure duration, status window and schedule label;
  import a Part 1 question bank as JSON (paste or file); reset data
- Integration APIs screen documenting Part 1 → Part 2 → Part 3 interfaces

## Data & storage

All state is stored in the browser's `localStorage`:

- `online_examination_exams_v1` — examinations (seeded on first run, editable in Setup)
- `online_examination_attempts_v1` — attempts keyed by `studentId:examId`, with
  answers, flags, start/end/submission timestamps and status
  (`ongoing` / `submitted`)
- `online_examination_session_v1` — signed-in student

Use **Exam Setup → Reset prototype data** to restore the seeded state.

## Part 1 question-bank import format

```json
{
  "title": "Sample Test",
  "subject": "General",
  "durationMinutes": 10,
  "passMark": 40,
  "questions": [
    { "id": "Q1", "type": "single", "text": "2 + 2 = ?",
      "options": ["3", "4"], "answer": [1], "marks": 1 },
    { "id": "Q2", "type": "multi", "text": "Select the vowels",
      "options": ["A", "B", "E"], "answer": [0, 2], "marks": 2 }
  ]
}
```

`answer` values are zero-based option indexes. A bare array of questions is
also accepted.

## Integration interfaces (documented in the app)

- `GET /api/part1/examinations/{examId}/questions` — Part 1 → Part 2
- `POST /api/part2/attempts` — start an attempt
- `PUT /api/part2/attempts/{attemptId}/answers` — auto-save answers
- `POST /api/part2/attempts/{attemptId}/submit` — final/auto submission
- `POST /api/part3/evaluations` — Part 2 → Part 3 response transfer
- `GET /api/part2/students/{studentId}/attempts` — status tracking

Identifiers (`studentId`, `examId`, `questionId`, `attemptId`) stay
consistent across all three parts.

## Production notes

This is a frontend prototype. For production, move authentication, question
delivery (without correct answers), attempt storage, timer enforcement and
evaluation transfer to a secured backend API and database, and enforce the
schedule window and one-active-attempt rule server-side.
