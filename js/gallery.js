const galleryList=document.querySelector('#gallery-list'),galleryEmpty=document.querySelector('#gallery-empty');
const galleryFullPage=document.body.classList.contains('gallery-page');
let loadedPhotos=[],photoLoadFailed=false;
const configuredPhotoCount=window.GREEN_OLIVE_SHEET?.photos?.displayCount;
const photoDisplayCount=Number.isSafeInteger(configuredPhotoCount)&&configuredPhotoCount>0?configuredPhotoCount:10;
function galleryImageUrl(value){
 const text=String(value||'').trim();if(!text)return '';
 try{const url=new URL(text);if(url.protocol!=='https:'||!['drive.google.com','docs.google.com'].includes(url.hostname))return '';const match=url.pathname.match(/\/file\/d\/([\w-]+)/),id=match?.[1]||url.searchParams.get('id');return id&&/^[\w-]+$/.test(id)?`https://drive.google.com/thumbnail?id=${encodeURIComponent(id)}&sz=w1600`:'';}catch{return '';}
}
const galleryControls=document.querySelector('.gallery-controls'),galleryPrev=document.querySelector('.gallery-prev'),galleryNext=document.querySelector('.gallery-next');
const photoDialog=document.querySelector('#photo-dialog'),expandedPhoto=document.querySelector('#expanded-photo'),expandedCaption=document.querySelector('#expanded-photo-caption');
function updateGalleryControls(){
 if(!galleryControls)return;
 const overflow=galleryList.scrollWidth>galleryList.clientWidth+1;
 galleryControls.hidden=!overflow;
 galleryPrev.disabled=galleryList.scrollLeft<=1;
 galleryNext.disabled=galleryList.scrollLeft+galleryList.clientWidth>=galleryList.scrollWidth-1;
}
function moveGallery(direction){const card=galleryList.querySelector('figure');if(card){const gap=parseFloat(getComputedStyle(galleryList).columnGap)||0;galleryList.scrollBy({left:direction*(card.getBoundingClientRect().width+gap),behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});}}
if(galleryControls){galleryPrev.addEventListener('click',()=>moveGallery(-1));galleryNext.addEventListener('click',()=>moveGallery(1));}
galleryList.addEventListener('scroll',updateGalleryControls);window.addEventListener('resize',updateGalleryControls);
photoDialog.querySelector('.photo-close').addEventListener('click',()=>photoDialog.close());
photoDialog.addEventListener('click',event=>{if(event.target===photoDialog)photoDialog.close()});
function renderPhotos(photos){
 loadedPhotos=photos;galleryList.replaceChildren();galleryEmpty.textContent=greenOliveT('galleryEmpty');
 (galleryFullPage?photos:photos.slice(0,photoDisplayCount)).forEach(photo=>{const figure=document.createElement('figure'),button=document.createElement('button'),image=document.createElement('img');button.type='button';button.className='gallery-photo';image.src=photo.src;const english=greenOliveLanguage()==='en';const photoCaption=(english&&photo.captionEn)||photo.caption;image.alt=(english&&photo.altEn)||photo.alt||photoCaption||greenOliveT('photo');image.loading='lazy';button.setAttribute('aria-label',`${image.alt} ${greenOliveT('enlarge')}`);button.append(image);figure.append(button);button.addEventListener('click',()=>{expandedPhoto.src=image.src;expandedPhoto.alt=image.alt;expandedCaption.textContent=photoCaption||'';photoDialog.showModal()});if(photoCaption){const caption=document.createElement('figcaption');caption.textContent=photoCaption;figure.append(caption)}image.addEventListener('error',()=>{figure.remove();galleryEmpty.hidden=galleryList.children.length>0;updateGalleryControls()});galleryList.append(figure)});
 galleryEmpty.hidden=galleryList.children.length>0;galleryList.scrollLeft=0;updateGalleryControls();
}
function photoDate(cell){
 const raw=String(cell?.v??'').trim(),formatted=String(cell?.f??'').trim();
 let match=raw.match(/^Date\((\d{4}),(\d{1,2}),(\d{1,2})(?:,.*)?\)$/);
 let year,month,day;
 if(match){year=Number(match[1]);month=Number(match[2])+1;day=Number(match[3]);}
 else{match=(formatted||raw).match(/^(\d{4})\D+(\d{1,2})\D+(\d{1,2})\D*$/);if(!match)return '';year=Number(match[1]);month=Number(match[2]);day=Number(match[3]);}
 const date=new Date(Date.UTC(year,month-1,day));
 if(date.getUTCFullYear()!==year||date.getUTCMonth()!==month-1||date.getUTCDate()!==day)return '';
 return `${String(year).padStart(4,'0')}-${String(month).padStart(2,'0')}-${String(day).padStart(2,'0')}`;
}
function parsePhotos(response){
 if(response.status!=='ok'||!response.table)throw new Error('sheet error');
 const cols=response.table.cols.map(c=>String(c.label||'').trim()),imageIndex=cols.indexOf('\uc0ac\uc9c4'),captionIndex=cols.indexOf('\uc124\uba85'),altIndex=cols.indexOf('\ub300\uccb4 \ud14d\uc2a4\ud2b8'),dateIndex=cols.indexOf('\ub0a0\uc9dc'),captionEnIndex=cols.indexOf('\uc124\uba85(\uc601\ubb38)'),altEnIndex=cols.indexOf('\ub300\uccb4 \ud14d\uc2a4\ud2b8(\uc601\ubb38)');
 if(imageIndex<0||captionIndex<0)throw new Error('headers');
 return response.table.rows.map(row=>{const value=i=>i<0?'':String(row.c?.[i]?.v??'').trim();return {src:galleryImageUrl(value(imageIndex)),caption:value(captionIndex),alt:value(altIndex),captionEn:value(captionEnIndex),altEn:value(altEnIndex),date:dateIndex<0?'':photoDate(row.c?.[dateIndex])};}).filter(photo=>photo.src).sort((a,b)=>b.date.localeCompare(a.date));
}
function loadPhotos(){
 const settings=window.GREEN_OLIVE_SHEET||{},spreadsheetId=settings.photos?.spreadsheetId??settings.spreadsheetId??'',photoSheetName=settings.photos?.sheetName??settings.photoSheetName??'\ud65c\ub3d9 \uc0ac\uc9c4';
 if(!spreadsheetId){renderPhotos([]);return;}
 const fail=()=>{photoLoadFailed=true;galleryEmpty.hidden=false;galleryEmpty.textContent=greenOliveT('galleryError');};
 if(!/^[\w-]+$/.test(spreadsheetId)){fail();return;}
 if(settings.apiKey){readSheetWithChips(spreadsheetId,photoSheetName,settings.apiKey).then(data=>renderPhotos(parsePhotos(data))).catch(fail);return;}
 let finished=false;const script=document.createElement('script'),timer=setTimeout(()=>finish(null),15000);
 function finish(data){if(finished)return;finished=true;clearTimeout(timer);script.remove();delete window.greenOlivePhotosCallback;try{if(!data)throw new Error();renderPhotos(parsePhotos(data));}catch{fail();}}
 window.greenOlivePhotosCallback=finish;script.onerror=()=>finish(null);
 const params=new URLSearchParams({sheet:photoSheetName,headers:'1',tqx:'responseHandler:greenOlivePhotosCallback',tq:'select *'});
 script.src=`https://docs.google.com/spreadsheets/d/${encodeURIComponent(spreadsheetId)}/gviz/tq?${params}`;document.head.append(script);
}
window.addEventListener('greenolive:language',()=>{if(photoLoadFailed)galleryEmpty.textContent=greenOliveT('galleryError');else renderPhotos(loadedPhotos)});
loadPhotos();
