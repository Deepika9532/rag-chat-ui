import { useState, useRef, useEffect } from "react";
import axios from "axios";

const API_BASE = process.env.REACT_APP_API_URL || "http://localhost:8080";

export default function App() {
  const [messages, setMessages] = useState([
    { role: "assistant", content: "Hi! Upload a PDF document and ask me anything about it.", sources: [] }
  ]);
  const [input, setInput]         = useState("");
  const [loading, setLoading]     = useState(false);
  const [collection, setCollection] = useState("default");
  const [uploading, setUploading] = useState(false);
  const [uploadStatus, setUploadStatus] = useState(null);
  const [dragOver, setDragOver]   = useState(false);
  const fileRef = useRef(null);
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const uploadFile = async (file) => {
    if (!file || !file.name.endsWith(".pdf")) {
      setUploadStatus({ ok: false, msg: "Only PDF files supported." });
      return;
    }
    setUploading(true); setUploadStatus(null);
    const form = new FormData();
    form.append("file", file);
    form.append("collection_name", collection);
    try {
      const { data } = await axios.post(`${API_BASE}/upload`, form);
      setUploadStatus({ ok: true, msg: `✅ ${data.filename} — ${data.chunks_indexed} chunks indexed` });
    } catch {
      setUploadStatus({ ok: false, msg: "Upload failed. Is the RAG API running?" });
    }
    setUploading(false);
  };

  const sendMessage = async () => {
    const q = input.trim();
    if (!q || loading) return;
    setInput("");
    setMessages(prev => [...prev, { role: "user", content: q, sources: [] }]);
    setLoading(true);
    const t0 = Date.now();
    try {
      const { data } = await axios.post(`${API_BASE}/query`, {
        question: q,
        collection_name: collection,
        top_k: 4
      });
      setMessages(prev => [...prev, {
        role: "assistant",
        content: data.answer,
        sources: data.sources || [],
        latency: data.latency_ms || (Date.now() - t0)
      }]);
    } catch {
      setMessages(prev => [...prev, {
        role: "assistant",
        content: "⚠️ Could not reach the RAG API. Make sure the backend is running.",
        sources: []
      }]);
    }
    setLoading(false);
  };

  return (
    <div className="min-h-screen bg-gray-950 text-gray-100 flex flex-col font-sans">
      {/* Header */}
      <header className="border-b border-gray-800 px-6 py-4 flex items-center justify-between">
        <div>
          <h1 className="text-lg font-bold text-white">Document Chat Interface</h1>
          <p className="text-xs text-gray-500">Powered by RAG API + Anthropic Claude · github.com/Deepika9532</p>
        </div>
        <div className="flex items-center gap-3">
          <input
            className="bg-gray-800 border border-gray-700 rounded-lg px-3 py-1.5 text-xs text-gray-200 w-36 focus:outline-none focus:border-blue-500"
            placeholder="collection name"
            value={collection}
            onChange={e => setCollection(e.target.value)}
          />
        </div>
      </header>

      <div className="flex flex-1 overflow-hidden max-w-5xl w-full mx-auto gap-0 px-0">

        {/* Sidebar - Upload */}
        <aside className="w-64 border-r border-gray-800 p-5 flex flex-col gap-4 shrink-0">
          <p className="text-xs text-gray-500 uppercase tracking-widest">Upload Document</p>

          {/* Drop zone */}
          <div
            className={`border-2 border-dashed rounded-xl p-6 text-center cursor-pointer transition ${
              dragOver ? "border-blue-500 bg-blue-950/30" : "border-gray-700 hover:border-gray-500"
            }`}
            onClick={() => fileRef.current.click()}
            onDragOver={e => { e.preventDefault(); setDragOver(true); }}
            onDragLeave={() => setDragOver(false)}
            onDrop={e => { e.preventDefault(); setDragOver(false); uploadFile(e.dataTransfer.files[0]); }}
          >
            <div className="text-3xl mb-2">📄</div>
            <p className="text-xs text-gray-400">Drag & drop PDF or click to browse</p>
            <input ref={fileRef} type="file" accept=".pdf" className="hidden"
              onChange={e => uploadFile(e.target.files[0])} />
          </div>

          {uploading && <p className="text-xs text-blue-400">Uploading & indexing...</p>}
          {uploadStatus && (
            <p className={`text-xs ${uploadStatus.ok ? "text-green-400" : "text-red-400"}`}>
              {uploadStatus.msg}
            </p>
          )}

          <div className="mt-auto">
            <p className="text-xs text-gray-600">Collection: <span className="text-gray-400">{collection}</span></p>
          </div>
        </aside>

        {/* Chat area */}
        <div className="flex-1 flex flex-col overflow-hidden">
          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-6 space-y-5">
            {messages.map((msg, i) => (
              <div key={i} className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}>
                <div className={`max-w-xl ${msg.role === "user" ? "bg-blue-600 text-white" : "bg-gray-800 text-gray-200"} rounded-2xl px-5 py-3 text-sm leading-relaxed`}>
                  <p>{msg.content}</p>
                  {msg.sources?.length > 0 && (
                    <div className="mt-3 pt-3 border-t border-gray-700 space-y-1">
                      <p className="text-xs text-gray-500 uppercase tracking-widest">Sources</p>
                      {msg.sources.map((s, j) => (
                        <p key={j} className="text-xs text-gray-400 bg-gray-900 rounded-lg px-3 py-1.5">"{s}"</p>
                      ))}
                    </div>
                  )}
                  {msg.latency && (
                    <p className="text-xs text-gray-500 mt-2">{msg.latency}ms</p>
                  )}
                </div>
              </div>
            ))}
            {loading && (
              <div className="flex justify-start">
                <div className="bg-gray-800 rounded-2xl px-5 py-3">
                  <div className="flex gap-1.5 items-center">
                    <span className="w-2 h-2 bg-blue-400 rounded-full animate-bounce" style={{ animationDelay: "0ms" }} />
                    <span className="w-2 h-2 bg-blue-400 rounded-full animate-bounce" style={{ animationDelay: "150ms" }} />
                    <span className="w-2 h-2 bg-blue-400 rounded-full animate-bounce" style={{ animationDelay: "300ms" }} />
                  </div>
                </div>
              </div>
            )}
            <div ref={bottomRef} />
          </div>

          {/* Input */}
          <div className="border-t border-gray-800 px-6 py-4">
            <div className="flex gap-3">
              <input
                className="flex-1 bg-gray-800 border border-gray-700 rounded-xl px-4 py-3 text-sm text-gray-200 placeholder-gray-500 focus:outline-none focus:border-blue-500"
                placeholder="Ask a question about your document..."
                value={input}
                onChange={e => setInput(e.target.value)}
                onKeyDown={e => e.key === "Enter" && sendMessage()}
              />
              <button
                onClick={sendMessage}
                disabled={loading || !input.trim()}
                className="px-5 py-3 bg-blue-600 hover:bg-blue-500 disabled:opacity-40 text-white text-sm font-semibold rounded-xl transition"
              >
                Send
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
