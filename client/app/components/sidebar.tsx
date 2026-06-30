'use client';
import * as React from 'react';

interface Chat {
    id: string;
    title: string;
    date: string;
    messages: object[];
}

interface SidebarProps {
    currentId: string;
    onSelect: (id: string) => void;
    onNew: () => void;
}

const Sidebar: React.FC<SidebarProps> = ({ currentId, onSelect, onNew }) => {
    const [chats, setChats] = React.useState<Chat[]>([]);
    const [mounted, setMounted] = React.useState(false);
    const [confirmDeleteId, setConfirmDeleteId] = React.useState<string | null>(null);

    React.useEffect(() => {
        setMounted(true);
        const saved = localStorage.getItem('chatSessions');
        if (saved) setChats(JSON.parse(saved));
    }, []);

    // Listen for updates from chat component
    React.useEffect(() => {
        const handleUpdate = () => {
            const saved = localStorage.getItem('chatSessions');
            if (saved) setChats(JSON.parse(saved));
        };
        window.addEventListener('chatSessionUpdated', handleUpdate);
        return () => window.removeEventListener('chatSessionUpdated', handleUpdate);
    }, []);

   const deleteChat = (e: React.MouseEvent, id: string) => {
        e.stopPropagation();
        setConfirmDeleteId(id); // ✅ show confirm instead of direct delete
    };
    const confirmDelete = () => {
        if (!confirmDeleteId) return;
        const updated = chats.filter(c => c.id !== confirmDeleteId);
        setChats(updated);
        localStorage.setItem('chatSessions', JSON.stringify(updated));
        if (confirmDeleteId === currentId) onNew();
        setConfirmDeleteId(null);
    };

    return (
        <div className="w-52 min-h-screen bg-gray-900 border-r border-white/10 flex flex-col shrink-0">
            {/* Header */}
            <div className="p-4 border-b border-white/10">
                <p className="text-white font-semibold text-sm">CA Assistant</p>
                <p className="text-white/30 text-xs mt-0.5">Document AI</p>
            </div>

            {/* New Chat */}
            <div className="p-3">
                <button
                    onClick={onNew}
                    className="w-full flex items-center gap-2 bg-teal-500/20 hover:bg-teal-500/30 text-teal-400 text-sm rounded-lg px-3 py-2 transition-colors"
                >
                    <span className="text-lg leading-none">+</span>
                    New Chat
                </button>
            </div>

            {/* History */}
            <div className="flex-1 overflow-y-auto px-2 flex flex-col gap-1">
                {!mounted ? null : chats.length === 0 ? (
                    <p className="text-white/20 text-xs text-center mt-8 px-4">
                        No chats yet.
                    </p>
                ) : (
                    chats.map((chat) => (
                        <div
                            key={chat.id}
                            onClick={() => onSelect(chat.id)}
                            className={`group flex items-center justify-between px-3 py-2 rounded-lg cursor-pointer transition-colors
                                ${currentId === chat.id ? 'bg-white/10' : 'hover:bg-white/5'}`}
                        >
                            <div className="flex-1 min-w-0">
                                <p className="text-white/80 text-xs truncate">{chat.title}</p>
                                <p className="text-white/30 text-xs">{chat.date}</p>
                            </div>
                            <button
                                onClick={(e) => deleteChat(e, chat.id)}
                                className="opacity-0 group-hover:opacity-100 text-white/30 hover:text-red-400 transition-all text-xs ml-2"
                            >
                                ✕
                            </button>
                        </div>
                    ))
                )}
            </div>

            {/* Footer */}
            <div className="p-4 border-t border-white/10">
                <p className="text-white/20 text-xs text-center">Powered by KeyKing</p>
            </div>
            {/* Confirm Delete Modal */}
            {confirmDeleteId && (
                <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50">
                    <div className="bg-gray-900 border border-white/10 rounded-xl p-6 w-72 flex flex-col gap-4">
                        <p className="text-white text-sm font-medium">Delete this chat?</p>
                        <p className="text-white/40 text-xs">This action cannot be undone.</p>
                        <div className="flex gap-3">
                            <button
                                onClick={() => setConfirmDeleteId(null)}
                                className="flex-1 py-2 rounded-lg border border-white/10 text-white/50 text-sm hover:bg-white/5 transition-colors"
                            >
                                Cancel
                            </button>
                            <button
                                onClick={confirmDelete}
                                className="flex-1 py-2 rounded-lg bg-red-500/20 text-red-400 text-sm hover:bg-red-500/30 transition-colors"
                            >
                                Delete
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Sidebar;