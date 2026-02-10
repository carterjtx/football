'use client';

import { useState, useEffect, useRef } from 'react';

interface Message {
  id: string;
  text: string;
  createdAt: string;
  user: { id: string; name: string | null; image: string | null };
  reported: boolean;
}

export default function ChatBox({ seasonId, currentUserId }: { seasonId: string; currentUserId: string }) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [text, setText] = useState('');
  const [loading, setLoading] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetchMessages();
    const interval = setInterval(fetchMessages, 5000);
    return () => clearInterval(interval);
  }, [seasonId]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  async function fetchMessages() {
    const res = await fetch(`/api/seasons/${seasonId}/chat`);
    if (res.ok) {
      const data = await res.json();
      setMessages(data);
    }
  }

  async function sendMessage(e: React.FormEvent) {
    e.preventDefault();
    if (!text.trim()) return;
    setLoading(true);

    try {
      const res = await fetch(`/api/seasons/${seasonId}/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: text.trim() }),
      });
      if (res.ok) {
        setText('');
        fetchMessages();
      }
    } finally {
      setLoading(false);
    }
  }

  async function reportMessage(messageId: string) {
    await fetch(`/api/seasons/${seasonId}/chat/${messageId}/report`, { method: 'POST' });
    fetchMessages();
  }

  return (
    <div className="bg-gray-800 rounded-xl border border-gray-700 flex flex-col h-96">
      <div className="px-4 py-3 border-b border-gray-700">
        <h3 className="text-sm font-semibold text-gray-300">Season Chat</h3>
      </div>
      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {messages.map(msg => (
          <div key={msg.id} className={`flex gap-2 ${msg.user.id === currentUserId ? 'flex-row-reverse' : ''}`}>
            <div className="w-8 h-8 bg-gray-700 rounded-full flex items-center justify-center text-xs text-gray-400 flex-shrink-0">
              {msg.user.name?.[0] || '?'}
            </div>
            <div className={`max-w-[70%] ${msg.user.id === currentUserId ? 'bg-green-800/30' : 'bg-gray-700/50'} rounded-lg px-3 py-2`}>
              <p className="text-xs text-gray-400 mb-0.5">{msg.user.name}</p>
              <p className="text-sm text-gray-200">{msg.text}</p>
              {msg.user.id !== currentUserId && !msg.reported && (
                <button onClick={() => reportMessage(msg.id)} className="text-xs text-gray-500 hover:text-red-400 mt-1">
                  Report
                </button>
              )}
            </div>
          </div>
        ))}
        <div ref={bottomRef} />
      </div>
      <form onSubmit={sendMessage} className="p-3 border-t border-gray-700 flex gap-2">
        <input
          type="text"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Type a message..."
          maxLength={500}
          className="flex-1 bg-gray-900 border border-gray-600 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-green-500"
        />
        <button
          type="submit"
          disabled={loading || !text.trim()}
          className="bg-green-600 hover:bg-green-700 disabled:bg-gray-600 text-white px-4 py-2 rounded-lg text-sm font-medium transition"
        >
          Send
        </button>
      </form>
    </div>
  );
}
