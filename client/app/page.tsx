'use client';
import * as React from 'react';
import FileUploadComponent from "./components/file_upload";
import ChatComponent from "./components/chats";
import Sidebar from "./components/sidebar";

export default function Home() {
    const [currentChatId, setCurrentChatId] = React.useState<string>('');

    const createNewChat = () => {
        const id = Date.now().toString();
        const newSession = {
            id,
            title: 'New Chat',
            date: new Date().toLocaleDateString('en-IN'),
            messages: [],
        };
        const existing = JSON.parse(localStorage.getItem('chatSessions') || '[]');
        const updated = [newSession, ...existing];
        localStorage.setItem('chatSessions', JSON.stringify(updated));
        localStorage.removeItem(`chat_${currentChatId}`);
        setCurrentChatId(id);
        window.dispatchEvent(new Event('chatSessionUpdated'));
    };

    React.useEffect(() => {
        // Always start with a new chat on page load
        const id = Date.now().toString();
        const newSession = {
            id,
            title: 'New Chat',
            date: new Date().toLocaleDateString('en-IN'),
            messages: [],
        };
        const existing = JSON.parse(localStorage.getItem('chatSessions') || '[]');
        const updated = [newSession, ...existing];
        localStorage.setItem('chatSessions', JSON.stringify(updated));
        setCurrentChatId(id);
        window.dispatchEvent(new Event('chatSessionUpdated'));
    }, []);

    const handleSelectChat = (id: string) => {
        setCurrentChatId(id);
    };

    return (
        <div className="min-h-screen w-screen flex bg-gray-950">
            <Sidebar
                currentId={currentChatId}
                onSelect={handleSelectChat}
                onNew={createNewChat}
            />
            <div className="w-1/5 min-h-screen p-4 flex justify-center items-start pt-8 border-r border-white/10">
                <FileUploadComponent />
            </div>
            <div className="flex-1 min-h-screen">
                <ChatComponent chatId={currentChatId} />
            </div>
        </div>
    );
}