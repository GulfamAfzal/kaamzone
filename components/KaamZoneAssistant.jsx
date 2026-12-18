"use client";

import { useState } from "react";
import { useRouter, usePathname } from "next/navigation"; // For Next.js App Router (or use next/router for Pages Router)

export default function KaamZoneAssistant({ userRole = "GUEST" }) {
    const [input, setInput] = useState("");
    const [loading, setLoading] = useState(false);
    const [messages, setMessages] = useState([]);

    const router = useRouter();
    const currentPath = usePathname() || "/";

    // 🔴 YOUR FUNCTION LIVES HERE
    const sendToAssistant = async (message, role = userRole, path = currentPath) => {
        try {
            setLoading(true);

            const res = await fetch("/api/assistant/chat", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ message, role, currentPath: path })
            });

            const data = await res.json();

            // 1. Add AI Response to Chat UI
            setMessages((prev) => [
                ...prev,
                { sender: "user", text: message },
                { sender: "bot", text: data.message, steps: data.steps }
            ]);

            // 2. Text-to-Speech: Speak the response out loud
            if ("speechSynthesis" in window && data.message) {
                const utterance = new SpeechSynthesisUtterance(data.message);
                window.speechSynthesis.speak(utterance);
            }

            // 3. Auto Navigation: Redirect if n8n returned a route action
            if (data.action?.type === "navigate" && data.action?.path) {
                // Delay slightly so the user hears/sees the message before jumping pages
                setTimeout(() => {
                    router.push(data.action.path);
                }, 1500);
            }

            return data;
        } catch (err) {
            console.error("Assistant Error:", err);
            return { message: "Error connecting to assistant" };
        } finally {
            setLoading(false);
        }
    };

    // Web Speech API: Voice-to-Text handler
    const handleVoiceInput = () => {
        const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
        if (!SpeechRecognition) {
            alert("Speech recognition is not supported in this browser.");
            return;
        }

        const recognition = new SpeechRecognition();
        recognition.lang = "en-US"; // Accepts Roman Urdu / English speech well
        recognition.start();

        recognition.onresult = (event) => {
            const transcript = event.results[0][0].transcript;
            setInput(transcript);
            sendToAssistant(transcript); // Automatically send recorded voice input
        };
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        if (!input.trim()) return;
        sendToAssistant(input);
        setInput("");
    };

    return (
        <div className="fixed bottom-5 right-5 z-50 bg-white shadow-xl rounded-2xl p-4 w-80 border">
            <h3 className="font-bold text-lg mb-2">KaamZone Voice Assistant</h3>

            {/* Messages Window */}
            <div className="h-48 overflow-y-auto mb-3 text-sm space-y-2">
                {messages.map((m, idx) => (
                    <div key={idx} className={m.sender === "user" ? "text-right font-medium" : "text-left text-gray-700"}>
                        <p className="bg-gray-100 p-2 rounded-lg inline-block">{m.text}</p>
                        {m.steps?.length > 0 && (
                            <ul className="list-disc ml-4 text-xs mt-1 text-gray-500">
                                {m.steps.map((s, sIdx) => <li key={sIdx}>{s}</li>)}
                            </ul>
                        )}
                    </div>
                ))}
            </div>

            {/* Input controls */}
            <form onSubmit={handleSubmit} className="flex gap-2">
                <input
                    type="text"
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    placeholder="Ask something..."
                    className="flex-1 text-sm border p-2 rounded-md"
                />
                <button type="button" onClick={handleVoiceInput} className="p-2 bg-gray-200 rounded-md">
                    🎤
                </button>
                <button type="submit" disabled={loading} className="p-2 bg-blue-600 text-white rounded-md text-sm">
                    Send
                </button>
            </form>
        </div>
    );
}