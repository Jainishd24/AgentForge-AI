# 🤖 AgentForge AI

> **AI-Powered Multi-Agent Workspace with Retrieval-Augmented Generation (RAG)**

AgentForge AI is a modern AI workspace that enables users to upload documents, extract information, and interact with multiple AI agents through an intelligent Retrieval-Augmented Generation (RAG) pipeline.

Built with **Next.js 16**, **React 19**, **TypeScript**, **LangChain**, and **OpenRouter**, the application provides context-aware responses by retrieving only the most relevant document chunks instead of sending entire documents to the LLM.

---

## 📸 Preview

| Landing Page |

<img width="1897" height="833" alt="image" src="https://github.com/user-attachments/assets/0d9410c0-a75b-4281-9d02-273437b29ac2" />

| Dashboard |

<img width="1917" height="915" alt="image" src="https://github.com/user-attachments/assets/f8db3ad7-873d-4df5-8de0-42e7c2b3fd0b" />


---

# ✨ Features

- 🤖 AI-powered chat using OpenRouter
- 📄 PDF document upload
- 📚 Retrieval-Augmented Generation (RAG)
- 🧩 LangChain document chunking
- 🔍 Context-aware document retrieval
- ⚡ Streaming AI responses
- 💬 Multi-chat interface
- 🌓 Dark / Light mode
- 📤 Export chat history
- 📱 Responsive UI
- ⚙️ Modern Dashboard
- 🎨 Beautiful user experience
- 🔒 Secure server-side API calls

---

# 🏗️ Tech Stack

## Frontend

- Next.js 16
- React 19
- TypeScript
- Tailwind CSS
- shadcn/ui
- Lucide Icons
- Zustand

## Backend

- Next.js Route Handlers
- OpenRouter API
- LangChain
- pdf2json

## AI & NLP

- Retrieval-Augmented Generation (RAG)
- Recursive Character Text Splitter
- Context Retrieval
- Streaming Responses

---

# 📂 Project Structure

```
app/
│
├── api/
│   ├── chat/
│   ├── upload/
│   └── test-agents/
│
├── dashboard/
│
components/
│
├── common/
├── dashboard/
├── landing/
├── ui/
│
lib/
│
├── document/
├── rag/
│
store/
│
types/
```

---

# ⚙️ Installation

Clone the repository

```bash
git clone https://github.com/Jainishd24/AgentForge-AI.git
```

Move into the project

```bash
cd AgentForge-AI
```

Install dependencies

```bash
npm install
```

Create an environment file

```env
OPENROUTER_API_KEY=YOUR_API_KEY
OPENROUTER_MODEL=YOUR_MODEL
```

Run locally

```bash
npm run dev
```

Open

```
http://localhost:3000
```

---

# 🚀 Production Build

```bash
npm run build
```

Start production server

```bash
npm start
```

---

# 🧠 How RAG Works

1. User uploads a document.
2. The document is parsed using **pdf2json**.
3. LangChain splits the text into semantic chunks.
4. Chunks are stored in memory.
5. User asks a question.
6. Relevant chunks are retrieved.
7. Only the retrieved context is sent to the LLM.
8. The AI generates accurate, context-aware responses.

---

# 📌 Key Features Implemented

- PDF Upload
- Document Parsing
- Text Chunking
- Context Retrieval
- AI Chat
- Streaming Responses
- Theme Toggle
- New Chat Workspace
- Export Chat
- Responsive Design

---

# 📈 Future Improvements

- Vector Database Integration
- Persistent Chat History
- Authentication
- Multiple File Uploads
- OCR Support
- Voice Input
- Image Understanding
- Citation Generation
- AI Agent Collaboration
- Cloud Storage

---

# 📄 License

This project is licensed under the **MIT License**.

See the [LICENSE](LICENSE) file for more information.

---

# 👨‍💻 Author

**Jainish Devpura**

- GitHub: https://github.com/Jainishd24
- LinkedIn: https://www.linkedin.com/in/jainish-devpura/

---

# ⭐ Support

If you found this project helpful, consider giving it a ⭐ on GitHub!

It helps others discover the project and motivates further development.
