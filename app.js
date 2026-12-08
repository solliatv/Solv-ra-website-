const stories=[
 {title:'Everyone at the Table Is Lying',genre:'Mystery',label:'SOLVÉRA ORIGINAL',desc:'A family gathering, a lifetime of secrets and one truth nobody wants revealed.',status:'Chapter 1 drafted · 30 chapters planned',featured:true},
 {title:'The Last Human Summer',genre:'Science Fiction',label:'FLAGSHIP NOVEL',desc:'When the world begins to change, one summer becomes humanity’s last chance.',status:'Chapters 4–5 available to read',reader:true},
 {title:'A Love Written in Silence',genre:'Romance',label:'ROMANCE',desc:'Two strangers discover that the quietest feelings can leave the loudest echoes.',status:'Illustrative concept'},
 {title:'The Kingdom Beneath',genre:'Fantasy',label:'FANTASY',desc:'A hidden kingdom waits beneath the world everyone thinks they know.',status:'Illustrative concept'},
 {title:'The Glass House',genre:'Mystery',label:'MYSTERY',desc:'Every room holds a secret. Every reflection tells a different story.',status:'Illustrative concept'},
 {title:'Beyond the Blue Hour',genre:'Science Fiction',label:'SCI-FI',desc:'A signal from the stars asks a question humanity is not ready to answer.',status:'Illustrative concept'}
];
const grid=document.getElementById('storyGrid');const dialog=document.getElementById('storyDialog');
function openStory(s){
 if(s.reader){window.location.href='the-last-human-summer.html';return;}
 document.getElementById('dialogGenre').textContent=s.genre+' · '+s.status;
 document.getElementById('dialogTitle').textContent=s.title;
 document.getElementById('dialogDescription').textContent=s.desc;
 const sample=document.querySelector('.sample-text');
 const note=dialog.querySelector('.muted.tiny');
 if(s.featured){
  sample.innerHTML='';
  const intro=document.createElement('p');intro.textContent='SOLVÉRA ORIGINALS · 012 · Lagos, Nigeria';
  const premise=document.createElement('p');premise.textContent='Seven guests arrive at Aster House for a family gathering. An old photograph suggests there should have been eight. A name has been scratched away, and when the lights go out, someone is no longer at the table.';
  const chapterHeading=document.createElement('h3');chapterHeading.textContent='Chapter guide';
  const chapterList=document.createElement('ol');
  const chapters=[['The Seventh Invitation','Chapter 1 · Drafted'],['A Place for Someone Else','Chapter 2 · Next to draft']];
  chapters.forEach(([name,status])=>{const li=document.createElement('li');const strong=document.createElement('strong');strong.textContent=name;const small=document.createElement('small');small.textContent=' — '+status;li.append(strong,small);chapterList.append(li)});
  const progress=document.createElement('p');progress.className='reader-progress';progress.textContent='The novel is planned as 30 full-length chapters across five acts. Chapter 1 has been drafted; Chapters 2–30 still need to be written, edited and prepared before daily publication begins.';
  sample.append(intro,premise,chapterHeading,chapterList,progress);
  note.textContent='The daily 9:00 PM WAT release time is planned. Publication will begin once the chapters are written and uploaded.';
 }else{
  sample.innerHTML='';const preview=document.createElement('p');preview.textContent='This title is a concept listing. Its full manuscript has not yet been added to the SOLVÉRA library.';sample.append(preview);note.textContent='Concept listing — not a published chapter.';
 }
 dialog.showModal();
}
function render(filter='All'){
 grid.innerHTML='';
 stories.filter(s=>filter==='All'||s.genre===filter).forEach(s=>{
  const card=document.createElement('article');card.className='story-card';
  const label=document.createElement('div');label.className='card-top';label.textContent=s.label;
  const title=document.createElement('h3');title.textContent=s.title;
  const desc=document.createElement('p');desc.textContent=s.desc;
  const status=document.createElement('small');status.className='muted tiny';status.textContent=s.status;
  const btn=document.createElement('button');btn.textContent=s.reader?'Read chapters ↗':(s.featured?'Open book details ↗':'View details ↗');btn.addEventListener('click',()=>openStory(s));
  card.append(label,title,desc,status,btn);grid.append(card);
 });
}
render();
document.querySelectorAll('.filter').forEach(b=>b.addEventListener('click',()=>{document.querySelectorAll('.filter').forEach(x=>x.classList.remove('active'));b.classList.add('active');render(b.dataset.genre)}));
document.getElementById('themeToggle').addEventListener('click',()=>{document.body.classList.toggle('dark');document.getElementById('themeToggle').textContent=document.body.classList.contains('dark')?'☀':'☾'});
document.getElementById('menuToggle').addEventListener('click',()=>document.getElementById('nav').classList.toggle('open'));
document.querySelectorAll('#nav a').forEach(a=>a.addEventListener('click',()=>document.getElementById('nav').classList.remove('open')));
document.getElementById('closeDialog').addEventListener('click',()=>dialog.close());
document.getElementById('year').textContent=new Date().getFullYear();
// SOLVERA's daily publication schedule: 21:00 Africa/Lagos (WAT), one chapter per day.
const dailyRelease={hour:21,minute:0,timezone:'Africa/Lagos',chaptersPerDay:1};
document.documentElement.dataset.releaseTime='21:00';
