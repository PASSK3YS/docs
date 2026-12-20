const root=document.getElementById('snKC'),q=s=>root.querySelector(s);
const themes = [
  {name: "Standard Blue", bg: "#f0f5fa", side: "#e2e8f0", fg: "#0f172a", tone: "#2563eb", line: "#cbd5e1", body: "#1e293b", url: "https://listed.to/p/gWG2LYgCPH", repo: "standard-blue", community: true},
  {name: "Standard Blue Dark", bg: "#030508", side: "#0b101a", fg: "#7f9cf5", tone: "#587bf0", line: "#1c2538", body: "#edf2fb", url: "https://passk3ys.github.io/standard-blue-dark/ext.json", repo: "standard-blue-dark", community: true},
  {name: "Dark Mint", bg: "#0f1b24", side: "#152532", fg: "#a4f4a1", tone: "#7fc194", line: "#1f3649", body: "#7fc194", url: "https://passk3ys.github.io/dark-mint-theme/ext.json", repo: "dark-mint-theme", community: true},
  {name: "Lights Out", bg: "#000", side: "#090909", fg: "#fff", tone: "#9c9c9c", line: "#151515", body: "#d6d6d6", url: "https://listed.to/p/rna5qVOnkD", repo: "lights-out", community: true},
  {name: "Coffee", bg: "#231713", side: "#120A08", fg: "#EAE0D5", tone: "#D4A373", line: "#120B09", body: "#eae0d5", url: "https://listed.to/p/ufaeQELob3", repo: "coffee", community: false},
  {name: "Terminal", bg: "#101513", side: "#151e19", fg: "#d6e4db", tone: "#8ce6ad", line: "#35463d", body: "#e0e8e3", url: "https://cdn.jsdelivr.net/gh/PASSK3YS/standard-notes-terminal@main/ext.json", repo: "standard-notes-terminal", experimental: true, effect: "terminal"},
  {name: "Obsidian Glass", bg: "#12111a", side: "#1b1827", fg: "#f1ecfb", tone: "#c4adff", line: "#363043", body: "#ede8f5", url: "https://cdn.jsdelivr.net/gh/PASSK3YS/standard-notes-obsidian-glass@main/ext.json", repo: "standard-notes-obsidian-glass", experimental: true, effect: "glass"}
];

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
{name:'Website ideas',tag:'Projects',date:'Yesterday',body:'Standard Notes themes\n\nUse one editable note to compare all five palettes. Keep the title, tags and text in place when the colours change.'},
{name:'Reading list',tag:'Personal',date:'14 Dec',body:'Books for the holidays\n\n• The Hobbit\n• The Left Hand of Darkness\n• The Dispossessed'},
{name:'Daily journal',tag:'Personal',date:'13 Dec',body:'A quiet morning, a long walk and a fresh roll of film.\n\nRemember to collect the prints on Friday.'},
{name:'Quick thoughts',tag:'',date:'10 Dec',body:'Try a new walking route this weekend.'},
{name:'Summer plans',tag:'Travel',date:'June',arch:true,body:'Bring the small camera.'}];
let active=notes[0],view='Notes';
function matches(n,v){if(v==='Archived')return !!n.arch;if(n.arch)return false;return v==='Notes'||v===n.tag||(v==='Pinned'&&n.pin)||(v==='Untagged'&&!n.tag)}
function draw(){
q('.lineup b').textContent=view;
filters.forEach(f=>{f.setAttribute('aria-pressed',String(view===f.dataset.filter));f.querySelector('small').textContent=notes.filter(n=>matches(n,f.dataset.filter)).length});
const items=notes.filter(n=>matches(n,view)&&(n.name+' '+n.body).toLowerCase().includes(search.value.toLowerCase())).sort((a,b)=>Number(!!b.pin)-Number(!!a.pin));
results.replaceChildren();
for(const n of items){
const b=document.createElement('button');b.setAttribute('aria-pressed',String(n===active));
for(const [k,v] of [['b',n.name||'Untitled'],['span',n.body||'Empty note'],['small',[n.pin?'Pinned':'',n.date,n.tag].filter(Boolean).join(' · ')]]){const el=document.createElement(k);el.textContent=v;b.append(el)}
b.onclick=()=>openNote(n);results.append(b)}
if(!items.length){const p=document.createElement('p');p.textContent=view==='Files'?'No sample files':'No matching notes';results.append(p)}
q('.pin').setAttribute('aria-pressed',String(!!active.pin));q('.archive').setAttribute('aria-pressed',String(!!active.arch));
q('.archive').setAttribute('aria-label',active.arch?'Restore note':'Archive note');
q('output').textContent=(active.body.match(/\S+/g)||[]).length+' words · '+active.body.length+' characters';
}
function openNote(n){active=n;title.value=n.name;body.value=n.body;q('.category span').textContent=n.tag||'Untagged';app.classList.remove('showlist','showfolders');draw()}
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
