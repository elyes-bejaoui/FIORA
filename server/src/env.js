// Lit server/.env. En ligne, le fichier n'existe pas : Vercel fournit les variables.
import fs from 'node:fs';

const file = process.env.DOTENV_CONFIG_PATH || 'server/.env';
if (fs.existsSync(/* turbopackIgnore: true */ file)) process.loadEnvFile(/* turbopackIgnore: true */ file);
