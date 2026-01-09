const http              = require('http');
const express           = require('express');
const cors              = require('cors');
const helmet            = require('helmet');
const rateLimit         = require('express-rate-limit');
const app               = express();

module.exports = class UserServer {
    constructor({config, managers}){
        this.config        = config;
        this.userApi       = managers.userApi;
    }

    /** for injecting middlewares */
    use(args){
        app.use(args);
    }

    /** server configs */
    run(){
        // Security headers
        app.use(helmet());

        // CORS configuration
        app.use(cors({
            origin: '*',
            methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
            allowedHeaders: ['Content-Type', 'Authorization', 'token']
        }));

        // Rate limiting - 100 requests per 15 minutes per IP
        const limiter = rateLimit({
            windowMs: 15 * 60 * 1000, // 15 minutes
            max: 100, // Limit each IP to 100 requests per windowMs
            message: {
                ok: false,
                error: 'Too many requests, please try again later.'
            },
            standardHeaders: true,
            legacyHeaders: false,
        });
        app.use(limiter);

        // Stricter rate limiting for auth endpoints
        const authLimiter = rateLimit({
            windowMs: 15 * 60 * 1000, // 15 minutes
            max: 10, // Limit each IP to 10 login/register attempts per windowMs
            message: {
                ok: false,
                error: 'Too many authentication attempts, please try again later.'
            },
            standardHeaders: true,
            legacyHeaders: false,
        });
        app.use('/api/user/login', authLimiter);
        app.use('/api/user/register', authLimiter);

        app.use(express.json({ limit: '10kb' })); // Limit body size
        app.use(express.urlencoded({ extended: true, limit: '10kb' }));
        app.use('/static', express.static('public'));

        // Health check endpoint
        app.get('/health', (req, res) => {
            res.status(200).json({ status: 'ok', timestamp: new Date().toISOString() });
        });

        /** an error handler */
        app.use((err, req, res, next) => {
            console.error(err.stack)
            res.status(500).json({
                ok: false,
                error: 'Internal server error'
            });
        });

        /** a single middleware to handle all */
        app.all('/api/:moduleName/:fnName', this.userApi.mw);

        // 404 handler
        app.use((req, res) => {
            res.status(404).json({
                ok: false,
                error: 'Endpoint not found'
            });
        });

        let server = http.createServer(app);
        server.listen(this.config.dotEnv.USER_PORT, () => {
            console.log(`${(this.config.dotEnv.SERVICE_NAME).toUpperCase()} is running on port: ${this.config.dotEnv.USER_PORT}`);
        });
    }
}
