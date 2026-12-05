const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { DatabaseSync } = require('node:sqlite');

const root = __dirname;
const password = process.env.ADMIN_PASSWORD;
if (password && password.length < 12) { console.error('관리자 비밀번호는 12자 이상이어야 합니다.'); process.exit(1); }
if (!password && process.env.HOST && !['127.0.0.1','localhost','::1'].includes(process.env.HOST)) { console.error('공개 서버에는 ADMIN_PASSWORD 설정이 필요합니다.'); process.exit(1); }
const port = Number(process.env.PORT || 3000);
const db = new DatabaseSync(process.env.DATA_PATH || path.join(root, 'notices.sqlite'));
db.exec('CREATE TABLE IF NOT EXISTS notices (id INTEGER PRIMARY KEY, date TEXT NOT NULL, title TEXT NOT NULL, content TEXT NOT NULL, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP)');
const sessions = new Map();
const attempts = new Map();
db.exec('CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL)');
if (!db.prepare('PRAGMA table_info(notices)').all().some(column => column.name === 'thumbnail')) db.exec('ALTER TABLE notices ADD COLUMN thumbnail BLOB');
if (!db.prepare("SELECT value FROM settings WHERE key='example_notice_v1'").get()) {
  const example = `푸른 올리브 제3회 찬양기도회에 여러분을 초대합니다.\n\n일시: 2026년 11월 28일 토요일 (시간은 확인 후 안내)\n장소: 성 프란치스코 한인 천주교회\n135 W 31st St, New York, NY 10001\n\n주제: 청하여라, 주실 것이다\n말씀: 마태오 복음 7장 7–8절\n\n함께 부를 찬양: 주만 바라볼지라, 오 나의 자비로운 주여, 열어주소서, 소원, 주여 나를 받아주소서, 하나님의 열심, Lord I Need You, 야곱의 축복\n\n찬양과 말씀 안에서 함께 기도하는 시간에 여러분을 초대합니다.`;
  db.prepare('INSERT INTO notices(date,title,content,thumbnail) VALUES (?,?,?,?)').run('2026-11-28','제 3회 푸른 올리브 찬양 기도회 공지',example,fs.readFileSync(path.join(root,'poster.png')));
  db.prepare("INSERT INTO settings(key,value) VALUES ('example_notice_v1','1')").run();
}
const passwordSalt = crypto.randomBytes(32);
const expected = password ? crypto.scryptSync(password, passwordSalt, 32) : null;
function storedPassword() { return db.prepare("SELECT value FROM settings WHERE key='admin_password'").get()?.value; }
function passwordMatches(value) { if (expected) return crypto.timingSafeEqual(crypto.scryptSync(value,passwordSalt,32),expected); const saved=storedPassword(); if(!saved) return false; const [salt,hash]=saved.split(':'); return crypto.timingSafeEqual(crypto.scryptSync(value,Buffer.from(salt,'hex'),32),Buffer.from(hash,'hex')); }
const files = { '/': ['index.html','text/html; charset=utf-8'], '/index.html':['index.html','text/html; charset=utf-8'], '/style.css':['style.css','text/css; charset=utf-8'], '/script.js':['script.js','text/javascript; charset=utf-8'], '/config.js':['config.js','text/javascript; charset=utf-8'], '/olive-logo.svg':['olive-logo.svg','image/svg+xml'], '/poster.png':['poster.png','image/png'] };
function send(res, status, data) { res.writeHead(status, {'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}); res.end(JSON.stringify(data)); }
function session(req) { const match = (req.headers.cookie || '').match(/(?:^|;\s*)session=([a-f0-9]+)/); const value = match && sessions.get(match[1]); if (!value || value.expires < Date.now()) { if (match) sessions.delete(match[1]); return null; } return value; }
function validOrigin(req) { const origin = req.headers.origin; if (!origin) return false; try { return new URL(origin).host === req.headers.host; } catch { return false; } }
function readBody(req) { return new Promise((resolve, reject) => { let data=''; req.on('data', chunk => { data += chunk; if (data.length > 3000000) { reject(new Error('too large')); req.destroy(); } }); req.on('end', () => { try { resolve(JSON.parse(data)); } catch { reject(new Error('invalid')); } }); req.on('error', reject); }); }
const server = http.createServer(async (req,res) => {
  const url = new URL(req.url, 'http://localhost');
  try {
    if (url.pathname.startsWith('/api/')) {
      if (req.method === 'GET' && url.pathname === '/api/notices') return send(res,200,db.prepare('SELECT id,date,title,content, CASE WHEN thumbnail IS NOT NULL THEN 1 ELSE 0 END AS has_thumbnail FROM notices ORDER BY date DESC,id DESC').all());
      const imageMatch = url.pathname.match(/^\/api\/thumbnail\/(\d+)$/);
      if (req.method === 'GET' && imageMatch) { const row=db.prepare('SELECT thumbnail FROM notices WHERE id=?').get(Number(imageMatch[1])); if(!row?.thumbnail){res.writeHead(404);return res.end();} const image=Buffer.from(row.thumbnail); const mime=image[0]===0x89?'image/png':image[0]===0xff?'image/jpeg':'image/webp'; res.writeHead(200,{'Content-Type':mime,'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}); return res.end(image); }
      if (req.method === 'GET' && url.pathname === '/api/session') { const current=session(req); return send(res,200,{authenticated:!!current,csrf:current?.csrf,setupRequired:!expected && !storedPassword()}); }
      if (req.method !== 'POST' || !validOrigin(req)) return send(res,403,{error:'요청을 확인할 수 없습니다.'});
      if (url.pathname === '/api/setup') { if (expected || storedPassword() || !['127.0.0.1','::1','::ffff:127.0.0.1'].includes(req.socket.remoteAddress)) return send(res,403,{error:'이미 설정되었거나 사용할 수 없습니다.'}); const body=await readBody(req); const value=String(body.password||''); if(value.length<12 || value.length>256) return send(res,400,{error:'비밀번호는 12자 이상 256자 이하로 입력해 주세요.'}); const salt=crypto.randomBytes(32); db.prepare("INSERT INTO settings(key,value) VALUES ('admin_password',?)").run(salt.toString('hex')+':'+crypto.scryptSync(value,salt,32).toString('hex')); return send(res,201,{ok:true}); }
      if (url.pathname === '/api/login') {
        const ip=req.socket.remoteAddress; const state=attempts.get(ip) || {count:0,until:0};
        if (state.until > Date.now()) return send(res,429,{error:'잠시 후 다시 시도해 주세요.'});
        const body=await readBody(req); const supplied=String(body.password || '');
        if (supplied.length > 256 || !passwordMatches(supplied)) { state.count++; if(state.count>=5){state.until=Date.now()+15*60*1000;state.count=0;} attempts.set(ip,state); return send(res,401,{error:'비밀번호가 올바르지 않습니다.'}); }
        attempts.delete(ip); const token=crypto.randomBytes(32).toString('hex'); const csrf=crypto.randomBytes(32).toString('hex'); sessions.set(token,{csrf,expires:Date.now()+8*60*60*1000});
        const secure=process.env.COOKIE_SECURE === 'true' ? '; Secure' : '';
        res.setHeader('Set-Cookie',`session=${token}; HttpOnly; SameSite=Strict; Path=/; Max-Age=28800${secure}`); return send(res,200,{authenticated:true,csrf});
      }
      const current=session(req); if(!current || req.headers['x-csrf-token']!==current.csrf) return send(res,401,{error:'관리자 로그인이 필요합니다.'});
      if(url.pathname === '/api/logout') { const match=(req.headers.cookie||'').match(/(?:^|;\s*)session=([a-f0-9]+)/); if(match) sessions.delete(match[1]); res.setHeader('Set-Cookie','session=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0'); return send(res,200,{ok:true}); }
      if(url.pathname === '/api/notices') { const body=await readBody(req); const title=String(body.title||'').trim(),content=String(body.content||'').trim(),date=String(body.date||''); if(!title || title.length>120 || !content || content.length>10000 || !/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(Date.parse(date))) return send(res,400,{error:'제목, 날짜와 내용을 확인해 주세요.'}); let image=null; if(body.thumbnail) { if(typeof body.thumbnail!=='string' || !/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(body.thumbnail)) return send(res,400,{error:'이미지 형식을 확인해 주세요.'}); image=Buffer.from(body.thumbnail.split(',')[1],'base64'); const png=image.subarray(0,8).equals(Buffer.from('89504e470d0a1a0a','hex')); const jpeg=image.subarray(0,3).equals(Buffer.from('ffd8ff','hex')); const webp=image.subarray(0,4).toString()==='RIFF' && image.subarray(8,12).toString()==='WEBP'; if(image.length>2*1024*1024 || !(png||jpeg||webp)) return send(res,400,{error:'2MB 이하의 PNG, JPG 또는 WebP 이미지를 선택해 주세요.'}); } if(body.id !== undefined) { if(!Number.isSafeInteger(body.id) || body.id<1) return send(res,400,{error:'공지를 찾을 수 없습니다.'}); const result=image ? db.prepare('UPDATE notices SET date=?,title=?,content=?,thumbnail=? WHERE id=?').run(date,title,content,image,body.id) : body.remove_thumbnail ? db.prepare('UPDATE notices SET date=?,title=?,content=?,thumbnail=NULL WHERE id=?').run(date,title,content,body.id) : db.prepare('UPDATE notices SET date=?,title=?,content=? WHERE id=?').run(date,title,content,body.id); if(!result.changes) return send(res,404,{error:'공지를 찾을 수 없습니다.'}); return send(res,200,{ok:true}); } db.prepare('INSERT INTO notices(date,title,content,thumbnail) VALUES (?,?,?,?)').run(date,title,content,image); return send(res,201,{ok:true}); }
      if(url.pathname === '/api/delete') { const body=await readBody(req); if(!Number.isSafeInteger(body.id) || body.id<1) return send(res,400,{error:'공지를 찾을 수 없습니다.'}); db.prepare('DELETE FROM notices WHERE id=?').run(body.id); return send(res,200,{ok:true}); }
      return send(res,404,{error:'찾을 수 없습니다.'});
    }
    if(req.method !== 'GET' && req.method !== 'HEAD') {res.writeHead(405);return res.end();}
    const file=files[url.pathname]; if(!file){res.writeHead(404);return res.end('Not found');}
    res.writeHead(200,{'Content-Type':file[1],'X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'self'; script-src 'self' https://docs.google.com; style-src 'self' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; img-src 'self' https://drive.google.com https://*.googleusercontent.com; base-uri 'self'; frame-ancestors 'none'",'Referrer-Policy':'strict-origin-when-cross-origin'}); if(req.method==='HEAD') return res.end(); fs.createReadStream(path.join(root,file[0])).pipe(res);
  } catch(error) { if(!res.headersSent) send(res,400,{error:'요청을 처리하지 못했습니다.'}); }
});
server.listen(port, process.env.HOST || '127.0.0.1',()=>console.log(`푸른 올리브: http://localhost:${port}`));
