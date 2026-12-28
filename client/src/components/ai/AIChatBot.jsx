import { useState, useRef, useEffect } from 'react';
import { X, Send, Loader2, Sparkles, Minimize2, Maximize2 } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import { aiService } from '../../services/aiService';
import { useProject } from '../../context/ProjectContext';

const QUICK_PROMPTS = [
  'Which issues are critical?',
  'Summarize this sprint',
  'Which tasks are unassigned?',
  'What should I work on next?',
];

const AIChatBot = () => {
  const { activeProject } = useProject();
  const [open, setOpen] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState([
    {
      role: 'model',
      content:
        'Ask about blockers, unassigned work, sprint progress, or draft a clear issue description.',
      time: new Date(),
    },
  ]);
  const bottomRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, open]);

  useEffect(() => {
    if (open) inputRef.current?.focus();
  }, [open]);

  const sendMessage = async (text = input.trim()) => {
    if (!text || loading) return;
    setInput('');

    setMessages((prev) => [...prev, { role: 'user', content: text, time: new Date() }]);
    setLoading(true);

    try {
      const firstUserIdx = messages.findIndex((m) => m.role === 'user');
      const history = (firstUserIdx === -1 ? [] : messages.slice(firstUserIdx)).map((m) => ({
        role: m.role,
        content: m.content,
      }));
      const res = await aiService.chat(text, activeProject?._id, history);
      setMessages((prev) => [...prev, { role: 'model', content: res.reply, time: new Date() }]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          role: 'model',
          content: err.message || 'Unable to reach Gemini AI right now.',
          time: new Date(),
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      {/* Trigger */}
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={`
          fixed bottom-5 right-5 z-40 inline-flex items-center gap-2 px-3.5 py-2.5 rounded-full
          bg-[#0C0C0E] dark:bg-white text-white dark:text-[#0C0C0E]
          border border-[#26262B] dark:border-[#E4E4E7]
          shadow-lg text-[13px] font-medium
          transition-all duration-150
          ${open ? 'opacity-0 pointer-events-none scale-95' : 'opacity-100 scale-100'}
        `}
        aria-label="Open Orbit AI"
      >
        <Sparkles size={15} className="text-[#F97316]" />
        <span>Ask AI</span>
      </button>

      {/* Panel */}
      <div
        className={`
          fixed bottom-5 right-5 z-50 bg-white dark:bg-[#141417]
          rounded-xl border border-[#E4E4E7] dark:border-[#26262B] shadow-2xl
          flex flex-col transition-all duration-200 origin-bottom-right
          ${open ? 'scale-100 opacity-100' : 'scale-95 opacity-0 pointer-events-none'}
          ${expanded ? 'w-[min(480px,calc(100vw-2.5rem))] h-[min(600px,calc(100vh-5rem))]' : 'w-[min(352px,calc(100vw-2.5rem))] h-[min(480px,calc(100vh-5rem))]'}
        `}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-[#E4E4E7] dark:border-[#26262B] shrink-0">
          <div className="flex items-center gap-2">
            <Sparkles size={15} className="text-[#F97316]" />
            <span className="font-display text-sm font-medium text-[#0C0C0E] dark:text-white">
              Orbit AI
            </span>
            <span className="text-xs text-zinc-400">Gemini AI</span>
          </div>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setExpanded((e) => !e)}
              className="p-1.5 rounded text-zinc-400 hover:text-[#0C0C0E] dark:hover:text-white"
              aria-label={expanded ? 'Compact assistant' : 'Expand assistant'}
            >
              {expanded ? <Minimize2 size={14} /> : <Maximize2 size={14} />}
            </button>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="p-1.5 rounded text-zinc-400 hover:text-[#0C0C0E] dark:hover:text-white"
              aria-label="Close assistant"
            >
              <X size={14} />
            </button>
          </div>
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {messages.map((msg, i) => (
            <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
              <div
                className={`max-w-[86%] rounded-lg px-3 py-2 text-[13px] leading-relaxed ${
                  msg.role === 'user'
                    ? 'bg-[#0C0C0E] text-white dark:bg-white dark:text-[#0C0C0E]'
                    : 'bg-zinc-100 dark:bg-[#1C1C21] text-zinc-800 dark:text-zinc-200'
                }`}
              >
                {msg.role === 'model' ? (
                  <div className="prose prose-sm dark:prose-invert max-w-none">
                    <ReactMarkdown>{msg.content}</ReactMarkdown>
                  </div>
                ) : (
                  <p>{msg.content}</p>
                )}
              </div>
            </div>
          ))}

          {loading && (
            <div className="flex items-center gap-2 text-xs text-zinc-400">
              <Loader2 size={13} className="animate-spin text-[#F97316]" />
              Thinking...
            </div>
          )}
          <div ref={bottomRef} />
        </div>

        {/* Quick prompts */}
        {messages.length === 1 && (
          <div className="px-4 pb-2.5 flex flex-wrap gap-1.5">
            {QUICK_PROMPTS.map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => sendMessage(p)}
                className="text-xs px-2.5 py-1 rounded-md border border-[#E4E4E7] dark:border-[#26262B] text-zinc-600 dark:text-zinc-300 hover:border-[#F97316] hover:text-[#0C0C0E] dark:hover:text-white transition-colors"
              >
                {p}
              </button>
            ))}
          </div>
        )}

        {/* Composer */}
        <div className="p-3 border-t border-[#E4E4E7] dark:border-[#26262B] shrink-0">
          <div className="flex items-center gap-2">
            <input
              ref={inputRef}
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && sendMessage()}
              placeholder="Ask about this project"
              className="input flex-1 py-1.5 text-[13px]"
              disabled={loading}
            />
            <button
              type="button"
              onClick={() => sendMessage()}
              disabled={!input.trim() || loading}
              className="btn-primary p-2"
              aria-label="Send message"
            >
              {loading ? <Loader2 size={14} className="animate-spin" /> : <Send size={14} />}
            </button>
          </div>
        </div>
      </div>
    </>
  );
};

export default AIChatBot;
