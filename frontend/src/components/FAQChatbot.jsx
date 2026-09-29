import { useEffect, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import {
    BotMessageSquare,
    X,
    Send,
    Bot,
    User,
    Mic,
    Volume2,
    VolumeX,
    Loader2,
    Sparkles,
} from "lucide-react";

const API_URL = `${import.meta.env.VITE_API_BASE_URL}/ai/chat`;

export default function FAQChatbot() {
    const [open, setOpen] = useState(false);
    const [question, setQuestion] = useState("");
    const [loading, setLoading] = useState(false);

    // Voice input
    const [listening, setListening] = useState(false);

    // Voice output
    const [speaking, setSpeaking] = useState(false);
    const [speakingMessage, setSpeakingMessage] = useState(null);

    const recognitionRef = useRef(null);

    // Holds everything the recognizer has already FINALIZED,
    // so a pause mid-sentence doesn't wipe out earlier words.
    const finalTranscriptRef = useRef("");

    // True while the user wants listening to continue.
    // Lets us tell "browser auto-stopped after silence" apart
    // from "user pressed stop".
    const wantListeningRef = useRef(false);

    const [messages, setMessages] = useState([
        {
            type: "bot",
            text:
                "Hi! 👋 I'm JeevRaksha AI. Ask me anything about AMU, MRL, livestock treatment or the platform.",
        },
    ]);

    /*
     * ---------------------------------------------------------
     * STOP TEXT-TO-SPEECH
     * ---------------------------------------------------------
     */

    const stopSpeaking = () => {
        if ("speechSynthesis" in window) {
            window.speechSynthesis.cancel();
        }

        setSpeaking(false);
        setSpeakingMessage(null);
    };

    /*
     * ---------------------------------------------------------
     * CLEAN MARKDOWN FOR SPEECH
     * ---------------------------------------------------------
     */

    const cleanTextForSpeech = (text) => {
        if (!text) return "";

        return text
            .replace(/```[\s\S]*?```/g, "")
            .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
            .replace(/^#{1,6}\s*/gm, "")
            .replace(/[*_~`]/g, "")
            .replace(/^>\s*/gm, "")
            .replace(/^\s*[-+]\s+/gm, "")
            .replace(/^\s*\d+\.\s+/gm, "")
            .replace(/\n+/g, " ")
            .replace(/\s+/g, " ")
            .trim();
    };

    /*
     * ---------------------------------------------------------
     * TEXT TO SPEECH
     * ---------------------------------------------------------
     */

    // Preload voices — getVoices() often returns [] on the first
    // call because the list loads asynchronously.
    const voicesRef = useRef([]);

    useEffect(() => {
        if (!("speechSynthesis" in window)) return;

        const loadVoices = () => {
            voicesRef.current = window.speechSynthesis.getVoices();
        };

        loadVoices();
        window.speechSynthesis.onvoiceschanged = loadVoices;

        return () => {
            window.speechSynthesis.onvoiceschanged = null;
        };
    }, []);

    const speakAnswer = (text, messageIndex) => {
        if (!("speechSynthesis" in window)) {
            alert("Voice output is not supported in this browser.");
            return;
        }

        if (speaking && speakingMessage === messageIndex) {
            stopSpeaking();
            return;
        }

        stopSpeaking();

        const cleanText = cleanTextForSpeech(text);

        if (!cleanText) return;

        const utterance = new SpeechSynthesisUtterance(cleanText);

        const isHindiOrMarathi = /[\u0900-\u097F]/.test(cleanText);

        const voices = voicesRef.current.length
            ? voicesRef.current
            : window.speechSynthesis.getVoices();

        if (isHindiOrMarathi) {
            utterance.lang = "hi-IN";

            const indianVoice = voices.find(
                (voice) =>
                    voice.lang.toLowerCase().includes("hi-in") ||
                    voice.lang.toLowerCase().includes("hi") ||
                    voice.name.toLowerCase().includes("hindi")
            );

            if (indianVoice) {
                utterance.voice = indianVoice;
            }

            utterance.rate = 0.9;
        } else {
            utterance.lang = "en-IN";

            const indianEnglishVoice = voices.find(
                (voice) =>
                    voice.lang.toLowerCase().includes("en-in") ||
                    voice.name.toLowerCase().includes("india")
            );

            if (indianEnglishVoice) {
                utterance.voice = indianEnglishVoice;
            }

            utterance.rate = 0.95;
        }

        utterance.pitch = 1;

        utterance.onstart = () => {
            setSpeaking(true);
            setSpeakingMessage(messageIndex);
        };

        utterance.onend = () => {
            setSpeaking(false);
            setSpeakingMessage(null);
        };

        utterance.onerror = () => {
            setSpeaking(false);
            setSpeakingMessage(null);
        };

        window.speechSynthesis.speak(utterance);
    };

    /*
     * ---------------------------------------------------------
     * START VOICE INPUT
     * ---------------------------------------------------------
     */

    const createRecognition = () => {
        const SpeechRecognition =
            window.SpeechRecognition || window.webkitSpeechRecognition;

        if (!SpeechRecognition) return null;

        const recognition = new SpeechRecognition();

        recognition.lang = "en-IN";
        recognition.continuous = true;
        recognition.interimResults = true;

        recognition.onstart = () => {
            setListening(true);
        };

        recognition.onresult = (event) => {
            let interimTranscript = "";

            for (let i = event.resultIndex; i < event.results.length; i++) {
                const transcript = event.results[i][0].transcript;

                if (event.results[i].isFinal) {
                    // Commit finalized text so it survives pauses
                    // and future onresult calls.
                    finalTranscriptRef.current +=
                        (finalTranscriptRef.current ? " " : "") + transcript;
                } else {
                    interimTranscript += transcript;
                }
            }

            const combined = (
                finalTranscriptRef.current +
                (interimTranscript ? " " + interimTranscript : "")
            ).trim();

            if (combined) {
                setQuestion(combined);
            }
        };

        recognition.onerror = (event) => {
            console.error("Speech recognition error:", event.error);

            if (event.error === "not-allowed") {
                alert(
                    "Microphone permission was denied. Please allow microphone access."
                );
                wantListeningRef.current = false;
            }

            // "no-speech" / "network" etc. just end the current
            // session — onend below decides whether to restart.
            setListening(false);
        };

        recognition.onend = () => {
            recognitionRef.current = null;

            // Browsers auto-stop continuous recognition after a
            // bit of silence. If the user never pressed stop,
            // restart transparently instead of just going dead.
            if (wantListeningRef.current) {
                const restarted = createRecognition();

                if (restarted) {
                    recognitionRef.current = restarted;

                    try {
                        restarted.start();
                    } catch (error) {
                        console.error("Could not restart recognition:", error);
                        setListening(false);
                        wantListeningRef.current = false;
                    }
                }
            } else {
                setListening(false);
            }
        };

        return recognition;
    };

    const startListening = () => {
        if (loading) return;

        const SpeechRecognition =
            window.SpeechRecognition || window.webkitSpeechRecognition;

        if (!SpeechRecognition) {
            alert(
                "Voice input is not supported in this browser. Please use Google Chrome."
            );
            return;
        }

        stopSpeaking();

        if (recognitionRef.current) {
            wantListeningRef.current = false;
            recognitionRef.current.stop();
            recognitionRef.current = null;
        }

        // Seed with whatever text is already in the box so voice
        // input appends instead of clobbering typed text.
        finalTranscriptRef.current = question.trim();
        wantListeningRef.current = true;

        const recognition = createRecognition();

        if (!recognition) return;

        recognitionRef.current = recognition;

        try {
            recognition.start();
        } catch (error) {
            console.error("Could not start recognition:", error);
            setListening(false);
            wantListeningRef.current = false;
        }
    };

    /*
     * ---------------------------------------------------------
     * STOP VOICE INPUT
     * ---------------------------------------------------------
     */

    const stopListening = () => {
        wantListeningRef.current = false;

        if (recognitionRef.current) {
            recognitionRef.current.stop();
            recognitionRef.current = null;
        }

        setListening(false);
    };

    /*
     * ---------------------------------------------------------
     * TOGGLE MICROPHONE
     * ---------------------------------------------------------
     */

    const toggleListening = () => {
        if (listening) {
            stopListening();
        } else {
            startListening();
        }
    };

    /*
     * ---------------------------------------------------------
     * SEND MESSAGE TO GEMINI
     * ---------------------------------------------------------
     */

    const handleSend = async (customMessage = null) => {
        const textToSend = (
            customMessage !== null ? customMessage : question
        ).trim();

        if (!textToSend || loading) return;

        stopListening();
        stopSpeaking();
        finalTranscriptRef.current = "";

        setMessages((prev) => [
            ...prev,
            {
                type: "user",
                text: textToSend,
            },
        ]);

        setQuestion("");
        setLoading(true);

        try {
            const response = await fetch(API_URL, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({
                    message: textToSend,
                }),
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "AI request failed");
            }

            setMessages((prev) => [
                ...prev,
                {
                    type: "bot",
                    text: data.answer,
                },
            ]);
        } catch (error) {
            console.error("Chatbot error:", error);

            setMessages((prev) => [
                ...prev,
                {
                    type: "bot",
                    text:
                        "Sorry, I'm having trouble connecting to JeevRaksha AI right now. Please try again.",
                },
            ]);
        } finally {
            setLoading(false);
        }
    };

    /*
     * ---------------------------------------------------------
     * ENTER KEY
     * ---------------------------------------------------------
     */

    const handleKeyDown = (event) => {
        if (event.key === "Enter" && !event.shiftKey) {
            event.preventDefault();
            handleSend();
        }
    };

    /*
     * ---------------------------------------------------------
     * ALSO UPDATE THE REF WHEN THE USER TYPES MANUALLY
     * so a subsequent mic press appends instead of overwriting.
     * ---------------------------------------------------------
     */

    const handleQuestionChange = (event) => {
        setQuestion(event.target.value);

        if (!listening) {
            finalTranscriptRef.current = event.target.value;
        }
    };

    /*
     * ---------------------------------------------------------
     * CLOSE CHAT
     * ---------------------------------------------------------
     */

    const closeChat = () => {
        stopListening();
        stopSpeaking();
        setOpen(false);
    };

    /*
     * ---------------------------------------------------------
     * CLEANUP
     * ---------------------------------------------------------
     */

    useEffect(() => {
        return () => {
            stopListening();
            stopSpeaking();
        };
    }, []);

    /*
     * ---------------------------------------------------------
     * UI
     * ---------------------------------------------------------
     */

    return (
        <>
            {open && (
                <div className="fixed bottom-24 right-6 z-[9999] flex w-[370px] flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-2xl">

                    <div className="flex items-center justify-between bg-emerald-600 px-5 py-4 text-white">
                        <div className="flex items-center gap-2">
                            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-white/15">
                                <Sparkles size={18} />
                            </div>
                            <div>
                                <h3 className="font-semibold leading-tight">
                                    JeevRaksha AI
                                </h3>
                                <p className="text-xs text-emerald-100">
                                    Livestock Health Assistant
                                </p>
                            </div>
                        </div>

                        <button
                            onClick={closeChat}
                            className="rounded-lg p-1 transition hover:bg-white/10"
                            title="Close"
                        >
                            <X size={20} />
                        </button>
                    </div>

                    <div className="h-[380px] space-y-3 overflow-y-auto bg-gray-50 p-4">
                        {messages.map((message, index) => (
                            <div
                                key={index}
                                className={`flex gap-2 ${message.type === "user"
                                    ? "justify-end"
                                    : "justify-start"
                                    }`}
                            >
                                {message.type === "bot" && (
                                    <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-emerald-100">
                                        <Bot size={16} className="text-emerald-600" />
                                    </div>
                                )}

                                <div
                                    className={`max-w-[80%] rounded-xl px-3.5 py-2.5 text-sm shadow-sm ${message.type === "user"
                                        ? "bg-emerald-600 text-white"
                                        : "border border-gray-100 bg-white text-gray-800"
                                        }`}
                                >
                                    {message.type === "bot" ? (
                                        <div className="prose prose-sm max-w-none">
                                            <ReactMarkdown>{message.text}</ReactMarkdown>
                                        </div>
                                    ) : (
                                        message.text
                                    )}
                                </div>

                                {message.type === "bot" && (
                                    <button
                                        onClick={() => speakAnswer(message.text, index)}
                                        className="mt-1 shrink-0 text-gray-400 transition hover:text-emerald-600"
                                        title={
                                            speaking && speakingMessage === index
                                                ? "Stop speaking"
                                                : "Listen"
                                        }
                                    >
                                        {speaking && speakingMessage === index ? (
                                            <VolumeX size={16} className="text-red-500" />
                                        ) : (
                                            <Volume2 size={16} />
                                        )}
                                    </button>
                                )}

                                {message.type === "user" && (
                                    <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-gray-300">
                                        <User size={16} className="text-gray-700" />
                                    </div>
                                )}
                            </div>
                        ))}

                        {loading && (
                            <div className="flex justify-start gap-2">
                                <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-emerald-100">
                                    <Bot size={16} className="text-emerald-600" />
                                </div>
                                <div className="flex items-center gap-2 rounded-xl border border-gray-100 bg-white px-4 py-3 shadow-sm">
                                    <Loader2 size={16} className="animate-spin text-emerald-600" />
                                    <span className="text-xs text-gray-500">
                                        JeevRaksha AI is thinking...
                                    </span>
                                </div>
                            </div>
                        )}
                    </div>

                    {listening && (
                        <div className="border-t bg-emerald-50 px-4 py-2">
                            <div className="flex items-center gap-2 text-xs font-medium text-emerald-700">
                                <span className="h-2 w-2 animate-pulse rounded-full bg-red-500" />
                                Listening... Speak now
                            </div>
                        </div>
                    )}

                    <div className="border-t bg-white p-3">
                        <div className="flex gap-2">
                            <button
                                onClick={toggleListening}
                                disabled={loading}
                                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition ${listening
                                    ? "animate-pulse bg-red-500 text-white"
                                    : "bg-emerald-100 text-emerald-700 hover:bg-emerald-200"
                                    }`}
                                title={listening ? "Stop listening" : "Speak"}
                            >
                                <Mic size={18} />
                            </button>

                            <input
                                value={question}
                                onChange={handleQuestionChange}
                                onKeyDown={handleKeyDown}
                                disabled={loading}
                                placeholder={
                                    listening
                                        ? "Listening... speak now"
                                        : loading
                                            ? "JeevRaksha AI is thinking..."
                                            : "Type or speak your question..."
                                }
                                className="min-w-0 flex-1 rounded-xl border border-gray-200 px-3 py-2 text-sm outline-none transition focus:border-emerald-500 disabled:bg-gray-50"
                            />

                            <button
                                onClick={() => handleSend()}
                                disabled={loading || !question.trim()}
                                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-40"
                                title="Send"
                            >
                                {loading ? (
                                    <Loader2 size={17} className="animate-spin" />
                                ) : (
                                    <Send size={17} />
                                )}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            <button
                onClick={() => {
                    if (open) {
                        closeChat();
                    } else {
                        setOpen(true);
                    }
                }}
                className="fixed bottom-6 right-6 z-[9999] flex h-14 w-14 items-center justify-center rounded-full bg-emerald-600 text-white shadow-xl transition-all hover:scale-105 hover:bg-emerald-700 active:scale-95"
                title="JeevRaksha AI"
            >
                {open ? <X size={24} /> : <BotMessageSquare size={24} />}
            </button>
        </>
    );
}