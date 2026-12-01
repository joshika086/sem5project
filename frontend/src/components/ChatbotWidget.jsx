import React, { useState } from 'react';
import { MessageSquare, Send, X } from 'lucide-react';
import { aiApi } from '../services/api';

const QUICK_QUESTIONS = [
  'How do I register a complaint?',
  'How can I track my complaint?',
  'Which department should I select?',
  'What does In Progress mean?',
  'How long will complaint resolution take?',
  'How do I contact the department?',
];

export default function ChatbotWidget() {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [modeNotice, setModeNotice] = useState('');
  const [messages, setMessages] = useState([
    {
      sender: 'bot',
      text: 'Hello! I am the Grievance Assistant. Ask me how to register or track a complaint, choose a department, or check resolution timelines.',
    },
  ]);

  async function sendMessage(textToSend) {
    const trimmed = (textToSend || input).trim();
    if (!trimmed || loading) return;

    setMessages((prev) => [...prev, { sender: 'user', text: trimmed }]);
    if (!textToSend) setInput('');
    setLoading(true);

    try {
      const res = await aiApi.chatbot(trimmed);
      setModeNotice(res.data.modeNotice || '');
      setMessages((prev) => [...prev, { sender: 'bot', text: res.data.reply }]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          sender: 'bot',
          text: 'Unable to reach the assistant right now. Please check that the backend server is running.',
        },
      ]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fixed bottom-5 right-5 z-50">
      {open && (
        <div className="mb-3 w-[340px] sm:w-[380px] bg-white border border-[#E5E7EB] rounded-2xl shadow-lg overflow-hidden flex flex-col max-h-[520px]">
          <div className="bg-[#1E3A8A] text-white px-4 py-3 flex items-center justify-between">
            <div>
              <h3 className="text-sm font-semibold">Grievance Assistant</h3>
              <p className="text-[11px] text-blue-100">Citizen Help Desk</p>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="p-1 rounded hover:bg-white/10"
              aria-label="Close Grievance Assistant"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {modeNotice && (
            <div className="bg-[#EFF6FF] border-b border-[#E5E7EB] px-3 py-1.5 text-[11px] text-[#1E3A8A]">
              {modeNotice}
            </div>
          )}

          <div className="flex-1 overflow-y-auto p-3.5 space-y-3 bg-white">
            {messages.map((m, i) => (
              <div key={i} className={`flex ${m.sender === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div
                  className={`max-w-[85%] rounded-xl px-3.5 py-2 text-xs leading-relaxed ${
                    m.sender === 'user'
                      ? 'bg-[#1E3A8A] text-white'
                      : 'bg-[#EFF6FF] text-[#1F2937] border border-blue-100'
                  }`}
                >
                  {m.text}
                </div>
              </div>
            ))}
            {loading && <div className="text-xs text-gray-500">Grievance Assistant is typing...</div>}
          </div>

          <div className="px-3 py-2 border-t border-[#E5E7EB] bg-gray-50 flex flex-wrap gap-1.5">
            {QUICK_QUESTIONS.map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => sendMessage(q)}
                className="text-[11px] px-2.5 py-1 rounded-full bg-white border border-[#E5E7EB] hover:border-[#1E3A8A] text-[#1E3A8A] transition-colors"
              >
                {q}
              </button>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage();
            }}
            className="p-2.5 border-t border-[#E5E7EB] bg-white flex items-center gap-2"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Type your question..."
              className="flex-1 text-sm border border-[#E5E7EB] rounded-lg px-3 py-2 focus:outline-none focus:border-[#1E3A8A]"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              className="p-2.5 rounded-lg bg-[#1E3A8A] text-white hover:bg-[#172E6E] disabled:opacity-50"
              aria-label="Send message"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      )}

      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex items-center gap-2 bg-[#1E3A8A] hover:bg-[#172E6E] text-white px-4 py-3 rounded-full shadow-md transition-colors"
        aria-label="Open Grievance Assistant"
      >
        <MessageSquare className="w-5 h-5" />
        <span className="text-sm font-medium hidden sm:inline">Grievance Assistant</span>
      </button>
    </div>
  );
}
