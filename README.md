# AgentForge AI

**Ask a question, read the answer, and check the exact passage it came from.**

AgentForge AI is a document chat workspace for PDFs, Markdown, and plain text. It uses retrieval-augmented generation (RAG) to answer questions with numbered sources. You can also search a document or build a page-by-page table without waiting for a model.

[**Live demo**](https://multi-agent-ai-rust.vercel.app/) · [**Try the sample PDF**](https://multi-agent-ai-rust.vercel.app/dashboard?sample=wind) · [View the original report](public/Wind-farm-review.pdf)

## Try it in a minute

Open the [three-page wind farm report](https://multi-agent-ai-rust.vercel.app/dashboard?sample=wind) in the workspace. No sign-up or personal document is needed.

| Mode | Try this prompt | What to check |
| --- | --- | --- |
| Ask AI | How much did energy output increase? | Open the source on **page 2**. Output rose from 50 to 59 GWh, an **18%** increase. |
| Search | What caused downtime? | **Page 3** describes a gearbox inspection and six hours of downtime. |
| Ask AI | Create a table summarizing the entire document. | The overview includes one row for each of the three readable pages. |

Start a second chat, then switch back to the first. Each chat keeps its own document and messages. **Export** saves the conversation and its sources as a text file.

## Document calculations

For a question about a change, Ask AI and Agents first check for a single matching pair of adjacent **Before** and **After** lines with compatible units. For example, a reduction from 1,250 litres to 875 litres gives **375 litres (30%)**. The browser computes the difference and percentage from the starting value and links to the passage. This path consumes no model requests. A zero baseline has no defined percentage change. Unrecognised formats and ambiguous requests use ordinary retrieval and generation.

### Rank results across pages

Try **Rank the top five experiments by percentage reduction, explain their strategies and calculate the average.** Ranking runs before overview generation. The browser checks readable pages for compatible labelled measurements, orders results by the unrounded percentage and computes the arithmetic mean. Each selected result links to its source. Ties share a rank. Earlier pages break cutoff ties unless the question asks to include ties.

Use **bottom three**, **above 50%**, or **in ascending order** to change the selection or presentation. The default metric treats a decrease as an improvement. Ask for percentage increases when higher is better. This works best with one experiment per PDF page. Strategy text is extracted from the page and does not prove causation.

In Agents mode, up to five selected passages and the computed figures can go to the reviewer for a separate arithmetic check. The browser handles the ordering across the full document. Larger result sets stay local, and the table remains available if the reviewer cannot confirm it.

## Multi-agent document chat

Open the [sample report](https://multi-agent-ai-rust.vercel.app/dashboard?sample=wind), select **Agents** beside **Ask AI**, and ask **How much did energy output increase?** The [server orchestrator](lib/ai/team.ts) runs three specialized model calls in sequence.

| Agent | Input and decision |
| --- | --- |
| Research planner | Classifies the question and selects passage IDs from up to five BM25 matches. |
| Writer | Receives the task and selected evidence, then drafts an answer using the original passage IDs. |
| Reviewer | Checks the draft against the question and evidence, including figures and units. Only a passing draft with valid citation IDs is released. |

The browser shows progress and a local quote while the team works. If review fails, the quote remains available. A review can miss errors, so open the cited source to confirm important details. General chat, local search and full-document tables bypass the team.

**Agents** uses up to three requests through `openrouter/free` under a shared 50-second deadline. The same underlying model may serve multiple roles. Each call shares the relevant question and evidence with the selected provider. Free quota and availability vary. Disabling fallback also disables team routing unless the configured model is already `openrouter/free`. **Ask AI** remains the default for faster streaming.

## How a question becomes an answer

![Uploaded documents become page-aware passages for local overviews, BM25 search, and cited AI answers.](docs/document-flow.svg)

### Retrieval and citations

1. **Extract.** The [upload route](app/api/upload/route.ts) uses [pdf2json](lib/document/extract.ts) to read selectable PDF text. Blank pages retain their positions so page references stay aligned with the PDF.
2. **Split.** LangChain’s [RecursiveCharacterTextSplitter](lib/document/splitter.ts) processes each page independently, targeting 1,100 characters per chunk with 160 characters of overlap.
3. **Rank.** The [BM25 retriever](lib/document/retriever.ts) scores unique passages in the browser. Follow-up questions can reuse terms from the previous question. This keeps retrieval local after upload and avoids a separate vector database.
4. **Generate.** The [chat route](app/api/chat/route.ts) validates the question, recent context, and selected passages. It calls OpenRouter on the server and streams text to the browser. Each numbered citation opens the corresponding passage.

**Why two summary paths?** A focused question benefits from a small set of relevant passages. A request for a full-document table needs broader coverage. The [overview builder](lib/document/overview.ts) visits every readable PDF page and selects text for each row. For TXT and Markdown it groups content by passage. Ordinary AI summaries use a sample of passages and may omit details.

### When the model is slow or unavailable

The workspace immediately displays a [locally selected quotation](lib/document/quotes.ts) while the model starts. If generation fails, the reader can inspect the quote, open its source, or retry. The interface labels quotes separately from generated answers. A quote may answer only part of a question.

If no passage matches, the app asks for more specific wording. Search matches words, so a term from the document can work better than a synonym. General chat is available without a file and requires a working model.

## Technology

| Area | Tools |
| --- | --- |
| Interface | Next.js App Router, React, TypeScript, Tailwind CSS, shadcn/ui |
| Workspace | Zustand, browser session storage, next-themes, React Markdown |
| Document processing | pdf2json, LangChain text splitters, BM25 |
| AI and streaming | OpenRouter, OpenAI-compatible SDK, Zod, Web Streams |
| Testing and deployment | Node.js test runner, Playwright, Vercel |

## Run locally

Use Node.js 22.13 or newer and npm. The project has been tested with Node.js 24.

```bash
git clone https://github.com/Jainishd24/AgentForge-AI.git
cd AgentForge-AI
npm ci
npm run dev
```

Open [localhost:3000](http://localhost:3000). You can upload documents, search passages, and create overview tables without an API key.

### Enable generated answers

Copy [`.env.example`](.env.example) to `.env.local`, set the following values, then restart the development server.

| Variable | Purpose |
| --- | --- |
| `OPENROUTER_API_KEY` | A server-side [OpenRouter API key](https://openrouter.ai/keys) |
| `OPENROUTER_MODEL` | A model ID from the [OpenRouter catalogue](https://openrouter.ai/models) |
| `OPENROUTER_DISABLE_FALLBACK` | Optional. Set to `1` to use only your configured model. |

Keep credentials out of Git and never prefix them with `NEXT_PUBLIC_`. On eligible failures before the first answer text, the [provider client](lib/ai/openrouter.ts) can make one attempt through [OpenRouter’s free router](https://openrouter.ai/openrouter/free). The backup receives the same selected context. Model availability and usage limits vary.

## Tests

```bash
npm run check
npx playwright install chromium
npm run test:e2e
```

`npm run check` runs ESLint, TypeScript, unit and API tests, and a production build. Playwright uses that build with provider credentials disabled. The [test suite](tests) covers PDF extraction, retrieval, 20-page overview tables, interrupted streams, chat isolation, export, mobile navigation, and theme persistence.

## Data handling and limits

- **Uploads** are limited to one file per chat, 4 MB, 250 PDF pages, and 300,000 extracted characters. Scans need OCR first. Complex layouts can affect reading order.
- **Storage** is scoped to the browser tab when session storage is available. The server processes uploads without saving them to a document database. Export before closing the tab.
- **Model requests** include the question, selected passages, and recent questions for document chat. General chat sends recent messages. Avoid uploading sensitive material to the public demo.
- **Public deployments** use a per-instance request limit. The demo has no account-level authentication. Configure provider spending limits and shared rate limiting for heavier traffic.

## Deployment

The [live workspace](https://multi-agent-ai-rust.vercel.app/) runs on Vercel from `master`. Configure the server variables in Vercel for each environment that needs AI answers. After changing them, redeploy and run the sample questions above. For provider issues, filter function logs by `agentforge.chat` to see the failure category and available status code.

---

Built by [Jainish Devpura](https://github.com/Jainishd24) · [LinkedIn](https://www.linkedin.com/in/jainish-devpura/) · [MIT License](LICENSE)
