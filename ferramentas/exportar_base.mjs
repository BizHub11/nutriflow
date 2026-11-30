// Exporta as receitas embutidas no app antigo (legado/app.js) para legado/receitas-base.json.
// Uso único, na migração: node ferramentas/exportar_base.mjs
import { readFileSync, writeFileSync } from 'node:fs';

const fonte = readFileSync(new URL('../legado/app.js', import.meta.url), 'utf8');
const inicio = fonte.indexOf('const recipes = [');
const fim = fonte.indexOf('\n];', inicio);
if (inicio < 0 || fim < 0) throw new Error('Lista de receitas não encontrada em legado/app.js');
const literal = fonte.slice(inicio + 'const recipes = '.length, fim + 2);
const receitas = new Function(`return ${literal}`)();
writeFileSync(new URL('../legado/receitas-base.json', import.meta.url), JSON.stringify(receitas, null, 2));
console.log(`${receitas.length} receitas exportadas`);
