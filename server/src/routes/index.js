import {Router} from 'express';
import authRoutes from './auth.routes.js';
import rfpRoutes from './rfp.routes.js'
import fileRoutes from './files.routes.js'
import aiRoutes from './ai.routes.js'
import usersRoutes from './users.routes.js'


const router = Router();

router.get('/healthz',(req,res)=>{
    res.json({ok:true, uptime: process.uptime()})
})

router.use('/auth',authRoutes)
router.use('/rfps',rfpRoutes)
router.use('/',fileRoutes)
router.use('/', aiRoutes)
router.use('/admin', usersRoutes)


export default router;