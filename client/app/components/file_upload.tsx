'use client';
import * as React from 'react';

interface UploadedFile {
    name: string;
    fullName: string;
}

const FileUploadComponent: React.FC = () => {
    const [isDragging, setIsDragging] = React.useState(false);
    const [uploading, setUploading] = React.useState(false);
    const [uploadedFiles, setUploadedFiles] = React.useState<UploadedFile[]>([]);
    const [error, setError] = React.useState('');
    const [confirmDeleteFile, setConfirmDeleteFile] = React.useState<string | null>(null);

    // ✅ Fetch actual files from server on load
    const fetchFiles = async () => {
        try {
            const res = await fetch('http://localhost:8000/files');
            const data = await res.json();
            setUploadedFiles(data.files);
        } catch {
            setError('Could not load files.');
        }
    };

    React.useEffect(() => {
        fetchFiles();
    }, []);

    const uploadFile = async (file: File) => {
        if (!file) return;
        setUploading(true);
        setError('');
        try {
            const formData = new FormData();
            formData.append('pdf', file);
            await fetch('http://localhost:8000/upload/pdf', {
                method: 'POST',
                body: formData,
            });
            await fetchFiles(); // ✅ refresh from server after upload
        } catch {
            setError('Upload failed. Check if server is running.');
        } finally {
            setUploading(false);
        }
    };

   const deleteFile = async (fullName: string) => {
    setConfirmDeleteFile(fullName); // ✅ show confirm instead of direct delete
    };

    const confirmDeleteFileAction = async () => {
        if (!confirmDeleteFile) return;
        try {
            await fetch(`http://localhost:8000/files/${encodeURIComponent(confirmDeleteFile)}`, {
                method: 'DELETE',
            });
            await fetchFiles();
        } catch {
            setError('Could not delete file.');
        } finally {
            setConfirmDeleteFile(null);
        }
    };

    const handleClick = () => {
        const el = document.createElement('input');
        el.setAttribute('type', 'file');
        el.setAttribute('accept', '.pdf,.doc,.docx,.txt,.xlsx,.csv');
        el.addEventListener('change', async (ev) => {
            const target = ev.target as HTMLInputElement;
            if (target.files && target.files.length > 0) {
                await uploadFile(target.files[0]);
            }
        });
        el.click();
    };

    const handleDrop = async (e: React.DragEvent) => {
        e.preventDefault();
        setIsDragging(false);
        const file = e.dataTransfer.files[0];
        const allowed = ['application/pdf', 'application/msword',
            'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
            'text/plain', 'text/csv'];
        if (file && allowed.includes(file.type)) {
            await uploadFile(file);
        } else {
            setError('Unsupported file type.');
        }
    };

    const handleDragOver = (e: React.DragEvent) => {
        e.preventDefault();
        setIsDragging(true);
    };

    const handleDragLeave = () => setIsDragging(false);

    return (
        <div className="flex flex-col gap-4 w-full px-4">

            <div className="text-center mb-2">
                <h2 className="text-white font-semibold text-lg">CA Assistant</h2>
                <p className="text-white/40 text-xs">Upload documents to get started</p>
            </div>

            {/* Drop Zone */}
            <div
                onClick={handleClick}
                onDrop={handleDrop}
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                className={`border-2 border-dashed rounded-xl p-8 flex flex-col items-center gap-3
                    cursor-pointer transition-all duration-200
                    ${isDragging
                        ? 'border-teal-400 bg-teal-500/10'
                        : 'border-white/10 hover:border-teal-500/50 hover:bg-white/5'
                    }`}
            >
                {uploading ? (
                    <>
                        <div className="w-10 h-10 border-2 border-teal-400 border-t-transparent rounded-full animate-spin" />
                        <p className="text-white/60 text-sm">Uploading...</p>
                    </>
                ) : (
                    <>
                        <div className={`w-12 h-12 rounded-full flex items-center justify-center transition-colors
                            ${isDragging ? 'bg-teal-500/20' : 'bg-white/5'}`}>
                            <svg width="24" height="24" viewBox="0 0 24 24" fill="none"
                                stroke={isDragging ? '#2dd4bf' : '#ffffff60'}
                                strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                                <polyline points="17 8 12 3 7 8" />
                                <line x1="12" y1="3" x2="12" y2="15" />
                            </svg>
                        </div>
                        <div className="text-center">
                            <p className="text-white/80 text-sm font-medium">
                                {isDragging ? 'Drop your file here' : 'Drag & drop file here'}
                            </p>
                            <p className="text-white/30 text-xs mt-1">or click to browse</p>
                        </div>
                        <span className="text-xs text-white/20 bg-white/5 px-3 py-1 rounded-full">
                            PDF, Word, Excel, CSV, TXT
                        </span>
                    </>
                )}
            </div>

            {error && <p className="text-red-400 text-xs text-center">{error}</p>}

            {/* ✅ Real files from server */}
            {uploadedFiles.length > 0 && (
                <div className="flex flex-col gap-2">
                    <p className="text-white/40 text-xs uppercase tracking-wider">Uploaded</p>
                    {uploadedFiles.map((file, i) => (
                        <div key={i} className="flex items-center gap-3 bg-white/5 rounded-lg px-3 py-2">
                            <div className="w-7 h-7 bg-teal-500/20 rounded flex items-center justify-center shrink-0">
                                <svg width="14" height="14" viewBox="0 0 24 24" fill="none"
                                    stroke="#2dd4bf" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                                    <polyline points="14 2 14 8 20 8" />
                                </svg>
                            </div>
                            <p className="text-white/70 text-xs truncate flex-1">{file.name}</p>
                            {/* ✅ Delete button */}
                            <button
                                onClick={() => deleteFile(file.fullName)}
                                className="text-white/20 hover:text-red-400 transition-colors text-xs"
                            >
                                ✕
                            </button>
                        </div>
                    ))}
                </div>
            )}

            <p className="text-white/20 text-xs text-center leading-relaxed">
                Supports ITR, GST returns, balance sheets, audit reports & more
            </p>
            {/* Confirm Delete File Modal */}
            {confirmDeleteFile && (
                <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50">
                    <div className="bg-gray-900 border border-white/10 rounded-xl p-6 w-72 flex flex-col gap-4">
                        <p className="text-white text-sm font-medium">Delete this file?</p>
                        <p className="text-white/40 text-xs truncate">{confirmDeleteFile.split('-').slice(2).join('-')}</p>
                        <p className="text-yellow-400/70 text-xs">The document will also be removed from the AI knowledge base.</p>
                        <div className="flex gap-3">
                            <button
                                onClick={() => setConfirmDeleteFile(null)}
                                className="flex-1 py-2 rounded-lg border border-white/10 text-white/50 text-sm hover:bg-white/5 transition-colors"
                            >
                                Cancel
                            </button>
                            <button
                                onClick={confirmDeleteFileAction}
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

export default FileUploadComponent;