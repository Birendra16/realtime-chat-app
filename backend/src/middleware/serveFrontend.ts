import path from 'node:path';
import { Router, static as serveFiles } from 'express';

// Sends the built React app, so one server and one address run the whole project.
export function serveFrontend(folder: string): Router {
    const router = Router();

    // Vite puts a hash in these file names, so a changed file always has a new name.
    router.use('/assets', serveFiles(path.join(folder, 'assets'), { immutable: true, maxAge: '1y' }));
    router.use(serveFiles(folder));

    // React Router owns addresses like /login, so they all get the same page.
    router.get('/{*page}', (req, res, next) => {
        const isPage = !req.path.startsWith('/api/') && !path.extname(req.path);
        if (isPage) res.sendFile(path.join(folder, 'index.html'));
        else next();
    });

    return router;
}
