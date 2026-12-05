const list=document.querySelector('#notice-list');
const showAll=document.querySelector('#show-all');
const dialog=document.querySelector('#notice-dialog');
const heroButton=document.querySelector('#latest-thumbnail-button'),posterButton=document.querySelector('#dialog-thumbnail-button'),posterDialog=document.querySelector('#poster-dialog');
let notices=[],expanded=false;
const configuredNoticeCount=window.GREEN_OLIVE_SHEET?.notices?.displayCount;
const noticeDisplayCount=Number.isSafeInteger(configuredNoticeCount)&&configuredNoticeCount>0?configuredNoticeCount:5;
const example=[{date:'2026-11-28',title:'제 3회 푸른 올리브 찬양 기도회 공지',content:'푸른 올리브 제3회 찬양기도회에 여러분을 초대합니다.\n\n일시: 2026년 11월 28일 토요일 (시간은 확인 후 안내)\n장소: 성 프란치스코 한인 천주교회\n135 W 31st St, New York, NY 10001\n\n주제: 청하여라, 주실 것이다\n말씀: 마태오 복음 7장 7–8절\n\n함께 부를 찬양: 주만 바라볼지라, 오 나의 자비로운 주여, 열어주소서, 소원, 주여 나를 받아주소서, 하나님의 열심, Lord I Need You, 야곱의 축복',image:'poster.png'}];
function imageUrl(value){
  const text=String(value||'').trim(); if(!text)return '';
  if(text==='poster.png')return text;
  try { const url=new URL(text); if(url.protocol!=='https:'||!['drive.google.com','docs.google.com'].includes(url.hostname))return ''; const match=url.pathname.match(/\/file\/d\/([\w-]+)/); const id=match?.[1]||url.searchParams.get('id'); return id && /^[\w-]+$/.test(id)?`https://drive.google.com/thumbnail?id=${encodeURIComponent(id)}&sz=w1600`:''; } catch { return ''; }
}
function renderNotices(){
  list.replaceChildren();const latest=notices[0],hero=document.querySelector('#latest-thumbnail'),placeholder=document.querySelector('#thumbnail-placeholder');
  const image=latest&&imageUrl(latest.image);heroButton.hidden=!image;placeholder.hidden=!!image;
  if(image){hero.src=image;hero.alt=`${latest.title} 포스터`;}else hero.removeAttribute('src');
  if(!notices.length){const empty=document.createElement('div');empty.className='empty-notice';empty.textContent='새로운 기도회 소식을 준비하고 있습니다.';list.append(empty);showAll.hidden=true;return;}
  showAll.hidden=notices.length<=noticeDisplayCount;
  (expanded?notices:notices.slice(0,noticeDisplayCount)).forEach((notice,index)=>{const button=document.createElement('button');button.className='notice-row';button.type='button';const number=document.createElement('span');number.className='notice-number';number.textContent=String(notices.length-index).padStart(2,'0');const title=document.createElement('strong');title.textContent=notice.title;const date=document.createElement('span');date.className='notice-date';date.textContent=notice.date;const arrow=document.createElement('span');arrow.className='notice-arrow';arrow.textContent='↗';button.append(number,title,date,arrow);button.addEventListener('click',()=>openNotice(notice));list.append(button);});
  showAll.textContent=expanded?'최근 공지만 보기 ↑':'전체 공지 보기 ↗';
}
function openNotice(notice){document.querySelector('#dialog-title').textContent=notice.title;document.querySelector('#dialog-date').textContent=notice.date;document.querySelector('#dialog-content').textContent=notice.content;const image=document.querySelector('#dialog-thumbnail'),url=imageUrl(notice.image);posterButton.hidden=!url;if(url){image.src=url;image.alt=`${notice.title} 포스터`;}else image.removeAttribute('src');dialog.showModal();}
function parseSheet(response){
 if(response.status!=='ok'||!response.table)throw new Error('sheet error');
 const cols=response.table.cols.map(c=>String(c.label||'').trim());const wanted=['날짜','제목','내용','포스터'];const index=wanted.map(name=>cols.indexOf(name));if(index.some(i=>i<0))throw new Error('headers');
 return response.table.rows.map(row=>{const values=index.map(i=>{const cell=row.c?.[i];return cell?.f??cell?.v??'';});const raw=row.c?.[index[0]]?.v;let date=String(values[0]).trim();if(typeof raw==='string'&&/^Date\(/.test(raw)){const m=raw.match(/\d+/g).map(Number);date=`${m[0]}-${String(m[1]+1).padStart(2,'0')}-${String(m[2]).padStart(2,'0')}`;}else{const m=date.match(/^(\d{4})\D+(\d{1,2})\D+(\d{1,2})/);date=m?`${m[1]}-${m[2].padStart(2,'0')}-${m[3].padStart(2,'0')}`:date;}return {date,title:String(values[1]).trim(),content:String(values[2]),image:String(values[3]).trim()};}).filter(n=>n.title&&/^\d{4}-\d{2}-\d{2}$/.test(n.date)).sort((a,b)=>b.date.localeCompare(a.date));
}
function loadNotices(){
 const settings=window.GREEN_OLIVE_SHEET||{}, {spreadsheetId='',sheetName='공지'}=settings.notices||settings;
 if(!spreadsheetId){notices=example;renderNotices();return;}
 if(!/^[\w-]+$/.test(spreadsheetId)){showError();return;}
 if(settings.apiKey){readSheetWithChips(spreadsheetId,sheetName,settings.apiKey).then(data=>{notices=parseSheet(data);renderNotices();}).catch(showError);return;}
 let finished=false;const script=document.createElement('script');const timer=setTimeout(()=>finish(null),15000);
 function finish(data){if(finished)return;finished=true;clearTimeout(timer);script.remove();delete window.greenOliveSheetCallback;try{if(!data)throw new Error();notices=parseSheet(data);renderNotices();}catch{showError();}}
 window.greenOliveSheetCallback=finish;script.onerror=()=>finish(null);
 const params=new URLSearchParams({sheet:sheetName,tqx:'responseHandler:greenOliveSheetCallback',tq:'select A,B,C,D'});
 script.src=`https://docs.google.com/spreadsheets/d/${encodeURIComponent(spreadsheetId)}/gviz/tq?${params}`;document.head.append(script);
}
function showError(){showAll.hidden=true;list.textContent='공지사항을 불러오지 못했습니다. 잠시 후 다시 확인해 주세요.';}
showAll.addEventListener('click',()=>{expanded=!expanded;renderNotices()});
document.querySelectorAll('#notice-dialog .dialog-close,.dialog-back').forEach(button=>button.addEventListener('click',()=>dialog.close()));
dialog.addEventListener('click',event=>{if(event.target===dialog)dialog.close()});
const directionsDialog=document.querySelector('#directions-dialog');
document.querySelector('#directions-open').addEventListener('click',()=>directionsDialog.showModal());
directionsDialog.querySelectorAll('.dialog-close,.directions-back').forEach(button=>button.addEventListener('click',()=>directionsDialog.close()));
directionsDialog.addEventListener('click',event=>{if(event.target===directionsDialog)directionsDialog.close()});
const menu=document.querySelector('.menu-toggle'),nav=document.querySelector('#nav');
menu.addEventListener('click',()=>{const open=menu.getAttribute('aria-expanded')==='true';menu.setAttribute('aria-expanded',String(!open));nav.classList.toggle('open',!open)});
nav.querySelectorAll('a').forEach(link=>link.addEventListener('click',()=>{nav.classList.remove('open');menu.setAttribute('aria-expanded','false');if(link.getAttribute('href')==='#notices'&&notices.length>noticeDisplayCount){expanded=true;renderNotices()}}));
heroButton.addEventListener('click',()=>{if(notices[0])openNotice(notices[0])});
posterButton.addEventListener('click',()=>{const image=document.querySelector('#dialog-thumbnail'),expanded=document.querySelector('#expanded-poster');expanded.src=image.src;expanded.alt=image.alt;posterDialog.showModal()});
posterDialog.querySelector('.poster-close').addEventListener('click',()=>posterDialog.close());
posterDialog.addEventListener('click',event=>{if(event.target===posterDialog)posterDialog.close()});
document.querySelector('#latest-thumbnail').addEventListener('error',()=>{heroButton.hidden=true;document.querySelector('#thumbnail-placeholder').hidden=false});
document.querySelector('#dialog-thumbnail').addEventListener('error',()=>{posterButton.hidden=true});
loadNotices();
