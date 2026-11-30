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

test('update feed is signed with the key trusted by existing installations',async()=>{
 const {createPublicKey,verify}=await import('node:crypto');
 const feed=await readFile(new URL('appcast.xml',root));
 const text=feed.toString('utf8');
 const signature=text.match(/edSignature: ([A-Za-z0-9+/=]+)\s+length: (\d+)/);
 assert.ok(signature,'signed feed trailer');
 const publicKey=createPublicKey({key:Buffer.concat([
   Buffer.from('302a300506032b6570032100','hex'),
   Buffer.from('9VhIFd6BWQPe9wPQrC5889nFCv0iogvILnbBGv1Cb5A=','base64')
 ]),format:'der',type:'spki'});
 const message=feed.subarray(0,Number(signature[2]));
 const sig=Buffer.from(signature[1],'base64');
 assert.ok(verify(null,message,publicKey,sig));
 const tampered=Buffer.from(message);tampered[10]^=1;
 assert.equal(verify(null,tampered,publicKey,sig),false);
 assert.match(text,/<sparkle:bundleIdentifier>com\.traviesolegal\.app<\/sparkle:bundleIdentifier>/);
 assert.ok(text.includes(`<sparkle:shortVersionString>${release.version}</sparkle:shortVersionString>`));
 assert.ok(text.includes(`https://github.com/omkhairate/traviesolegal-downloads/releases/download/v${release.version}/TraviesoLegal-${release.version}.zip`));
});
