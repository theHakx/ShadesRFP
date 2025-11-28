import http from 'http';
import app from './app.js'
import env from './config/env.js';
import {connectDB} from './config/db.js';
import logger from './config/logger.js';

const server = http.createServer(app);

async function start() {
    try {
        await connectDB();
        server.listen(env.PORT,()=>{
            logger.info(`API listening on http://localhost:${env.PORT}`)
        })
    } catch (error) {
        logger.error({error}, 'Server startup error');
        process.exit(1);
    }
}

start();

function shutdown(signal){
    logger.info(`Shutting down server with signal ${signal}`);
    server.close(() => {
        logger.info('HTTP shut down');
        process.exit(0);
    });
}

process.on('SIGINT',()=>shutdown('SIGINT'));
process.on('SIGTERM',()=>shutdown('SIGTERM'));