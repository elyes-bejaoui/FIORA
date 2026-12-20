// Point d'entrée Vercel : toutes les routes /api/* et les liens partagés passent ici.
import { createApp } from '../server/src/app.js';

const { app } = createApp();

export default app;
