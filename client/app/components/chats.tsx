'use client';
import * as React from 'react';
import ReactMarkdown from 'react-markdown';

interface Doc {
    pageContent?: string;
    metadata?: {
        loc?: { pageNumber?: number };
        source?: string;
    };
}

interface IMessage {
    role: 'assistant' | 'user';
    content?: string;
    documents?: Doc[];
    fromDocument?: boolean;
}

interface ChatProps {
    chatId: string;
}

const WELCOME_MSG: IMessage = {
    role: 'assistant',
    content: 'Upload a PDF and ask me anything — tax liabilities, GST details, audit observations, or anything else in your documents.',
};

const ChatComponent: React.FC<ChatProps> = ({ chatId }) => {
    const [message, setMessage] = React.useState('');
    const [mounted, setMounted] = React.useState(false);
    const [mesHistory, setMesHistory] = React.useState<IMessage[]>([WELCOME_MSG]);
    const [loading, setLoading] = React.useState(false);
    const bottomRef = React.useRef<HTMLDivElement>(null);
    const inputRef = React.useRef<HTMLTextAreaElement>(null);

    // Load chat history for this specific chatId
    React.useEffect(() => {
        setMounted(true);
        if (!chatId) return;
        const saved = localStorage.getItem(`chat_${chatId}`);
        if (saved) {
            setMesHistory(JSON.parse(saved));
        } else {
            setMesHistory([WELCOME_MSG]);
        }
    }, [chatId]);

    // Save chat history for this specific chatId
    React.useEffect(() => {
        if (!mounted || !chatId) return;
        localStorage.setItem(`chat_${chatId}`, JSON.stringify(mesHistory));
    }, [mesHistory, mounted, chatId]);

    // Auto scroll
    React.useEffect(() => {
        bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [mesHistory, loading]);

    // Auto-generate chat name after first user message
    const generateChatTitle = async (firstMessage: string) => {
        try {
            const res = await fetch(`http://localhost:8000/chat?message=${encodeURIComponent(`Generate a short 4-5 word title for a chat that starts with this message: "${firstMessage}". Reply with ONLY the title, nothing else.`)}`);
            const data = await res.json();
            const title = data?.message?.trim().slice(0, 40) || firstMessage.slice(0, 30);

            const sessions = JSON.parse(localStorage.getItem('chatSessions') || '[]');
            const updated = sessions.map((s: {id: string, title: string}) =>
                s.id === chatId ? { ...s, title } : s
            );
            localStorage.setItem('chatSessions', JSON.stringify(updated));
            window.dispatchEvent(new Event('chatSessionUpdated'));
        } catch {
            // fallback to first message as title
            const sessions = JSON.parse(localStorage.getItem('chatSessions') || '[]');
            const updated = sessions.map((s: {id: string, title: string}) =>
                s.id === chatId ? { ...s, title: firstMessage.slice(0, 30) } : s
            );
            localStorage.setItem('chatSessions', JSON.stringify(updated));
            window.dispatchEvent(new Event('chatSessionUpdated'));
        }
    };

    const handleSendChatMessage = async () => {
        const query = message.trim();
        if (!query || loading) return;

        const isFirstMessage = mesHistory.filter(m => m.role === 'user').length === 0;

        setMesHistory(prev => [...prev, { role: 'user', content: query }]);
        setMessage('');
        setLoading(true);

        // Auto-generate title on first message
        if (isFirstMessage) {
            generateChatTitle(query);
        }

        try {
            const res = await fetch(`http://localhost:8000/chat?message=${encodeURIComponent(query)}`);
            const data = await res.json();
            setMesHistory(prev => [...prev, {
                role: 'assistant',
                content: data?.message,
                documents: data?.docs,
                fromDocument: data?.fromDocument,
            }]);
        } catch {
            setMesHistory(prev => [...prev, {
                role: 'assistant',
                content: 'Something went wrong. Please check if the server is running.',
            }]);
        } finally {
            setLoading(false);
            inputRef.current?.focus();
        }
    };

    const handleKey = (e: React.KeyboardEvent) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            handleSendChatMessage();
        }
    };

    const suggestions = [
        'What is the total tax liability?',
        'Is there any pending GST?',
        'Summarise this document',
        'What does this notice mean?',
    ];

    return (
        <div className="flex flex-col h-screen text-white">
            <div className="flex-1 overflow-y-auto px-6 py-6 flex flex-col gap-4">
                {mounted && mesHistory.map((msg, index) => (
                    <div key={index} className={`flex flex-col gap-1 ${msg.role === 'user' ? 'items-end' : 'items-start'}`}>
                        <div className={`max-w-[75%] px-4 py-2.5 rounded-2xl text-sm leading-relaxed...`}>
                            <ReactMarkdown
                                components={{
                                    p: ({children}) => <p className="mb-2 last:mb-0">{children}</p>,
                                    strong: ({children}) => <strong className="font-semibold text-white">{children}</strong>,
                                    ul: ({children}) => <ul className="list-disc pl-4 mb-2 space-y-1">{children}</ul>,
                                    ol: ({children}) => <ol className="list-decimal pl-4 mb-2 space-y-1">{children}</ol>,
                                    li: ({children}) => <li className="text-sm">{children}</li>,
                                    h1: ({children}) => <h1 className="text-base font-bold mb-2">{children}</h1>,
                                    h2: ({children}) => <h2 className="text-sm font-bold mb-1">{children}</h2>,
                                    h3: ({children}) => <h3 className="text-sm font-semibold mb-1">{children}</h3>,
                                    code: ({children}) => <code className="bg-black/20 px-1 rounded text-xs">{children}</code>,
                                }}
                            >
                                {msg.content || ''}
                            </ReactMarkdown>
                        </div>
                        {msg.fromDocument && msg.documents && msg.documents.length > 0 && (
                            <div className="flex gap-2 flex-wrap mt-1">
                                {msg.documents.map((doc, i) => (
                                    doc.metadata?.loc?.pageNumber && (
                                        <span key={i} className="text-xs bg-white/5 text-white/40 px-2 py-0.5 rounded-full">
                                            Page {doc.metadata.loc.pageNumber}
                                        </span>
                                    )
                                ))}
                            </div>
                        )}
                    </div>
                ))}

                {loading && (
                    <div className="flex items-start">
                        <div className="bg-white/10 px-4 py-3 rounded-2xl rounded-bl-sm flex gap-1.5">
                            {[0, 1, 2].map(i => (
                                <span key={i} className="w-1.5 h-1.5 rounded-full bg-teal-400"
                                    style={{ animation: `bounce 1.2s ease-in-out ${i * 0.2}s infinite` }} />
                            ))}
                        </div>
                    </div>
                )}
                <div ref={bottomRef} />
            </div>

            {mounted && mesHistory.length === 1 && (
                <div className="px-6 pb-3 flex flex-wrap gap-2">
                    {suggestions.map((s) => (
                        <button
                            key={s}
                            onClick={() => setMessage(s)}
                            className="text-xs px-3 py-1.5 rounded-full border border-white/10 text-white/50 hover:text-white/80 hover:border-white/20 transition-colors"
                        >
                            {s}
                        </button>
                    ))}
                </div>
            )}

            <div className="px-6 pb-6 pt-2 border-t border-white/10">
                <div className="flex gap-3 items-end bg-white/5 border border-white/10 rounded-2xl px-4 py-2">
                    <textarea
                        ref={inputRef}
                        value={message}
                        onChange={(e) => setMessage(e.target.value)}
                        onKeyDown={handleKey}
                        placeholder="Ask anything from your document..."
                        rows={1}
                        className="flex-1 bg-transparent text-sm text-white placeholder-white/30 resize-none outline-none leading-relaxed"
                        style={{ maxHeight: 120 }}
                        onInput={(e) => {
                            const target = e.target as HTMLTextAreaElement;
                            target.style.height = 'auto';
                            target.style.height = Math.min(target.scrollHeight, 120) + 'px';
                        }}
                    />
                    <button
                        onClick={handleSendChatMessage}
                        disabled={!message.trim() || loading}
                        className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 transition-colors
                            ${message.trim() && !loading
                                ? 'bg-teal-500 text-white cursor-pointer'
                                : 'bg-white/10 text-white/30 cursor-not-allowed'
                            }`}
                    >
                        ↑
                    </button>
                </div>
                <p className="text-xs text-white/20 text-center mt-2">
                    Always consult your CA before acting on this information
                </p>
            </div>

            <style>{`
                @keyframes bounce {
                    0%, 80%, 100% { transform: translateY(0); opacity: 0.3; }
                    40% { transform: translateY(-5px); opacity: 1; }
                }
            `}</style>
        </div>
    );
};

export default ChatComponent;