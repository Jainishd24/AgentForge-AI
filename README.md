# AgentForge AI

Ask questions about a document and inspect the passages behind the answer. AgentForge AI pairs a Next.js chat workspace with page-aware PDF extraction, local retrieval and streaming responses through OpenRouter.

[Open the workspace](https://multi-agent-ai-rust.vercel.app/) · [Try the sample PDF](https://multi-agent-ai-rust.vercel.app/dashboard?sample=wind) · [Read the sample](public/Wind-farm-review.pdf)

## Try it in a minute

1. Choose **Try a sample PDF** to process a three-page fictional wind farm report.
2. Ask **How much did energy output increase?** Open the numbered source and check the **18%** figure on page 2.
3. Switch to **Search** and ask **What caused downtime?** Page 3 describes a gearbox inspection. Search uses the extracted passages in the current tab without calling a model.
4. Start another chat, return to the first, then export its conversation and sources as a text file.

## How it works

| Stage | Implementation |
| --- | --- |
| Upload | The Node.js upload route accepts PDF, TXT and Markdown files. `pdf2json` extracts PDF text and retains original page numbers, including gaps for blank pages. |
| Chunking | LangChain's `RecursiveCharacterTextSplitter` splits each page independently using a 1,100-character target and 160-character overlap. |
| Retrieval | The browser ranks unique passages with BM25. It uses word frequencies, document frequency and length normalization. A follow-up can draw terms from the previous question. Broad summaries sample across the document. |
| Answer | The browser sends up to five passages with the question and recent questions to `/api/chat`. The route validates the input, builds a source-numbered prompt and calls OpenRouter through the OpenAI-compatible SDK. |
| Streaming | The server translates provider events into newline-delimited JSON. A streaming UTF-8 decoder handles partial characters. Visitors can stop generation, retry, copy or open a source. |
| Workspace | React, TypeScript, Tailwind CSS and shadcn/ui provide the responsive interface. Zustand isolates messages and source text by chat. The theme toggle uses next-themes. |

With no attachment, the app supports general chat with recent message history. With an attachment, an unmatched question stops before model generation. Document chat immediately shows a cited excerpt while the model starts. If generation stalls or fails, the workspace keeps a clearly labelled quote and lets you retry. Quotes are selected locally from retrieved passages and may only partially answer a question.

## Local development

Use Node.js 22.13+ and npm. Node.js 24 is used for verification.

```bash
git clone https://github.com/Jainishd24/AgentForge-AI.git
cd AgentForge-AI
npm ci
npm run dev
```

Open [localhost:3000](http://localhost:3000). Upload and passage search work without a key. For generated answers, copy `.env.example` to `.env.local`, set both values and restart the server.

| Variable | Value |
| --- | --- |
| `OPENROUTER_API_KEY` | A server-side key for the OpenRouter account |
| `OPENROUTER_MODEL` | An available model identifier from the [OpenRouter model catalogue](https://openrouter.ai/models) |

If the configured model is unavailable or its provider fails to deliver initial text, the app can retry once through OpenRouter with [the free model router](https://openrouter.ai/openrouter/free). OpenRouter selects a compatible free model, which can vary by request. The backup receives the same question, recent context and selected passages. It shares the original request deadline. Authentication, credits, permission and rate-limit failures do not trigger a retry. Set `OPENROUTER_DISABLE_FALLBACK=1` to use only the configured model. Free model availability and usage limits vary. Document search runs locally after extraction and remains available when generation fails.

Keep these values out of source control. Never use a `NEXT_PUBLIC_` prefix for either variable.

## Checks

```bash
npm run check
npx playwright install chromium
npm run test:e2e
```

The first command runs ESLint, TypeScript, Node tests and an optimized Next.js build. Browser tests run against that build with provider credentials disabled. They cover document chat, source selection, failed uploads, tab persistence, download contents, phone navigation, themes, cancellation, retry and concurrent conversations. Tests simulate provider responses and do not consume API credits.

To run the production build locally, use `npm start` after `npm run build`.

## Deploy on Vercel

Use the existing Vercel project linked to [Jainishd24/AgentForge-AI](https://github.com/Jainishd24/AgentForge-AI). Keep the assigned domain and production branch. Set both server variables in the environments that should generate answers and redeploy after changing them. Test a preview with a sample question before promoting the release.

When a model request fails, check Vercel function logs for `agentforge.chat`. The app records a category and, when available, the provider status. Categories distinguish missing configuration, rejected credentials, insufficient credits, permissions, model selection, rate limits and upstream availability. Rate-limit logs distinguish an explicit daily or minute limit from a generic upstream rejection or an unspecified limit. See [OpenRouter error handling](https://openrouter.ai/docs/api-reference/errors).

## Data handling and limits

- One file per conversation. The upload limit is 4 MB, 250 PDF pages and 300,000 extracted characters. Use searchable PDFs. Scanned images need OCR first. Password-protected PDFs and DOCX files are unsupported.
- The server receives the file to extract text. The app does not write uploaded files to a database. Chats and extracted text use browser session storage when available. Export before closing the tab. Avoid sensitive documents on shared devices.
- Asking AI shares selected passages and recent questions with OpenRouter and its model provider. General chat sends recent messages. The app does not log document previews, prompts or raw provider errors.
- Retrieval is lexical. Synonyms, complex tables and multi-column PDFs can produce incomplete results. A source number points to a retrieved passage. Verify claims against the underlying text. Long summaries cover selected passages.
- The in-memory rate guard limits bursts on each server instance. A public deployment should also have provider spending limits and, where needed, shared rate limiting. This demo has no account-level authentication.

Built by [Jainish Devpura](https://github.com/Jainishd24) · [LinkedIn](https://www.linkedin.com/in/jainish-devpura/) · [MIT license](LICENSE)
