'use client';

import { useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

const MAX_MESSAGE = 500;

export default function AssistantWidget() {
  const [isOpen, setIsOpen] = useState(false);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [speak, setSpeak] = useState(false); // FE-21: voice replies are off until the user turns them on
  const [notice, setNotice] = useState('');
  const [voiceLang, setVoiceLang] = useState('en-US');
  const [messages, setMessages] = useState([
    { sender: 'bot', text: 'Salam! Main KaamZone Assistant hoon. Aap ki kia madad kar sakta hoon?' },
  ]);
  const listRef = useRef(null);
  const currentPath = usePathname() || '/';

  const speakText = (text) => {
    if (!speak || !('speechSynthesis' in window) || !text) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = voiceLang;
    utterance.rate = 0.95;
    window.speechSynthesis.speak(utterance);
  };

  const scrollDown = () => setTimeout(() => listRef.current?.scrollTo({ top: listRef.current.scrollHeight }), 0);

  const handleSend = async (messageToSend) => {
    const query = (messageToSend ?? input).trim();
    if (!query || loading) return;
    setNotice('');
    setMessages((prev) => [...prev, { sender: 'user', text: query }]);
    setInput('');
    setLoading(true);
    scrollDown();

    try {
      // The server decides the role from the session (BE-06), so it is not sent.
      const res = await fetch('/api/assistant/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: query, currentPath }),
      });
      const data = await res.json();
      setMessages((prev) => [...prev, { sender: 'bot', text: data.message, steps: data.steps || [], action: data.action }]);
      speakText(data.message);
    } catch {
      setMessages((prev) => [...prev, { sender: 'bot', text: 'Maaf karen, abhi connect nahi ho pa raha.' }]);
    } finally {
      setLoading(false);
      scrollDown();
    }
  };

  const handleVoiceListen = () => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setNotice('Aap ka browser voice input support nahi karta. Please type your question.');
      return;
    }
    const recognition = new SpeechRecognition();
    recognition.lang = voiceLang;
    recognition.interimResults = false;
    recognition.onstart = () => setIsListening(true);
    recognition.onend = () => setIsListening(false);
    recognition.onerror = () => setNotice('Voice input stopped. Please try again or type.');
    recognition.onresult = (event) => handleSend(event.results[0][0].transcript);
    recognition.start();
  };

  return (
    <div className="fixed bottom-6 right-6 z-50">
      {!isOpen && (
        <button aria-label="Open KaamZone assistant" className="flex items-center gap-2 rounded-full bg-emerald-600 p-4 font-bold text-white shadow-2xl transition hover:scale-105 hover:bg-emerald-700" onClick={() => setIsOpen(true)} type="button">
          <span aria-hidden="true">💬</span> <span>KaamZone help</span>
        </button>
      )}

      {isOpen && (
        <div aria-label="KaamZone assistant" className="flex h-[480px] w-80 flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl md:w-96" role="dialog">
          <div className="flex items-center justify-between bg-emerald-700 p-4 text-white">
            <div>
              <h2 className="text-sm font-bold">KaamZone Assistant</h2>
              <label className="mt-1 flex cursor-pointer items-center gap-2 text-xs text-emerald-100">
                <input checked={speak} onChange={(e) => { setSpeak(e.target.checked); if (!e.target.checked) window.speechSynthesis?.cancel(); }} type="checkbox" />
                Read replies aloud
              </label>
              <label className="mt-1 flex items-center gap-2 text-xs text-emerald-100">
                Voice language
                <select className="rounded bg-emerald-800 px-1 py-0.5 text-xs text-white" onChange={(e) => setVoiceLang(e.target.value)} value={voiceLang}>
                  <option value="en-US">English / Roman Urdu</option>
                  <option value="ur-PK">اردو (Urdu)</option>
                </select>
              </label>
            </div>
            <button aria-label="Close assistant" className="text-xl font-bold text-white hover:text-emerald-200" onClick={() => setIsOpen(false)} type="button">✕</button>
          </div>

          <div aria-live="polite" className="flex-1 space-y-3 overflow-y-auto bg-slate-50 p-4 text-sm" ref={listRef}>
            {messages.map((m, idx) => (
              <div className={m.sender === 'user' ? 'text-right' : 'text-left'} key={idx}>
                <div className={`inline-block max-w-[85%] rounded-2xl p-3 ${m.sender === 'user' ? 'rounded-br-none bg-emerald-600 text-white' : 'rounded-bl-none border border-slate-200 bg-white text-slate-800 shadow-sm'}`}>
                  <p>{m.text}</p>
                  {m.steps?.length > 0 && (
                    <ol className="mt-2 list-inside list-decimal space-y-1 border-t border-slate-100 pt-2 text-xs text-slate-600">
                      {m.steps.map((step, sIdx) => <li key={sIdx}>{step}</li>)}
                    </ol>
                  )}
                  {/* The user chooses to follow a link; the page no longer jumps by itself */}
                  {m.action?.path && <Link className="mt-2 inline-block text-xs font-bold text-emerald-700 underline" href={m.action.path} onClick={() => setIsOpen(false)}>{m.action.label || 'Open page'} &rarr;</Link>}
                </div>
              </div>
            ))}
            {loading && <div className="text-xs italic text-slate-500">Thinking...</div>}
          </div>

          {notice && <p className="bg-amber-50 px-3 py-2 text-xs text-amber-800" role="status">{notice}</p>}
          <form className="flex items-center gap-2 border-t border-slate-100 bg-white p-3" onSubmit={(e) => { e.preventDefault(); handleSend(); }}>
            <button aria-label="Speak your question" className={`rounded-xl border p-2.5 transition ${isListening ? 'animate-pulse bg-red-500 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'}`} onClick={handleVoiceListen} type="button">🎤</button>
            <label className="sr-only" htmlFor="assistant-input">Your question</label>
            <input className="flex-1 rounded-xl border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500" id="assistant-input" maxLength={MAX_MESSAGE} onChange={(e) => setInput(e.target.value)} placeholder="Poochhein (Ask something)..." type="text" value={input} />
            <button className="rounded-xl bg-emerald-600 px-3 py-2 text-sm font-bold text-white hover:bg-emerald-700 disabled:opacity-50" disabled={loading || !input.trim()} type="submit">Send</button>
          </form>
        </div>
      )}
    </div>
  );
}
