# Reader (demo)

**A small side panel that reads a fixed list of fields from the open case, so an agent can copy them one by one.** First built in about two hours and lightly used.

![Reader: the fictional CRM on the left, the tool on the right](docs/preview.png)

**[Open the live demo](https://marialu1.github.io/reader-demo/)** · this repository has only a **fictional demo**: invented CRM, customers and cases. The real extension handled personal data and is not published.

## The problem
Agents copy the same customer fields from a CRM page again and again. Copying by hand is slow, and with personal data the risk is mixing up two customers or leaving data behind.

## How it thinks
The tool is deliberately small. Its safety comes from what it refuses to do.

```mermaid
flowchart TD
  A[Agent presses Read] --> B{Allowed site?}
  B -- no --> X[Read nothing]
  B -- yes --> C[Read the fixed field list]
  C --> D{Same case and name as before?}
  D -- no --> W[Warn. Never merge silently]
  D -- yes --> E[Add fields to memory]
  E --> F[Missing field says why:<br/>empty, or not on this page]
  E --> G[Idle timer clears memory]
```

```text
read(page):
  if page.origin not in ALLOWED -> return nothing
  fields = pick(page, FIXED_FIELD_LIST)        # nothing else is read
  if session.client exists and fields.client != session.client:
      return warning                            # never mix two customers
  session.merge(fields)                         # memory only, no disk, no network
  for each field: if empty -> "empty", if absent -> "not on this page"   # never invent
```

## Design principles (shown in the demo)
- **Read-only.** It never clicks or writes.
- **One allowed site.** Anywhere else it reads nothing.
- **Different case or name:** a warning, never a silent merge.
- **Missing field:** says why. Never invents a value.
- **Memory only,** cleared when idle (demo: 20 seconds, real: 30 minutes).
- **Diagnostics** show field names and states, never values.

## Structure
```text
reader-demo/
├── index.html            the demo: one file, no network requests
├── tests/reader.test.js  13 browser checks (Playwright)
└── docs/preview.png
```

## Tests
`npm install && npm test` runs 13 checks in a real browser: the right fields are read, a page from another site gives nothing, two different cases are never mixed silently, New client and the idle timer clear the data, the diagnostics hold no customer values, and the page makes no network request.

## Limits
It is a prototype. The items below are **not done yet** in any real code:
- An idle timer that also runs when the panel is closed.
- Clearing the clipboard after a short time.
- Removing the test hook from release builds.
- Reading fewer fields.



## Part of a set
Three small tools built around the same idea, answers people can trust, with the source shown: [Apolo](https://github.com/marialu1/apolo) (decision guide), [Promo Checker](https://github.com/marialu1/promo-checker-demo) and [Reader](https://github.com/marialu1/reader-demo) (read-only side panel). More at [dominatedbycline.github.io](https://dominatedbycline.github.io) · [LinkedIn](https://www.linkedin.com/in/marialuismartins).

## License
MIT, see [LICENSE](LICENSE).
