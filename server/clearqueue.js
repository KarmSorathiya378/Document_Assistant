// create a file called clearQueue.js
import { Queue } from 'bullmq';

const queue = new Queue('file-upload-queue', {
    connection: {
        host: 'localhost',
        port: 6379,
    }
});

await queue.obliterate({ force: true });
console.log('✅ Queue cleared');
process.exit(0);