import {readFile,stat} from 'node:fs/promises';
import assert from 'node:assert/strict';
import test from 'node:test';
const root=new URL('../',import.meta.url);
const html=await readFile(new URL('index.html',root),'utf8');
const release=JSON.parse(await readFile(new URL('release.json',root),'utf8'));
test('page works without scripts or login and links to the public release',()=>{
 assert.doesNotMatch(html,/<script|chatgpt\.site|signin-with-chatgpt|supabase|\/Users\//i);
 assert.match(html,/class="site opened"/);
 assert.equal(html.split(`href="${release.downloadURL}"`).length-1,2);
 assert.ok(html.includes(release.sha256));
 assert.match(html,/not been notarized by Apple/);
 assert.match(html,/Live tax submissions are not enabled/);
});
test('page assets and font URLs remain relative for GitHub project Pages',async()=>{
 for(const match of html.matchAll(/(?:href|src)="(\.\/[^"?#]+)"/g)) assert.ok((await stat(new URL(match[1],root))).isFile(),match[1]);
 const css=await readFile(new URL('assets/styles.css',root),'utf8');
 assert.doesNotMatch(css,/@import\s+["']tailwindcss/);
 for(const match of css.matchAll(/url\((\.\/fonts\/[^)]+)\)/g)) assert.ok((await stat(new URL(match[1],new URL('assets/',root)))).isFile(),match[1]);
 assert.ok((await stat(new URL('assets/fonts/OFL.txt',root))).size>0);
});
