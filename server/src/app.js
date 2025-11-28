import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import compression from 'compression';
import cookieParser from 'cookie-parser';
import rateLimit from 'express-rate-limit';
import { errorHandler, notFound } from './middlewares/error.js';
import env from './config/env.js';
import logger  from './config/logger.js';

//route imports
import routes from './routes/index.js';




const app = express();

app.use((req,res,next) =>{
    logger.debug({method:req.method,url:req.url},'Incoming request');
    next();
})

app.use(helmet());
app.use(cors({
    origin:true,
    credentials:true
}));
app.use(compression())

app.use(express.json({limit:'10mb'}));
app.use(express.urlencoded({limit:'10mb',extended:true}));
app.use(cookieParser());

app.use(rateLimit({
    windowMs:60*1000,
    max:120,
    standardHeaders:true,
    legacyHeaders:false,

}))

app.use('/api',routes)
app.use(notFound);
app.use(errorHandler);

export default app;