import sharp from 'sharp';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../public/brand/',import.meta.url));
await sharp(root+'icon.svg').png().toFile(root+'apple-touch-icon.png');
await sharp(root+'share.svg').png().toFile(root+'share.png');
console.log('Brand icons and social preview generated.');
