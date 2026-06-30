import { Worker } from 'bullmq';
import { OllamaEmbeddings } from '@langchain/ollama';
// import { KeyKing } from 'keyking-sdk'
import { QdrantVectorStore } from '@langchain/qdrant';
// import {OpenAIEmbeddings} from '@langchain/openai';
import { PDFLoader } from '@langchain/community/document_loaders/fs/pdf';
import { DocxLoader } from '@langchain/community/document_loaders/fs/docx';
import { CSVLoader } from '@langchain/community/document_loaders/fs/csv';
import { CharacterTextSplitter } from '@langchain/textsplitters';
import { log } from 'console';

const getLoader = (filePath) => {
    const ext = filePath.split('.').pop().toLowerCase();
    switch(ext) {
        case 'pdf':  return new PDFLoader(filePath);
        case 'docx': return new DocxLoader(filePath);
        case 'txt':  return new TextLoader(filePath);
        case 'csv':  return new CSVLoader(filePath);
        default:     return new PDFLoader(filePath);
    }
};

const worker = new Worker('file-upload-queue', async job => {
    // console.log('Job :', job.data);
   try{ console.log('Job added to queue:', job.id);
    const data = JSON.parse(job.data);
    /*
       path: data.path,
       read the pdf through path,
       chunk the pdf,
       call the openai embedding model foe every chunk,
       store chunks into qdrant db.
    */
    
    // Load the PDF document
    const loader = getLoader(data.path);
    const docs = await loader.load();

    // const textSplitter = new CharacterTextSplitter({
    //     chunkSize: 1000,
    //     chunkOverlap: 200,
    // });
    
   const embeddings = new OllamaEmbeddings({
    model: "nomic-embed-text",
    baseUrl: "http://localhost:11434",      
    });
    const vectorStore = new QdrantVectorStore( embeddings, {
         url: 'http://localhost:6333',      
         collectionName: "pdf-docs",
        }
    );
    await vectorStore.addDocuments(docs);
    console.log('✅ All docs added to Qdrant.');
}catch(err){
     console.error('❌ Error:', err.message);
        console.error(err);
}  
  },
    {concurrency: 100, connection: {
        host: 'localhost',
        port: 6379,
    }
  }
 );





