const root=document.getElementById('snKC'),q=s=>root.querySelector(s);
const app=q('.app'),title=q('.title'),body=q('textarea'),search=q('.search input'),results=q('.results');
const filters=[...root.querySelectorAll('[data-filter]')];
const notes=[
{name:'Weekend in Cork',tag:'Travel',date:'Today',pin:true,body:`Take the early train and leave the afternoon free for a walk along the river.

Saturday
☑   Book train tickets
☐   Coffee on MacCurtain Street
☐   Visit the English Market

Sunday
Bring the camera for a morning walk around the marina.`},
{name:'Website ideas',tag:'Projects',date:'Yesterday',body:'Standard Notes themes\n\nUse one editable note to compare palettes. Keep the title, tags and text in place when the colours change.'},
{name:'Reading list',tag:'Personal',date:'14 Dec',body:'Books for the holidays\n\n• The Hobbit\n• The Left Hand of Darkness\n• The Dispossessed'},
{name:'Daily journal',tag:'Personal',date:'13 Dec',body:'A quiet morning, a long walk and a fresh roll of film.\n\nRemember to collect the prints on Friday.'},
{name:'Quick thoughts',tag:'',date:'10 Dec',body:'Try a new walking route this weekend.'},
{name:'Summer plans',tag:'Travel',date:'June',arch:true,body:'Bring the small camera.'}];
let active=notes[0],view='Notes';
function matches(n,v){if(v==='Archived')return !!n.arch;if(n.arch)return false;return v==='Notes'||v===n.tag||(v==='Pinned'&&n.pin)||(v==='Untagged'&&!n.tag)}
function draw(){
q('.lineup b').textContent=view;
filters.forEach(f=>{f.classList.toggle('selected',view===f.dataset.filter);f.setAttribute('aria-pressed',String(view===f.dataset.filter));f.querySelector('small').textContent=notes.filter(n=>matches(n,f.dataset.filter)).length});
const items=notes.filter(n=>matches(n,view)&&(n.name+' '+n.body).toLowerCase().includes(search.value.toLowerCase())).sort((a,b)=>Number(!!b.pin)-Number(!!a.pin));
results.replaceChildren();
for(const n of items){
const b=document.createElement('button');b.className='content-list-item border-l-2';b.classList.toggle('selected',n===active);b.setAttribute('aria-pressed',String(n===active));
for(const [k,v] of [['b',n.name||'Untitled'],['span',n.body||'Empty note'],['small',[n.pin?'Pinned':'',n.date,n.tag].filter(Boolean).join(' · ')]]){const el=document.createElement(k);el.textContent=v;b.append(el)}
b.onclick=()=>openNote(n);results.append(b)}
if(!items.length){const p=document.createElement('p');p.textContent=view==='Files'?'No sample files':'No matching notes';results.append(p)}
q('.pin').setAttribute('aria-pressed',String(!!active.pin));q('.archive').setAttribute('aria-pressed',String(!!active.arch));
q('.archive').setAttribute('aria-label',active.arch?'Restore note':'Archive note');
q('output').textContent=(active.body.match(/\S+/g)||[]).length+' words · '+active.body.length+' characters';
}
function openNote(n){active=n;title.value=n.name;body.value=n.body;q('.category span').textContent=n.tag||'Untagged';app.classList.remove('showlist','showfolders');draw();app.dispatchEvent(new Event('preview-note-opened'))}
function filter(v){view=v;search.value='';app.classList.remove('showfolders');draw()}
filters.forEach(f=>f.onclick=()=>filter(f.dataset.filter));
search.oninput=draw;
title.oninput=body.oninput=()=>{active.name=title.value;active.body=body.value;draw()};
q('.pin').onclick=()=>{active.pin=!active.pin;draw()};
q('.archive').onclick=()=>{active.arch=!active.arch;filter(active.arch?'Archived':'Notes')};
q('.add').onclick=()=>{const n={name:'',tag:['Travel','Projects','Personal'].includes(view)?view:'',body:'',date:'Now'};notes.unshift(n);filter('Notes');openNote(n);title.focus()};
q('.openfolders').onclick=()=>app.classList.add('showfolders');
q('.closefolders').onclick=()=>app.classList.remove('showfolders');
q('.backlist').onclick=()=>{app.classList.remove('focus');q('.expand').setAttribute('aria-pressed','false');app.classList.add('showlist')};
q('.expand').onclick=()=>q('.expand').setAttribute('aria-pressed',app.classList.toggle('focus'));
openNote(active);
