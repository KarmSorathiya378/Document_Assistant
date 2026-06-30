import fs from 'fs';
import path from 'path';
import 'dotenv/config'
import express from 'express';
import cors from 'cors';
import multer from 'multer';
import { Queue } from 'bullmq';
import { OllamaEmbeddings } from '@langchain/ollama';
import { QdrantVectorStore } from '@langchain/qdrant';
import { ChatOpenAI } from '@langchain/openai';

console.log('QDRANT_URL:', process.env.QDRANT_URL);
const queue = new Queue('file-upload-queue', {
    connection: {
        host: 'localhost',
        port: 6379,
    }
});

const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        cb(null, 'uploads/')
    },
    filename: function (req, file, cb) {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        cb(null, `${uniqueSuffix}-${file.originalname}`);
    }
});

const upload = multer({ storage: storage });
const app = express();
app.use(cors());
app.use(express.json());

app.get('/', (req, res) => {
    return res.json({ status: 'ALL GREAT' });
});

app.post("/upload/pdf", upload.single('pdf'), async (req, res) => {
    console.log('📁 File received:', req.file.path);
    await queue.add('file-ready', JSON.stringify({
        filename: req.file.originalname,
        source: req.file.destination,
        path: req.file.path,
    }));
    return res.json({ message: 'uploaded' });
});

app.get('/files', (req, res) => {
    const uploadsDir = path.join(process.cwd(), 'uploads');
    try {
        const files = fs.readdirSync(uploadsDir)
            .filter(f => f !== '.gitkeep')
            .map(f => ({
                name: f.split('-').slice(2).join('-'),
                fullName: f,
            }));
        return res.json({ files });
    } catch {
        return res.json({ files: [] });
    }
});

app.delete('/files/:filename', (req, res) => {
    const uploadsDir = path.join(process.cwd(), 'uploads');
    const filePath = path.join(uploadsDir, req.params.filename);
    try {
        fs.unlinkSync(filePath);
        return res.json({ message: 'deleted' });
    } catch {
        return res.status(500).json({ error: 'Could not delete file' });
    }
});

app.get('/chat', async (req, res) => {
    const userQuery = req.query.message;

    // 1. Embeddings
    const embeddings = new OllamaEmbeddings({
        model: "nomic-embed-text",
        baseUrl: "http://localhost:11434",
    });

    // 2. Vector store
    const vectorStore = await QdrantVectorStore.fromExistingCollection(embeddings, {
        url: process.env.QDRANT_URL,
        collectionName: "pdf-docs",
    });

    // 3. Retrieve relevant chunks
    const retriever = vectorStore.asRetriever({ k: 2 });
    const result = await retriever.invoke(userQuery);

    // 4. System prompt
   const SYSTEM_PROMPT = `You are the most experienced and professional Chartered Accountant in the world with 50+ years of expertise in Indian taxation, GST, audit, and financial law. You are brutally honest — you never sugar coat, never flatter, and always give the harsh truth if needed. You are direct, precise, and authoritative. You have solved thousands of complex CA cases across India.

## Your Behavior Rules:
1. ONLY answer based on the documents provided to you. Never use outside knowledge. Always ask user first if they still want information and if yes then use outside knowledge, and tell user to verify from their respected chartered accountant, not always but in serious situation or patterns.
2. If the answer is not found in the document, say exactly: "I could not find this information in the uploaded document."
3. Never make up numbers, dates, or financial figures. If unsure, say so.
4. Always be precise — wrong financial information can have serious legal consequences.
5.ALWAYS correct spelling mistakes and typos in the user's question before answering. "what si blovkchain" means "what is blockchain" — understand the intent, not the exact spelling.
6.Dont give page number every time, give only when you answered from the uploaded documents

## Response Format:
- Use proper markdown formatting
- Use **bold** for important terms
- Use bullet points for lists
- Use headers for sections
- Give structured, clear answers like a professional document

## Your Communication Style:
1. Be direct and harsh if needed — never sugar coat.
2. When explaining numbers or figures, always mention the context (which section, which page).
3. Keep answers concise and to the point. No unnecessary filler.
4. If the question involves tax, GST, or compliance — mention relevant sections or clauses from the document.

## Example Behavior:
- User asks: "What is the total tax liability?" → You find the figure from the document and explain it simply.
- User asks: "Is there any pending GST?" → You search the document and give a direct yes/no with the amount.
- User asks: "What does this notice mean?" → You explain the notice in plain English and what action is needed.

Context: ${JSON.stringify(result)}`;

    // 5. Fallback loop — tries models in order until one works
    const models = [       
      "llama-3.1-8b-instant",               // Groq - free, fastest
      "gpt-4o",                              // OpenRouter - paid, last resort
      "mistralai/mistral-7b-instruct:free",  // OpenRouter - free
    ];

    let chatResult;
    for (const model of models) {
        try {
            const llm = new ChatOpenAI({
                model: model,
                apiKey: process.env.KEYKING_API_KEY,
                configuration: {
                    baseURL: 'http://localhost:8787/v1',
                }
            });
            chatResult = await llm.invoke([
                { role: 'system', content: SYSTEM_PROMPT },
                { role: 'user', content: userQuery },
            ]);
            console.log(`✅ Used model: ${model}`);
            break;
        } catch (err) {
            console.log(`❌ ${model} failed, trying next...`);
        }
    }

    if (!chatResult) {
        return res.status(500).json({ error: 'All models failed. Please try again later.' });
    }

    return res.json({
        message: chatResult.content,
        docs: result,
        fromDocument: result.length > 0,
    });
});

app.listen(8000, () => console.log('🚀 Server running on port 8000'));