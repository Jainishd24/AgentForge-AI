# 🤖 AgentForge AI

### AI-Powered Document Chat Workspace with Retrieval-Augmented Generation (RAG)

🔗 **Live Demo:** [multi-agent-ai-rust.vercel.app](https://multi-agent-ai-rust.vercel.app/)

AgentForge AI is a modern AI workspace that lets users upload PDF documents and chat with them through a **Retrieval-Augmented Generation (RAG)** pipeline.

Built with **Next.js 16, React 19, TypeScript, LangChain and OpenRouter**, the app retrieves only the most relevant document chunks as context instead of sending the entire document to the LLM, which keeps responses focused on the document and reduces the amount of text sent to the model.

---

## 📸 Preview

| Landing Page |

<img width="1897" height="833" alt="image" src="https://github.com/user-attachments/assets/0d9410c0-a75b-4281-9d02-273437b29ac2" />

| Dashboard |

<img width="1917" height="915" alt="image" src="https://github.com/user-attachments/assets/f8db3ad7-873d-4df5-8de0-42e7c2b3fd0b" />

---

## 📌 Table of Contents

- [Features](#-features)
- [Tech Stack](#️-tech-stack)
- [How RAG Works](#-how-rag-works)
- [Project Structure](#-project-structure)
- [Installation](#️-installation)
- [Production Build](#-production-build)
- [Limitations](#️-limitations)
- [Future Improvements](#-future-improvements)
- [License](#-license)
- [Author](#-author)

---

## ✨ Features

- 📄 **PDF upload** with server-side text extraction
- 📚 **Retrieval-Augmented Generation (RAG)** for document-aware answers
- 🧩 **Text chunking** with LangChain's Recursive Character Text Splitter
- 🔍 **Context retrieval** that sends only relevant chunks to the LLM
- ⚡ **Streaming responses** for a real-time chat experience
- 💬 **Multi-chat interface** with a new chat workspace
- 📤 **Export chat history**
- 🌓 **Dark / light mode**
- 📱 **Responsive UI** built with Tailwind CSS and shadcn/ui
- 🧠 **Client state management** with Zustand
- 🔒 **Secure server-side API calls** so API keys are never exposed to the browser

---

## 🛠️ Tech Stack

**Frontend**

- Next.js 16
- React 19
- TypeScript
- Tailwind CSS
- shadcn/ui
- Lucide Icons
- Zustand

**Backend**

- Next.js Route Handlers
- OpenRouter API
- LangChain
- pdf2json

**AI & NLP**

- Retrieval-Augmented Generation (RAG)
- Recursive Character Text Splitter
- Context retrieval
- Streaming responses

**Deployment**

- Vercel

---

## 🧠 How RAG Works

1. The user uploads a PDF document.
2. The document is parsed with **pdf2json**.
3. **LangChain** splits the text into chunks.
4. The chunks are stored in memory.
5. The user asks a question.
6. The most relevant chunks are retrieved for that question.
7. Only the retrieved context is sent to the LLM through **OpenRouter**.
8. The response is streamed back to the chat interface.

---

## 📂 Project Structure

```
app/
├── api/
│   ├── chat/            # Chat and streaming route
│   ├── upload/          # PDF upload and processing route
│   └── test-agents/
├── dashboard/           # Dashboard page
│
components/
├── common/
├── dashboard/
├── landing/
└── ui/                  # shadcn/ui components
│
lib/
├── document/            # PDF parsing and chunking
└── rag/                 # Retrieval logic
│
store/                   # Zustand stores
types/                   # TypeScript types
```

---

## ⚙️ Installation

**1. Clone the repository**

```bash
git clone https://github.com/Jainishd24/AgentForge-AI.git
```

**2. Move into the project**

```bash
cd AgentForge-AI
```

**3. Install dependencies**

```bash
npm install
```

**4. Create a `.env` file** in the project root

```env
OPENROUTER_API_KEY=your_api_key
OPENROUTER_MODEL=your_model
```

**5. Run locally**

```bash
npm run dev
```

**6. Open** [http://localhost:3000](http://localhost:3000)

> ⚠️ Never commit your `.env` file. Keep it in `.gitignore`.

---

## 🚀 Production Build

```bash
npm run build
npm start
```

---

## ⚠️ Limitations

- Document chunks are stored **in memory**, so they are not persisted across server restarts.
- Chat history is not persisted between sessions.
- Only PDF files are supported, one file at a time.
- Answer quality depends on the selected OpenRouter model and the quality of the PDF text extraction.

---

## 🔮 Future Improvements

- Vector database integration for persistent, embedding-based retrieval
- Persistent chat history
- User authentication
- Multiple file uploads
- OCR support for scanned PDFs
- Citation generation with source references
- Multi-agent collaboration
- Voice input
- Image understanding
- Cloud storage

---

## 📄 License

This project is licensed under the MIT License. See the [LICENSE](https://github.com/Jainishd24/AgentForge-AI/blob/master/LICENSE) file for details.

---

## 👨‍💻 Author

**Jainish Devpura**

- GitHub: [Jainishd24](https://github.com/Jainishd24)
- LinkedIn: [jainish-devpura](https://www.linkedin.com/in/jainish-devpura/)

---

⭐ If you found this project useful, consider giving it a star on GitHub!
