# AgentForge AI

**Ask questions about a document, check the cited pages, and compare measurements across a report.**

[Try the sample PDF](https://multi-agent-ai-rust.vercel.app/dashboard?sample=wind) · [Open the workspace](https://multi-agent-ai-rust.vercel.app/) · [Run locally](#run-locally) · [Explore the tests](tests)

AgentForge AI is a document chat workspace built with Next.js, TypeScript, LangChain and OpenRouter. Choose a streaming answer, ask three agents to research and review it, or search the original text directly. For structured measurements, the browser calculates changes and rankings so you can trace each result back to its inputs.

## Try it in one minute

Open the [wind farm demo](https://multi-agent-ai-rust.vercel.app/dashboard?sample=wind). It loads a fictional [three-page report](public/Wind-farm-review.pdf) without a sign-up or upload.

| Mode | Ask | Check the result |
| --- | --- | --- |
| **Ask AI** | How much did energy output increase? | Open the citation on page 2. Annual output rose from 50 to 59 GWh, an **18% increase**. |
| **Agents** | How much did energy output increase? | Follow the research, writing and review stages. Compare the reviewed answer with the same source. |
| **Search** | What caused downtime? | Page 3 describes a gearbox inspection and six hours of downtime. |
| **Ask AI** | Create a table summarizing the entire document. | Check that all three readable pages appear in the table. |

Page 2 also flags a limitation. Wind conditions varied between periods. The figures establish the size of the change, but the trial alone cannot establish its cause.

Start a **New chat** to work with another file or chat without one. Each conversation keeps its own messages and sources. Switch between light and dark themes, copy individual answers, or **Export** the conversation and cited passages as a text file.

## How an answer reaches the screen

![Document processing from upload and page splitting to local search, overviews and cited AI answers](docs/document-flow.svg)

### Retrieval and generation

1. **Preserve page numbers.** The [upload route](app/api/upload/route.ts) accepts PDF, Markdown and plain text. [pdf2json extracts selectable text](lib/document/extract.ts) while preserving the original page numbers, including gaps left by blank pages.
2. **Split each page separately.** LangChain’s [RecursiveCharacterTextSplitter](lib/document/splitter.ts) targets 1,100 characters per passage with 160 characters of overlap. Each PDF passage belongs to one page.
3. **Find evidence in the browser.** [BM25](lib/document/retriever.ts) ranks up to five distinct matches. Search displays the passages directly. If a synonym misses a match, try a name or phrase from the source.
4. **Stream the answer.** For ordinary Ask AI questions, the [server route](app/api/chat/route.ts) validates inputs with Zod and sends the question, recent context and selected evidence to OpenRouter. The [stream reader](lib/stream.ts) updates the answer as text arrives.

A five-passage search can miss entire sections of a long report. For a full-document table, the [overview builder](lib/document/overview.ts) instead selects text from every readable PDF page, or each passage for text and Markdown files.

### What the agents check

The [agent workflow](lib/ai/team.ts) runs up to three sequential calls through `openrouter/free` within a shared 50-second deadline. The roles have different instructions and may use the same underlying model.

| Role | Responsibility |
| --- | --- |
| Research planner | Classify the question and select relevant passage IDs from the search results. |
| Writer | Draft an answer using only the selected evidence and cite its original IDs. |
| Reviewer | Check the draft against the evidence, including claims, figures and units. Accept or reject it. |

The server checks citation IDs against the selected passages and releases a reviewed draft only after it passes. Review can still miss errors. Open the numbered citations to verify important claims.

**If generation stalls or review fails**, the workspace can still show a [direct quotation](lib/document/quotes.ts) labelled **From your document**. This is source text. You can read it immediately or retry the AI answer when the provider is available.

## A worked example across 20 pages

> Rank the top five experiments by percentage reduction, explain their strategies and calculate the average.

The [20-page regression test](tests/ranking.test.ts) uses one experiment per page. The two largest reductions are less than 0.04 percentage points apart, and four experiments tie for third. Here are the five selected rows.

| Rank | Page | Before (minutes) | After (minutes) | Reduction |
| ---: | ---: | ---: | ---: | ---: |
| 1 | 14 | 320 | 74 | 76.88% |
| 2 | 15 | 95 | 22 | 76.84% |
| 3 | 6 | 24 | 8 | 66.67% |
| 3 | 7 | 36 | 12 | 66.67% |
| 3 | 11 | 15 | 5 | 66.67% |

**Average reduction across the five experiments — 70.74%.** The [ranking code](lib/document/ranking.ts) uses unrounded percentages for ordering and averaging. Earlier pages win a tie at the cutoff. Add **“Include all ties”** to include page 19 as a sixth result.

### Try your own measurements

Save the following as `greenhouse.txt`, upload it and ask **“How much did weekly freshwater use in the rooftop greenhouse decrease?”**

```text
Rooftop greenhouse
Weekly freshwater use
Before 1,250 litres
After 875 litres
```

The [local calculation](lib/document/change.ts) gives **375 litres**, or **30%** of the initial 1,250 litres. Use adjacent Before and After lines with matching units. A zero starting value has no defined percentage change.

For rankings, use one clear pair per PDF page. Pages with ambiguous measurements or undefined percentages may be skipped. In Agents mode, a reviewer can check the arithmetic for up to five selected results. The browser selects the pages and keeps the table available even if review fails.

## Run locally

Use Node.js 22.13 or newer and npm.

```bash
git clone https://github.com/Jainishd24/AgentForge-AI.git
cd AgentForge-AI
npm ci
npm run dev
```

Open [localhost:3000](http://localhost:3000/dashboard?sample=wind). Search, page tables and supported local calculations work without an API key.

### Enable AI answers

Copy [.env.example](.env.example) to `.env.local`, add your [OpenRouter key](https://openrouter.ai/keys) and choose a [model ID](https://openrouter.ai/models). Restart the development server.

```dotenv
OPENROUTER_API_KEY=your_key_here
OPENROUTER_MODEL=openrouter/free
```

Keep the key server-side and out of Git. The [provider client](lib/ai/openrouter.ts) can retry eligible failures once through the free router before any answer text arrives. Free models have variable availability and quotas. Set `OPENROUTER_DISABLE_FALLBACK=1` to restrict calls to the configured model. This also disables Agents unless the configured model is `openrouter/free`.

## Verify and deploy

```bash
npm run check
npx playwright install chromium
npm run test:e2e
```

- **Code and build checks** run ESLint, TypeScript, Node.js unit and API tests, then a production build.
- **[Playwright tests](tests/browser)** exercise the built workspace with provider credentials disabled. They cover interactions including chat isolation, export, mobile navigation and theme persistence.
- **Vercel** deploys the [public workspace](https://multi-agent-ai-rust.vercel.app/) from `master`. Set the server variables for each environment, redeploy after changing them and repeat the demo questions above.

## Data handling and limits

| Area | What to expect |
| --- | --- |
| Files | One file per chat, up to 4 MB, 250 PDF pages and 300,000 extracted characters. Scanned PDFs need OCR first. |
| Uploads | The server receives the file for extraction. The app has no persistent document database. |
| Workspace | React, Tailwind CSS and shadcn/ui render the interface. [Zustand](store/workspace.ts) manages chats with tab-scoped session storage when available. Export before closing the tab. |
| Providers | AI requests can share selected passages and recent questions with OpenRouter and its providers. General chat sends recent messages. Avoid sensitive files on the public demo. |
| Public access | The demo has no account login and uses per-instance rate limits. For heavier traffic, configure shared rate limiting and provider spending limits. |

---

Built by [Jainish Devpura](https://github.com/Jainishd24) · [LinkedIn](https://www.linkedin.com/in/jainish-devpura/) · [MIT License](LICENSE)
