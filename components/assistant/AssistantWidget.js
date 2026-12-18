'use client';

import { useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';

export default function AssistantWidget({ role = 'GUEST' }) {
  const [isOpen, setIsOpen] = useState(false);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [messages, setMessages] = useState([
    { sender: 'bot', text: 'Salam! Main KaamZone Assistant hoon. Aap ki kia madad kar sakta hoon?' }
  ]);

  const router = useRouter();
  const currentPath = usePathname() || '/';

  // Speak text using browser Text-to-Speech
  const speakText = (text) => {
    if ('speechSynthesis' in window && text) {
      window.speechSynthesis.cancel(); // Stop any active speech
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = 0.95;
      window.speechSynthesis.speak(utterance);
    }
  };

  const handleSend = async (messageToSend) => {
    const query = messageToSend || input;
    if (!query.trim()) return;

    setMessages((prev) => [...prev, { sender: 'user', text: query }]);
    setInput('');
    setLoading(true);

    try {
      const res = await fetch('/api/assistant/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: query,
          role: role,
          currentPath: currentPath,
        }),
      });

      const data = await res.json();

      // Add response
      setMessages((prev) => [
        ...prev,
        { sender: 'bot', text: data.message, steps: data.steps || [] }
      ]);

      // Speak response back
      speakText(data.message);

      // Handle Automatic Navigation
      if (data.action?.type === 'navigate' && data.action?.path) {
        setTimeout(() => {
          router.push(data.action.path);
        }, 1200);
      }

    } catch (err) {
      setMessages((prev) => [
        ...prev,
        { sender: 'bot', text: 'Maaf karen, abhi connect nahi ho pa raha.' }
      ]);
    } finally {
      setLoading(false);
    }
  };

  // Voice Input (Speech-to-Text)
  const handleVoiceListen = () => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      alert("Aap ka browser voice input support nahi karta.");
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.lang = 'en-US'; // Captures English and Roman Urdu easily
    recognition.interimResults = false;

    recognition.onstart = () => setIsListening(true);
    recognition.onend = () => setIsListening(false);

    recognition.onresult = (event) => {
      const transcript = event.results[0][0].transcript;
      setInput(transcript);
      handleSend(transcript);
    };

    recognition.start();
  };

  return (
    <div className="fixed bottom-6 right-6 z-50">
      {/* Widget Trigger Button */}
      {!isOpen && (
        <button
          onClick={() => setIsOpen(true)}
          className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold p-4 rounded-full shadow-2xl transition transform hover:scale-105 flex items-center gap-2"
        >
          🎤 <span>KaamZone AI</span>
        </button>
      )}

      {/* Floating Chat Interface */}
      {isOpen && (
        <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-80 md:w-96 flex flex-col h-[480px] overflow-hidden">
          {/* Header */}
          <div className="bg-emerald-700 text-white p-4 flex justify-between items-center">
            <div>
              <h3 className="font-bold text-sm">KaamZone Assistant</h3>
              <p className="text-xs text-emerald-200">Voice & Text Support</p>
            </div>
            <button onClick={() => setIsOpen(false)} className="text-white hover:text-emerald-200 text-xl font-bold">
              ✕
            </button>
          </div>

          {/* Messages Area */}
          <div className="flex-1 p-4 overflow-y-auto space-y-3 bg-slate-50 text-sm">
            {messages.map((m, idx) => (
              <div key={idx} className={m.sender === 'user' ? 'text-right' : 'text-left'}>
                <div
                  className={`inline-block p-3 rounded-2xl max-w-[85%] ${m.sender === 'user'
                    ? 'bg-emerald-600 text-white rounded-br-none'
                    : 'bg-white text-slate-800 border border-slate-200 shadow-sm rounded-bl-none'
                    }`}
                >
                  <p>{m.text}</p>
                  {m.steps && m.steps.length > 0 && (
                    <ol className="mt-2 list-decimal list-inside text-xs text-slate-600 space-y-1 border-t border-slate-100 pt-2">
                      {m.steps.map((step, sIdx) => (
                        <li key={sIdx}>{step}</li>
                      ))}
                    </ol>
                  )}
                </div>
              </div>
            ))}
            {loading && <div className="text-xs text-slate-400 italic">Thinking...</div>}
          </div>

          {/* Input Bar */}
          <div className="p-3 bg-white border-t border-slate-100 flex items-center gap-2">
            <button
              onClick={handleVoiceListen}
              className={`p-2.5 rounded-xl border transition ${isListening ? 'bg-red-500 text-white animate-pulse' : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                }`}
              title="Speak"
            >
              🎤
            </button>
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSend()}
              placeholder="Poochhein (Ask something)..."
              className="flex-1 border border-slate-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
            <button
              onClick={() => handleSend()}
              disabled={loading}
              className="bg-emerald-600 text-white font-bold px-3 py-2 rounded-xl text-sm hover:bg-emerald-700 disabled:opacity-50"
            >
              Send
            </button>
          </div>
        </div>
      )}
    </div>
  );
}