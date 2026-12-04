import sharp from 'sharp';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../public/brand/',import.meta.url));
await sharp(root+'icon.svg').png().toFile(root+'apple-touch-icon.png');
await sharp(root+'share.svg').png().toFile(root+'share.png');
console.log('Brand icons and social preview generated.');
const {readFile,mkdir}=await import('node:fs/promises');
const selection=JSON.parse(await readFile(new URL('../../shared/game-selection.json',import.meta.url),'utf8'));
const base=await readFile(root+'share.svg','utf8');await mkdir(root+'challenges',{recursive:true});
for(const id of ['decoupe','chroma','onemore','trace']){
 const game=selection.find(game=>game.id===id);
 for(const language of ['fr','en']){
  const label=game?.[language==='fr'?'labelFr':'labelEn']||'TRACE';
  const subtitle=language==='fr'?'Un ami te défie. À toi de battre son score.':'A friend challenges you. Beat their score.';
  const card=base.replace('Tu peux faire mieux ?',label).replace('Joue. Défie un ami. Prends ta revanche.',subtitle).replace('À toi de jouer.',language==='fr'?'À toi de jouer.':'Your move.');
  await sharp(Buffer.from(card)).png().toFile(root+`challenges/${id}${language==='fr'?'':'-en'}.png`);
 }
}
