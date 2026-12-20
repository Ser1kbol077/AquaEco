const fs = require('node:fs');
const path = require('node:path');
const source = path.resolve(__dirname, '..');
const read = name => fs.readFileSync(path.join(source,name),'utf8').replace(/\r\n/g, '\n');
function embed(name,mime){
  return 'data:'+mime+';base64,'+fs.readFileSync(path.join(source,name)).toString('base64');
}
const css = ['style','insights','awards','reminder','game','aqua'].map(v=>read(v+'.css')).join('\n').replace(/url\("(fonts\/[a-z-]+\.woff2)"\)/g,(_,font)=>'url("'+embed(font,'font/woff2')+'")');
const js = ['i18n','model','insights','awards','reminder','game','rewards','app'].map(v=>read(v+'.js')).join('\n');
const html = read('index.html')
  .replaceAll('"mark.svg"', '"'+embed('mark.svg','image/svg+xml')+'"')
  .replace(/"(day|dusk|night|sakura|lagoon)\.webp"/g, (_,slug)=>'"'+embed(slug+'.webp','image/webp')+'"')
  .replace(/  <link rel="stylesheet"[^\n]+>\n/g,'')
  .replace('</head>',()=>'<style>\n'+css+'\n</style>\n</head>')
  .replace(/  <script defer src="[^"]+"><\/script>\n/g,'')
  .replace('</body>',()=>'<script>\n'+js+'\n</script>\n<!--\n'+read('fonts/OFL.txt')+'\n-->\n</body>');
if (/\s(?:href|src)="(?!#|data:)/.test(html)) throw new Error('Unexpected reference');
new (require('node:vm').Script)(js);
const destination = path.join(__dirname,'..','outputs','AquaEco.html');
fs.mkdirSync(path.dirname(destination), {recursive: true});
fs.writeFileSync(destination, html);
console.log('Local page:',fs.statSync(destination).size,'bytes');
