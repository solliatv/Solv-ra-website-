let stories=[
 {title:"The Last Human Summer",genre:"Sci-Fi",label:"SOLVÉRA ORIGINAL",desc:"In 2149, humanity has conquered almost everything — except the truth about its own memories.",status:"5 chapters available · Start from Chapter One",href:"the-last-human-summer.html",art:"summer"},
 {title:"Everyone at the Table Is Lying",genre:"Mystery",label:"COMPLETED ORIGINAL",desc:"A family gathering. A lifetime of secrets. And one truth nobody wants revealed.",status:"30 chapters · Manuscript migration in progress",href:"#",art:"table"},
 {title:"The Things We Never Sent",genre:"Romance",label:"EDITOR'S PICK",desc:"Some messages are written a hundred times. Some are never sent.",status:"Featured story concept",href:"#",art:"letters"},
 {title:"A Map of Quiet Places",genre:"Drama",label:"NEW VOICE",desc:"A young woman returns home and discovers that silence has a history.",status:"Featured story concept",href:"#",art:"map"},
 {title:"When the City Sleeps",genre:"Mystery",label:"MYSTERY",desc:"Every night, one light stays on in the building across the road.",status:"Featured story concept",href:"#",art:"city"},
 {title:"Small Gods of Ordinary Days",genre:"Fantasy",label:"FANTASY",desc:"In a city that has forgotten its old magic, one child still remembers.",status:"Featured story concept",href:"#",art:"gods"},
 {title:"The Girl Who Answered Tomorrow",genre:"Mystery",label:"SOLVÉRA SHELF",desc:"A mysterious story about time, connection and answers that arrive too late.",status:"Manuscript migration in progress",href:"#",art:"tomorrow"},
 {title:"The Kingdom Beneath the Sea",genre:"Fantasy",label:"IN DEVELOPMENT",desc:"A hidden kingdom waits beneath the waves.",status:"In development",href:"#",art:"sea"}
];
const $=s=>document.querySelector(s);
const readStore=(key,fallback)=>{try{return JSON.parse(localStorage.getItem(key))??fallback}catch{return fallback}};
const writeStore=(key,value)=>localStorage.setItem(key,JSON.stringify(value));
const toast=(message)=>{const el=$("#toast");if(!el)return;el.textContent=message;el.classList.add("show");setTimeout(()=>el.classList.remove("show"),3400)};
let activeFilter="All";
function renderStories(){const grid=$("#storyGrid");if(!grid)return;const q=($("#storySearch")?.value||"").toLowerCase();const filtered=stories.filter(s=>(activeFilter==="All"||s.genre===activeFilter)&&[s.title,s.genre,s.desc,s.label].join(" ").toLowerCase().includes(q));grid.innerHTML=filtered.map(s=>`<article class="story-card"><div class="cover-art ${s.art}"><span>${s.label}</span><b>${s.title}</b><small>${s.genre.toUpperCase()}</small></div><div class="story-info"><h3>${s.title}</h3><p>${s.desc}</p><small class="story-status">${s.status}</small><a class="text-button" href="${s.href}">${s.href==="#"?"Explore title":"Start reading"} ↗</a><button class="save-story" data-save="${s.title}" data-slug="${s.slug|| (s.href==="the-last-human-summer.html"?"the-last-human-summer":"")}">${readStore("solvera-saved",[]).includes(s.title)?"♥ Saved":"♡ Save to shelf"}</button></div></article>`).join("")||'<p class="empty">No stories found. Try another search or genre.</p>';const count=$("#storyCount");if(count)count.textContent=`${filtered.length.toString().padStart(2,"0")} STORIES ON THIS SHELF`;grid.querySelectorAll("[data-save]").forEach(b=>b.onclick=async()=>{const title=b.dataset.save,client=window.solveraSupabase;const local=readStore("solvera-saved",[]);if(!client){writeStore("solvera-saved",local.includes(title)?local.filter(x=>x!==title):[...local,title]);renderStories();toast("Saved to this device.");return;}if(!b.dataset.slug){toast("This preview title is not published to the shared library yet.");return;}const {data:{user}}=await client.auth.getUser();if(!user){openAccount(true);toast("Sign in to save a story to your account.");return;}const {data:story}=await client.from("stories").select("id").eq("slug",b.dataset.slug).maybeSingle();if(!story){toast("This story is not in the shared library yet.");return;}const {data:existing}=await client.from("bookmarks").select("id").eq("user_id",user.id).eq("story_id",story.id).maybeSingle();const result=existing?await client.from("bookmarks").delete().eq("id",existing.id):await client.from("bookmarks").insert({user_id:user.id,story_id:story.id});if(result.error){toast(result.error.message);return;}toast(existing?"Removed from your reading shelf.":"Saved to your SOLVÉRA reading shelf.");});}
renderStories();
async function loadPublishedStories(){
 const client=window.solveraSupabase;if(!client)return;
 const {data,error}=await client.from("stories").select("title,slug,genre,synopsis,episodes(id)").eq("status","published").order("published_at",{ascending:false});
 if(error){console.warn("SOLVÉRA library:",error);return;}
 const known=new Set(stories.map(s=>s.slug).filter(Boolean));known.add("the-last-human-summer");
 const live=(data||[]).filter(s=>!known.has(s.slug)).map(s=>({title:s.title,slug:s.slug,genre:s.genre||"Drama",label:"SOLVÉRA STORY",desc:s.synopsis||"A story from the SOLVÉRA library.",status:(s.episodes?.length||0)+" chapters available",href:"story.html?slug="+encodeURIComponent(s.slug),art:(s.genre||"drama").toLowerCase().replace(/[^a-z0-9]+/g,"-")}));
 stories=[...stories,...live];renderStories();
}
loadPublishedStories();

/* Personal bookshelf: local saved previews plus account bookmarks */
(()=>{
 const grid=$("#savedShelfGrid"),count=$("#shelfCount"),note=$("#shelfNote");
 if(!grid)return;
 const escapeHTML=value=>String(value??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
 async function renderShelf(){
  const client=window.solveraSupabase;let saved=[];
  const local=readStore("solvera-saved",[]);
  if(client){
   try{
    const {data:{user}}=await client.auth.getUser();
    if(user){
     const {data,error}=await client.from("bookmarks").select("story:stories(title,slug,genre)").eq("user_id",user.id);
     if(error)throw error;
     saved=(data||[]).map(row=>row.story).filter(Boolean);
     note.textContent="Your saved stories from your SOLVÉRA account.";
    }else{
     saved=local.map(title=>({title,slug:"",genre:"Saved locally"}));
     note.textContent="Sign in to sync your saved stories across devices.";
    }
   }catch(error){console.warn("Could not load account shelf:",error);saved=local.map(title=>({title,slug:"",genre:"Saved locally"}));note.textContent="Showing stories saved on this device.";
   }
  }else{
   saved=local.map(title=>({title,slug:"",genre:"Saved locally"}));
   note.textContent="Saved on this device. Sign in when you're ready to sync.";
  }
  const unique=[...new Map(saved.map(s=>[s.title,s])).values()];
  count.textContent=unique.length+" saved stor"+(unique.length===1?"y":"ies");
  if(!unique.length){grid.innerHTML='<div class="shelf-empty"><span>♡</span><h3>Your shelf is waiting.</h3><p>Tap “Save to shelf” on any story you love and it will appear here.</p><a class="button" href="#library">Explore the library ↗</a></div>';return;}
  grid.innerHTML=unique.map(s=>{
   const story=stories.find(x=>x.title===s.title)||{};
   const href=s.slug?"story.html?slug="+encodeURIComponent(s.slug):(story.href&&story.href!=="#"?story.href:"#library");
   return '<article class="saved-book"><div class="saved-book-cover '+escapeHTML(story.art||"summer")+'"><span>YOUR SHELF</span><strong>'+escapeHTML(s.title)+'</strong><small>'+escapeHTML(s.genre||story.genre||"STORY")+'</small></div><div class="saved-book-info"><h3>'+escapeHTML(s.title)+'</h3><p>'+escapeHTML(story.desc||"A story you've chosen to keep close.")+'</p><a class="text-button" href="'+escapeHTML(href)+'">Open story ↗</a><button class="remove-saved" data-remove-saved="'+escapeHTML(s.title)+'">Remove from shelf</button></div></article>';
  }).join("");
  grid.querySelectorAll("[data-remove-saved]").forEach(button=>button.addEventListener("click",async()=>{
   const title=button.dataset.removeSaved;
   const next=readStore("solvera-saved",[]).filter(x=>x!==title);writeStore("solvera-saved",next);
   if(client){try{const {data:{user}}=await client.auth.getUser();if(user){const story=stories.find(x=>x.title===title);const slug=story?.slug||(story?.href==="the-last-human-summer.html"?"the-last-human-summer":"");if(slug){const {data:record}=await client.from("stories").select("id").eq("slug",slug).maybeSingle();if(record)await client.from("bookmarks").delete().eq("user_id",user.id).eq("story_id",record.id);}}}catch(error){console.warn("Bookmark removal:",error);}}
   renderStories();renderShelf();toast("Removed from your shelf.");
  }));
 }
 $("#refreshShelf")?.addEventListener("click",renderShelf);
 document.addEventListener("click",event=>{if(event.target.closest("[data-save]"))setTimeout(renderShelf,500);});
 window.addEventListener("solvera-auth-changed",renderShelf);
 renderShelf();
})();

$("#storySearch")?.addEventListener("input",renderStories);
document.querySelectorAll(".filter").forEach(b=>b.addEventListener("click",()=>{document.querySelectorAll(".filter").forEach(x=>x.classList.remove("active"));b.classList.add("active");activeFilter=b.dataset.filter;renderStories();}));
$("#menuToggle")?.addEventListener("click",()=>$("#nav")?.classList.toggle("open"));
document.querySelectorAll("#nav a").forEach(a=>a.addEventListener("click",()=>$("#nav")?.classList.remove("open")));
$("#year")&&( $("#year").textContent=new Date().getFullYear());
const modal=$("#accountModal");
let authMode="signup";
function openAccount(login=false){if(!modal)return;authMode=login?"login":"signup";modal.classList.add("open");modal.setAttribute("aria-hidden","false");$("#modalTitle").innerHTML=login?"Welcome <em>back.</em>":"Join <em>SOLVÉRA.</em>";$("#modalEyebrow").textContent=login?"YOUR READING LIFE CONTINUES":"YOUR PLACE IN THE STORY";$("#modalIntro").textContent=login?"Sign in to your SOLVÉRA reader account.":"Create your reader profile and make yourself at home.";$("#accountSubmit").textContent=login?"Sign in ↗":"Create my account ↗";$("#displayName").closest("label").hidden=login;$("#memberRole").closest("label").hidden=login;$("#password").value="";$("#displayName").required=!login;$("#accountMessage").textContent="";}
$("#openJoin")&&( $("#openJoin").onclick=()=>openAccount());$("#joinCardBtn")?.addEventListener("click",()=>openAccount());$("#openLogin")&&( $("#openLogin").onclick=()=>openAccount(true));$("#loginCardBtn")?.addEventListener("click",()=>openAccount(true));
$("#closeModal")?.addEventListener("click",()=>{modal.classList.remove("open");modal.setAttribute("aria-hidden","true")});
$("#accountForm")?.addEventListener("submit",async e=>{e.preventDefault();const name=$("#displayName").value.trim(),email=$("#email").value.trim().toLowerCase(),password=$("#password").value,role=$("#memberRole").value;const client=window.solveraSupabase;if(!client){$("#accountMessage").textContent="The account service is still loading. Refresh and try again.";return;}if(password.length<8){$("#accountMessage").textContent="Use a password with at least 8 characters.";return;}const submit=$("#accountSubmit");submit.disabled=true;submit.textContent="Please wait…";try{if(authMode==="signup"){const {data,error}=await client.auth.signUp({email,password,options:{data:{display_name:name,requested_role:role}}});if(error)throw error;if(data.session){$("#accountMessage").textContent="Your account is ready. Welcome to SOLVÉRA!";}else{$("#accountMessage").textContent="Check your email for a confirmation link, then sign in here.";return;}}else{const {error}=await client.auth.signInWithPassword({email,password});if(error)throw error;$("#accountMessage").textContent="Welcome back to SOLVÉRA!";}await refreshAuth();setTimeout(()=>{$("#closeModal").click();toast("You're signed in to SOLVÉRA.");},900);}catch(err){$("#accountMessage").textContent=err.message||"We couldn't complete that request. Please try again.";}finally{submit.disabled=false;submit.textContent=authMode==="login"?"Sign in ↗":"Create my account ↗";}});
async function refreshAuth(){const client=window.solveraSupabase;if(!client)return;const {data:{user}}=await client.auth.getUser();window.dispatchEvent(new Event("solvera-auth-changed"));const login=$("#openLogin");if(login){login.textContent=user?(user.user_metadata?.display_name||user.email?.split("@")[0]||"My account"):"Sign in";login.onclick=()=>{if(user){location.href="account.html";return;}openAccount(true);};}const join=$("#openJoin");if(join&&user){join.textContent="My SOLVÉRA ✓";join.onclick=()=>location.href="account.html";}const nav=$("#nav");if(nav&&user&&!nav.querySelector("[data-founder-link]")){client.from("solvera_founders").select("user_id").eq("user_id",user.id).maybeSingle().then(({data})=>{if(data){const a=document.createElement("a");a.href="studio.html";a.textContent="Founder Studio";a.dataset.founderLink="true";nav.append(a);}});}}
if(window.solveraSupabase){refreshAuth();}

/* SOLVERA PLAYGROUND: small client-side activities */
(()=>{
 const prompts=[
 "Your character receives a message from someone who disappeared ten years ago.",
 "Two enemies are trapped in a lift. One of them knows the other's biggest secret.",
 "At 2:17 AM, every phone in the city receives the same photograph.",
 "Your quiet neighbour leaves you a key and says, 'Only use it when you hear singing.'",
 "A character discovers their diary has tomorrow's date on every page."
 ];
 const roles=[
 ["The mastermind","You notice details, connect clues and are always three steps ahead."],
 ["The heart of the story","You bring people together and make even the hardest moments matter."],
 ["The wild card","Nobody can predict you. Your choices keep the plot alive."],
 ["The quiet observer","You listen, notice everything and know more than you let on."]
 ];
 const area=document.querySelector("#quizArea"),start=document.querySelector("#startQuiz");
 let step=0,answers=[];
 const questions=[["A friend is in trouble. You…",["Make a plan","Stay by their side","Do something unexpected","Watch carefully first"]],["A mystery appears. You…",["Collect every clue","Ask who might be hurt","Follow your instinct","Listen for what isn't said"]]];
 function renderQuiz(){if(!area)return;if(step>=questions.length){const idx=answers.reduce((a,b)=>a+b,0)%roles.length;area.innerHTML="<strong>"+roles[idx][0]+"</strong><p>"+roles[idx][1]+"</p><button type='button' class='outline-button' id='retryQuiz'>Play again</button>";document.querySelector("#retryQuiz")?.addEventListener("click",()=>{step=0;answers=[];renderQuiz()});return;}const [q,opts]=questions[step];area.innerHTML="<strong>"+q+"</strong><div class='quiz-options'>"+opts.map((o,i)=>"<button type='button' data-answer='"+i+"'>"+o+"</button>").join("")+"</div><small>QUESTION "+(step+1)+" OF "+questions.length+"</small>";area.querySelectorAll("[data-answer]").forEach(b=>b.addEventListener("click",()=>{answers.push(Number(b.dataset.answer));step++;renderQuiz()}));}
 start?.addEventListener("click",()=>{step=0;answers=[];renderQuiz()});
 document.querySelector("#newPrompt")?.addEventListener("click",()=>{const el=document.querySelector("#writingPrompt");if(el){let next=prompts[Math.floor(Math.random()*prompts.length)];while(prompts.length>1&&next===el.textContent)next=prompts[Math.floor(Math.random()*prompts.length)];el.textContent=next;}});
 const status=document.querySelector("#challengeStatus"),done=document.querySelector("#completeChallenge"),key="solvera-challenge-"+new Date().toLocaleDateString("en-CA");
 if(localStorage.getItem(key)){if(status)status.textContent="Challenge completed today. Come back tomorrow for another!";if(done)done.disabled=true;}
 done?.addEventListener("click",()=>{localStorage.setItem(key,"1");if(status)status.textContent="Lovely! Today's challenge is complete. ✨";done.disabled=true;});
})();


/* Discovery Lounge, Choose Your Fate and local reader points */
(()=>{
 const picks={
  Mystery:{title:"For the curious minds",desc:"Follow the clues, question everybody and trust absolutely no one.",genre:"Mystery"},
  Romance:{title:"For the soft-hearted",desc:"A little longing, a little tension and feelings that refuse to stay quiet.",genre:"Romance"},
  Fantasy:{title:"For the world-hoppers",desc:"Leave ordinary life behind and step into something impossible.",genre:"Fantasy"},
  Drama:{title:"For the emotionally brave",desc:"Big feelings, complicated choices and characters who feel real.",genre:"Drama"},
  Surprise:{title:"A little mystery, perhaps?",desc:"Let curiosity choose your next shelf. You might find a new favourite.",genre:"All"}
 };
 document.querySelectorAll("[data-mood]").forEach(btn=>btn.addEventListener("click",()=>{
  const pick=picks[btn.dataset.mood];const result=document.querySelector("#discoveryResult");if(!result)return;
  document.querySelectorAll("[data-mood]").forEach(b=>b.classList.toggle("selected",b===btn));
  result.innerHTML="<span class='discovery-spark'>✦ YOUR VIBE</span><h3>"+pick.title+"</h3><p>"+pick.desc+"</p><button class='button' id='openMoodShelf'>Explore "+(pick.genre==="All"?"the library":pick.genre)+" ↗</button>";
  document.querySelector("#openMoodShelf")?.addEventListener("click",()=>{const filter=document.querySelector('[data-filter="'+pick.genre+'"]');if(filter)filter.click();document.querySelector("#library")?.scrollIntoView({behavior:"smooth"});});
 }));
 const fate={
  open:["You open the door. Nobody is there, but a blue key rests on the mat. Somewhere upstairs, a lock clicks.","Take the blue key and go upstairs.","Hide the key and call someone you trust."],
  ignore:["You reread the message. A second text arrives: “Too late. It's already inside.” The lights go out.","Run to the neighbour's flat.","Stay still and listen for movement."],
  window:["You pull the curtain aside. Across the street, someone is holding up a sign with your name on it.","Turn on every light and wave.","Take a photo before they disappear."]
 };
 const title=document.querySelector("#fateTitle"),copy=document.querySelector("#fateText"),choices=document.querySelector("#fateChoices"),ending=document.querySelector("#fateEnding"),restart=document.querySelector("#restartFate");
 choices?.querySelectorAll("[data-fate]").forEach(b=>b.addEventListener("click",()=>{
  const scene=fate[b.dataset.fate];copy.textContent=scene[0];title.textContent="The next choice is yours.";choices.innerHTML=scene.slice(1).map((v,i)=>"<button data-ending='"+i+"'>"+v+"</button>").join("");
  choices.querySelectorAll("[data-ending]").forEach(x=>x.addEventListener("click",()=>{ending.textContent=x.dataset.ending==="0"?"You chose courage. But the blue door has already begun to open…":"You chose caution. For now, the secret stays with you. Or so you think.";choices.innerHTML="";restart.hidden=false;}));
 }));
 restart?.addEventListener("click",()=>location.reload());
 const pointsKey="solvera-reader-xp",points=Number(localStorage.getItem(pointsKey)||0);
 const xp=document.querySelector("#readerXP");if(xp)xp.textContent=points+" XP";
})();


/* SOLVÉRA Play — daily word scramble */
(()=>{
 const puzzles=[
  {word:"STORY",scramble:"TROYS",hint:"A tale waiting to be told."},
  {word:"MAGIC",scramble:"GICMA",hint:"Something extraordinary and impossible."},
  {word:"PLOT",scramble:"TOLP",hint:"The events that make a story move."},
  {word:"READER",scramble:"DREARE",hint:"Someone who turns pages and enters worlds."},
  {word:"AUTHOR",scramble:"ROHTUA",hint:"The person who creates a story."},
  {word:"MYSTERY",scramble:"YTSREMY",hint:"A puzzle that keeps you guessing."},
  {word:"CHAPTER",scramble:"PTERHAC",hint:"One section of a longer book."}
 ];
 const wordEl=document.querySelector("#scrambledWord"),hintEl=document.querySelector("#wordHint"),guess=document.querySelector("#wordGuess"),feedback=document.querySelector("#wordFeedback");
 const check=document.querySelector("#checkWord"),next=document.querySelector("#nextWord");if(!wordEl||!check||!next)return;
 let current=-1,solved=false;
 function newPuzzle(){let n;do{n=Math.floor(Math.random()*puzzles.length)}while(n===current&&puzzles.length>1);current=n;solved=false;wordEl.textContent=puzzles[n].scramble;hintEl.textContent=puzzles[n].hint;guess.value="";guess.disabled=false;feedback.textContent="";check.disabled=false;}
 function submit(){if(solved)return;const answer=guess.value.trim().toUpperCase().replace(/\s+/g,"");if(!answer){feedback.textContent="Type your guess first.";return;}if(answer===puzzles[current].word){solved=true;feedback.textContent="You got it! That's "+puzzles[current].word+". ✨";guess.disabled=true;check.disabled=true;}else feedback.textContent="Not quite. Try again — you've got this!";}
 check.addEventListener("click",submit);guess.addEventListener("keydown",e=>{if(e.key==="Enter")submit()});next.addEventListener("click",newPuzzle);newPuzzle();
})();



/* SOLVÉRA PLAY — rotating daily trivia, character clues and private debate notes */
(()=>{
 const $=s=>document.querySelector(s),day=()=>new Date().toLocaleDateString("en-CA");
 const trivia=[
  {q:"What do we call the person telling a story?",o:["Narrator","Illustrator","Publisher","Editor"],a:0,why:"The narrator is the voice that tells the story."},
  {q:"Which word means a hint about what may happen later?",o:["Flashback","Foreshadowing","Dialogue","Setting"],a:1,why:"Foreshadowing plants clues about future events."},
  {q:"What is a story's setting?",o:["Its main problem","The final chapter","Where and when it happens","The book cover"],a:2,why:"Setting tells us the time and place of a story."},
  {q:"What do we call the main character?",o:["Protagonist","Antagonist","Cameo","Narrator"],a:0,why:"The protagonist is the central character."},
  {q:"A story told using I and me is often in which point of view?",o:["Third person","First person","Second person","Omniscient only"],a:1,why:"First-person narration uses I, me and my."},
  {q:"What is a cliffhanger designed to do?",o:["Explain every mystery","Introduce the author","Leave you eager to know what happens next","End the book quietly"],a:2,why:"A cliffhanger leaves an unresolved moment to keep you curious."},
  {q:"What is a collection of poems called?",o:["Anthology","Trilogy","Biography","Serial"],a:0,why:"An anthology is a collection of literary works."}
 ];
 const characters=[
  {name:"The Secret Keeper",clues:["I know the truth, but telling it could destroy my closest friendship.","I keep a tiny silver key hidden inside a book.","Everyone thinks I'm quiet. Nobody knows what I heard."]},
  {name:"The Reluctant Hero",clues:["I never asked to save anybody.","I would rather stay home, but trouble keeps finding me.","When everyone runs, I turn back."]},
  {name:"The Mastermind",clues:["I notice the detail everyone else misses.","I usually have a backup plan for my backup plan.","The mystery is more fun when people underestimate me."]},
  {name:"The Chaotic Best Friend",clues:["My advice is questionable, but my loyalty is not.","I make jokes at the worst possible moment.","If you need help hiding a disastrous haircut, call me."]},
  {name:"The Hidden Villain",clues:["I am always helpful when people are watching.","I know everyone's weakness.","The clues were there, but you trusted my smile."]}
 ];
 const debates=[
  "Can a book have a perfect ending if your favourite character doesn't get a happy one?",
  "Would you rather read a brilliant book with a slow beginning or an average book that hooks you instantly?",
  "Is it ever okay for a main character to keep a huge secret from their best friend?",
  "Should authors explain every mystery, or is a little ambiguity better?",
  "Can a villain be more interesting than the hero?",
  "Would you read a 900-page book if everyone promised the ending was worth it?",
  "Do you prefer a plot twist you never saw coming or one you can spot on a reread?"
 ];
 const dayIndex=()=>Math.floor(new Date(new Date().toLocaleDateString("en-CA")).getTime()/86400000);
 const daily=trivia[dayIndex()%trivia.length],q=$("#triviaQuestion"),opts=$("#triviaOptions"),fb=$("#triviaFeedback");
 if(q&&opts){
  q.textContent=daily.q;$("#triviaDay").textContent="DAILY QUESTION · "+day();
  const key="solvera-trivia-"+day(),saved=localStorage.getItem(key);
  opts.innerHTML=daily.o.map((o,i)=>'<button type="button" data-trivia="'+i+'" '+(saved!==null?'disabled':'')+'>'+o+'</button>').join("");
  if(saved!==null)fb.textContent=Number(saved)===daily.a?"Correct! "+daily.why:"Today's answer: "+daily.o[daily.a]+". "+daily.why;
  opts.querySelectorAll("[data-trivia]").forEach(b=>b.addEventListener("click",()=>{
   if(localStorage.getItem(key)!==null)return;const choice=Number(b.dataset.trivia);localStorage.setItem(key,String(choice));
   opts.querySelectorAll("button").forEach(x=>x.disabled=true);
   fb.textContent=choice===daily.a?"You got it! "+daily.why:"Not this time. The answer is "+daily.o[daily.a]+". "+daily.why;
   if(choice===daily.a)window.solveraAwardXP?.(10,"Daily book trivia");
  }));
 }
 let characterIndex=dayIndex()%characters.length,clueIndex=0;
 function renderCharacter(){const c=characters[characterIndex];$("#characterClue").textContent=c.clues[clueIndex];$("#characterOptions").innerHTML=characters.map((x,i)=>'<button type="button" data-character="'+i+'">'+x.name+'</button>').join("");$("#characterFeedback").textContent="CLUE "+(clueIndex+1)+" OF "+c.clues.length;$("#characterOptions").querySelectorAll("button").forEach(b=>b.addEventListener("click",()=>{const guess=Number(b.dataset.character);if(guess===characterIndex){$("#characterFeedback").textContent="Exactly! You read between the lines. ✨";$("#characterOptions").querySelectorAll("button").forEach(x=>x.disabled=true);const key="solvera-character-"+day()+"-"+characterIndex;if(!localStorage.getItem(key)){localStorage.setItem(key,"1");window.solveraAwardXP?.(10,"Character guessing");}}else if(clueIndex<c.clues.length-1){clueIndex++;$("#characterFeedback").textContent="Not quite. Here's another clue…";$("#characterClue").textContent=c.clues[clueIndex];}else $("#characterFeedback").textContent="The answer was "+c.name+". Try another one!";}));}
 if($("#characterClue"))renderCharacter();
 $("#nextCharacter")?.addEventListener("click",()=>{characterIndex=(characterIndex+1)%characters.length;clueIndex=0;renderCharacter();});
 const debate=$("#debatePrompt"),thought=$("#debateThought"),debateKey="solvera-debate-"+day();
 if(debate){debate.textContent=debates[dayIndex()%debates.length];const old=localStorage.getItem(debateKey);if(old){try{thought.value=JSON.parse(old).thought||"";$("#debateFeedback").textContent="Your take is saved on this device.";}catch{}}}
 let stance="";
 $("#debateAgree")?.addEventListener("click",()=>{stance="I agree";$("#debateFeedback").textContent="You've picked a side. Now tell us why!";});
 $("#debateDisagree")?.addEventListener("click",()=>{stance="Absolutely not";$("#debateFeedback").textContent="A strong opposing view! Make your case.";});
 $("#saveDebate")?.addEventListener("click",()=>{const value=thought?.value.trim();if(!value){$("#debateFeedback").textContent="Add a thought before saving.";return;}localStorage.setItem(debateKey,JSON.stringify({stance,thought:value}));$("#debateFeedback").textContent="Saved privately on this device. Your take isn't posted publicly. 💜";});
})();

/* SOLVÉRA Passport — local reader XP, daily check-ins and earned badges */
(()=>{
 const KEY="solvera-passport-v1";
 const today=()=>new Date().toLocaleDateString("en-CA");
 const read=()=>{try{return JSON.parse(localStorage.getItem(KEY))||{xp:0,streak:0,lastDay:"",activities:0,earned:[],history:[]}}catch{return {xp:0,streak:0,lastDay:"",activities:0,earned:[],history:[]}}};
 let state=read();
 const levels=[{name:"Curious Beginner",min:0},{name:"Page Explorer",min:100},{name:"Story Seeker",min:250},{name:"Plot Enthusiast",min:500},{name:"SOLVÉRA Regular",min:900},{name:"Legend in the Library",min:1500}];
 const badgeInfo=[["first","✦ First steps","Earn your first 25 XP"],["word","✍ Word wizard","Solve a word scramble"],["streak","🔥 Three-day spark","Check in three days in a row"],["explorer","🧭 Curious explorer","Complete three activities"]];
 const $=s=>document.querySelector(s);
 function save(){localStorage.setItem(KEY,JSON.stringify(state));render();window.solveraSyncPassport?.();}
 function award(points,activity){state.xp+=points;state.activities++;state.history.push({day:today(),activity});state.history=state.history.slice(-30);if(state.xp>=25&&!state.earned.includes("first"))state.earned.push("first");if(state.activities>=3&&!state.earned.includes("explorer"))state.earned.push("explorer");save();}
 window.solveraAwardXP=(points,activity)=>award(points,activity||"A little adventure");
 function render(){
  const level=[...levels].reverse().find(x=>state.xp>=x.min)||levels[0],idx=levels.indexOf(level),next=levels[idx+1],floor=level.min,ceiling=next?.min||level.min+500,progress=next?Math.max(0,Math.min(100,(state.xp-floor)/(ceiling-floor)*100)):100;
  if($("#passportLevel"))$("#passportLevel").textContent=level.name;
  if($("#passportNext"))$("#passportNext").textContent=next?(next.min-state.xp)+" XP until "+next.name:"You've reached the top tier. Icon behaviour.";
  if($("#passportXP"))$("#passportXP").textContent=state.xp+" XP";
  if($("#passportProgressLabel"))$("#passportProgressLabel").textContent=next?(state.xp-floor)+" / "+(ceiling-floor)+" XP to next level":"MAX LEVEL";
  if($("#passportProgress"))$("#passportProgress").style.width=progress+"%";
  if($("#passportStreak"))$("#passportStreak").textContent=state.streak;
  if($("#passportBadges"))$("#passportBadges").textContent=state.earned.length;
  if($("#passportActivities"))$("#passportActivities").textContent=state.activities;
  if($("#passportBadgeShelf"))$("#passportBadgeShelf").innerHTML=badgeInfo.map(([id,label,desc])=>state.earned.includes(id)?"<span class='badge-earned' title='"+desc+"'>"+label+"</span>":"<span class='badge-locked' title='"+desc+"'>"+label+" · locked</span>").join("");
  const claimed=state.lastDay===today(),button=$("#dailyCheckin");if(button){button.disabled=claimed;button.textContent=claimed?"Collected ✓":"Claim 10 XP ↗";}
  if($("#checkinMessage"))$("#checkinMessage").textContent=claimed?"You've checked in today. Come back tomorrow to keep your streak going.":"Pop in today and collect 10 XP.";
 }
 $("#dailyCheckin")?.addEventListener("click",()=>{
  if(state.lastDay===today())return;
  const yesterday=new Date();yesterday.setDate(yesterday.getDate()-1);const y=yesterday.toLocaleDateString("en-CA");
  state.streak=state.lastDay===y?state.streak+1:1;state.lastDay=today();state.xp+=10;state.activities++;
  if(state.streak>=3&&!state.earned.includes("streak"))state.earned.push("streak");
  if(state.xp>=25&&!state.earned.includes("first"))state.earned.push("first");
  if(state.activities>=3&&!state.earned.includes("explorer"))state.earned.push("explorer");
  state.history.push({day:today(),activity:"Daily check-in"});state.history=state.history.slice(-30);save();
 });
 document.addEventListener("click",e=>{
  if(e.target.closest("#completeChallenge")&&!e.target.closest("#completeChallenge").disabled){
   const k="solvera-passport-challenge-"+today();if(!localStorage.getItem(k)){localStorage.setItem(k,"1");award(15,"Daily reading challenge");}
  }
  if(e.target.closest("#checkWord")){
   setTimeout(()=>{const f=$("#wordFeedback");if(f?.textContent.startsWith("You got it")){const answer=$("#scrambledWord")?.textContent||"word";const k="solvera-passport-word-"+today()+"-"+answer;if(!localStorage.getItem(k)){localStorage.setItem(k,"1");if(!state.earned.includes("word"))state.earned.push("word");award(10,"Word scramble");}}},0);
  }
  if(e.target.closest("#fateChoices [data-ending]")){const k="solvera-passport-fate-"+today();if(!localStorage.getItem(k)){localStorage.setItem(k,"1");award(10,"Choose Your Fate");}}
 });
 $("#quizArea")?.addEventListener("click",e=>{if(e.target.closest("#retryQuiz"))return;setTimeout(()=>{const result=$("#quizArea")?.querySelector("strong");if(result&&!$("#quizArea")?.querySelector("[data-answer]")){const k="solvera-passport-quiz-"+today();if(!localStorage.getItem(k)){localStorage.setItem(k,"1");award(10,"Personality quiz");}}},0);});
 render();
})();


/* SOLVÉRA Passport cloud sync: private per-account progress across devices */
(()=>{
 const KEY="solvera-passport-v1",client=window.solveraSupabase;
 if(!client)return;
 const read=()=>{try{return JSON.parse(localStorage.getItem(KEY))||{xp:0,streak:0,lastDay:"",activities:0,earned:[],history:[]};}catch{return {xp:0,streak:0,lastDay:"",activities:0,earned:[],history:[]};}};
 const paint=s=>{
  const levels=[["Curious Beginner",0],["Page Explorer",100],["Story Seeker",250],["Plot Enthusiast",500],["SOLVÉRA Regular",900],["Legend in the Library",1500]];
  const idx=Math.max(0,levels.findLastIndex(x=>s.xp>=x[1])),level=levels[idx],next=levels[idx+1];
  const put=(id,v)=>{const e=document.getElementById(id);if(e)e.textContent=v;};
  put("passportLevel",level[0]);put("passportXP",s.xp+" XP");put("passportStreak",s.streak);put("passportActivities",s.activities);put("passportBadges",s.earned.length);
  put("passportNext",next?(next[1]-s.xp)+" XP until "+next[0]:"You've reached the top tier. Icon behaviour.");
  put("passportProgressLabel",next?(s.xp-level[1])+" / "+(next[1]-level[1])+" XP to next level":"MAX LEVEL");
  const bar=document.getElementById("passportProgress");if(bar)bar.style.width=(next?Math.max(0,Math.min(100,(s.xp-level[1])/(next[1]-level[1])*100)):100)+"%";
  const check=document.getElementById("dailyCheckin");if(check){const done=s.lastDay===new Date().toLocaleDateString("en-CA");check.disabled=done;check.textContent=done?"Collected ✓":"Claim 10 XP ↗";}
  const shelf=document.getElementById("passportBadgeShelf");if(shelf){const defs=[["first","✦ First steps"],["word","✍ Word wizard"],["streak","🔥 Three-day spark"],["explorer","🧭 Curious explorer"]];shelf.innerHTML=defs.map(([id,label])=>s.earned.includes(id)?"<span class='badge-earned'>"+label+"</span>":"<span class='badge-locked'>"+label+" · locked</span>").join("");}
 };
 let syncing=false;
 async function sync(){
  if(syncing)return;syncing=true;
  try{
   const {data:{user}}=await client.auth.getUser();if(!user)return;
   let local=read();
   const {data:cloud,error}=await client.from("reader_game_progress").select("xp,streak,last_checkin,activities,earned_badges").eq("user_id",user.id).maybeSingle();
   if(error)throw error;
   if(cloud){
    const cloudDay=cloud.last_checkin||"",localDay=local.lastDay||"";
    local.xp=Math.max(local.xp||0,cloud.xp||0);
    local.activities=Math.max(local.activities||0,cloud.activities||0);
    local.earned=[...new Set([...(local.earned||[]),...(cloud.earned_badges||[])])];
    if(cloudDay>localDay){local.lastDay=cloudDay;local.streak=cloud.streak||0;}
    else if(localDay>cloudDay){/* keep the newer local check-in */}
    else local.streak=Math.max(local.streak||0,cloud.streak||0);
   }
   localStorage.setItem(KEY,JSON.stringify(local));paint(local);
   const payload={user_id:user.id,xp:local.xp||0,streak:local.streak||0,last_checkin:local.lastDay||null,activities:local.activities||0,earned_badges:local.earned||[],updated_at:new Date().toISOString()};
   const {error:saveError}=await client.from("reader_game_progress").upsert(payload,{onConflict:"user_id"});
   if(saveError)throw saveError;
  }catch(error){console.warn("SOLVÉRA passport sync:",error.message||error);}
  finally{syncing=false;}
 }
 window.solveraSyncPassport=sync;
 window.addEventListener("solvera-auth-changed",sync);
 document.addEventListener("visibilitychange",()=>{if(!document.hidden)sync();});
 sync();
})();


/* MIDNIGHT ROOM — account-authenticated submissions, pseudonymous public display, user reporting */
(()=>{
 const client=window.solveraSupabase;if(!client)return;
 const $=s=>document.querySelector(s),escapeHTML=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
 const feed=$("#midnightFeed"),form=$("#midnightForm");if(!feed||!form)return;
 const notice=(msg)=>{const e=$("#midnightNotice");if(e)e.textContent=msg;};
 const load=async()=>{
  feed.innerHTML='<p class="midnight-empty">A little moonlight, please…</p>';
  const {data:{user}}=await client.auth.getUser();
  if(!user){feed.innerHTML='<p class="midnight-empty">The room is quiet. Sign in to join the conversation. 💜</p>';notice("Sign in to submit a thought. Your public post will use a room nickname.");return;}
  const {data,error}=await client.from("midnight_posts").select("id,topic,body,created_at").eq("status","published").order("created_at",{ascending:false}).limit(40);
  if(error){feed.innerHTML='<p class="midnight-empty">The room is taking a little break. Please refresh shortly.</p>';console.warn("Midnight Room:",error.message);return;}
  if(!data?.length){feed.innerHTML='<p class="midnight-empty">Nothing on the wall just yet. Leave the first little thought. ☾</p>';return;}
  feed.innerHTML=data.map((p,i)=>'<article class="midnight-post" data-midnight-post="'+p.id+'"><div class="midnight-post-meta"><span class="midnight-avatar">☾</span><div><b>Room voice '+String(data.length-i).padStart(2,"0")+'</b><small>'+escapeHTML(p.topic)+' · '+new Date(p.created_at).toLocaleDateString()+'</small></div><button class="midnight-report" type="button" data-midnight-report="'+p.id+'">Report</button></div><p>'+escapeHTML(p.body)+'</p></article>').join("");
  feed.querySelectorAll("[data-midnight-report]").forEach(b=>b.addEventListener("click",async()=>{
   const reason=prompt("Why are you reporting this post? Type: harassment, hate, sexual content, spam, or other.");
   if(!reason)return;
   const map={"harassment":"Harassment or bullying","hate":"Hate or discrimination","sexual":"Sexual or graphic content","spam":"Spam or scam","other":"Other safety concern"};
   const normalized=map[reason.trim().toLowerCase()];
   if(!normalized){notice("Please use harassment, hate, sexual content, spam or other.");return;}
   const {error}=await client.from("midnight_reports").insert({post_id:b.dataset.midnightReport,reporter_id:user.id,reason:normalized});
   notice(error?(error.code==="23505"?"You've already reported this post.":"Couldn't submit the report. Please try again."):"Report received. Thank you for helping keep the room safe.");
  }));
 };
 $("#midnightBody")?.addEventListener("input",e=>{ $("#midnightCount").textContent=e.target.value.length;});
 form.addEventListener("submit",async e=>{
  e.preventDefault();const {data:{user}}=await client.auth.getUser();
  if(!user){notice("Please sign in before submitting a thought.");return;}
  const body=$("#midnightBody").value.trim(),topic=$("#midnightTopic").value,button=$("#midnightSubmit");
  if(body.length<3){notice("Write at least three characters first.");return;}
  button.disabled=true;button.textContent="Sending…";
  const {error}=await client.from("midnight_posts").insert({author_id:user.id,topic,body});
  button.disabled=false;button.textContent="Send to the Room ↗";
  if(error){notice(error.message||"Your thought couldn't be sent. Try again.");return;}
  form.reset();$("#midnightCount").textContent="0";notice("Your thought has been sent for review. It will appear after approval. ☾");await load();
 });
 $("#midnightRefresh")?.addEventListener("click",load);
 window.addEventListener("solvera-auth-changed",load);
 load();
})();

/* SOLVÉRA MONTHLY READER SPOTLIGHT — only public profiles, challenge points only */
(()=>{
 const client=window.solveraSupabase,root=document.getElementById("monthlyReaderSpotlight");
 if(!client||!root)return;
 const escapeHTML=value=>String(value??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
 const monthLabel=new Intl.DateTimeFormat("en",{month:"long",year:"numeric",timeZone:"Africa/Lagos"}).format(new Date());
 const render=rows=>{
  if(!rows?.length){root.innerHTML='<div class="monthly-winner-empty"><span>💜</span><h3>The spotlight is waiting.</h3><p>Play this month’s Daily Playground challenges. Your name could be here next!</p></div>';return;}
  const winner=rows[0];
  root.innerHTML='<div class="monthly-winner-main"><div class="monthly-crown">👑</div><div class="monthly-avatar-ring"><span>'+escapeHTML(winner.avatar_emoji||"💜")+'</span></div><p class="eyebrow">THIS MONTH’S READER OF THE MONTH</p><h3>'+escapeHTML(winner.display_name||"SOLVÉRA reader")+'</h3><p class="monthly-username">'+(winner.username?'@'+escapeHTML(winner.username):'A SOLVÉRA reader')+'</p><div class="monthly-points">'+Number(winner.points)+' <small>PLAYGROUND POINTS</small></div><span class="monthly-month-label">'+escapeHTML(monthLabel)+'</span></div><div class="monthly-runner-ups"><p class="eyebrow">ALSO SHINING THIS MONTH</p>'+rows.slice(1).map((row,i)=>'<div class="monthly-runner-row"><span>'+(i===0?'🥈':'🥉')+'</span><span class="monthly-runner-avatar">'+escapeHTML(row.avatar_emoji||"💜")+'</span><b>'+escapeHTML(row.display_name||"SOLVÉRA reader")+'</b><strong>'+Number(row.points)+' pts</strong></div>').join("")+'</div>';
 };
 const load=async()=>{
  root.innerHTML='<div class="monthly-winner-loading"><span>👑</span><p>Finding this month’s shining readers…</p></div>';
  const {data,error}=await client.rpc("get_monthly_reader_spotlight");
  if(error){root.innerHTML='<div class="monthly-winner-empty"><span>✨</span><h3>The spotlight is taking a little break.</h3><p>Please check back soon.</p></div>';console.warn("Monthly reader spotlight:",error.message);return;}
  render(data||[]);
 };
 load();
 window.addEventListener("solvera-auth-changed",load);
 document.addEventListener("visibilitychange",()=>{if(!document.hidden)load();});
})();

/* SOLVÉRA HALL OF FAME ARCHIVE — reads only the public awards table */
(()=>{
 const client=window.solveraSupabase,root=document.getElementById("hallOfFameArchive");
 if(!client||!root)return;
 const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
 const monthName=value=>new Intl.DateTimeFormat("en",{month:"long",year:"numeric",timeZone:"Africa/Lagos"}).format(new Date(value+"T12:00:00+01:00"));
 const load=async()=>{
  const {data,error}=await client.from("reader_hall_of_fame").select("month_start,award_rank,display_name,username,avatar_emoji,points").order("month_start",{ascending:false}).order("award_rank",{ascending:true}).limit(60);
  if(error){root.innerHTML='<div class="hall-empty"><span>✨</span><h3>The archive is resting.</h3><p>Please check back soon.</p></div>';console.warn("Hall of Fame:",error.message);return;}
  if(!data?.length){root.innerHTML='<div class="hall-empty"><span>🏛️</span><h3>Our first chapter is waiting.</h3><p>At the end of the month, our first champions will be welcomed here.</p></div>';return;}
  const groups=data.reduce((acc,row)=>{(acc[row.month_start]??=[]).push(row);return acc;},{});
  root.innerHTML=Object.entries(groups).map(([month,rows])=>'<article class="hall-month"><div class="hall-month-heading"><span class="eyebrow">'+esc(monthName(month))+'</span><span class="hall-month-line"></span><span class="hall-month-count">'+rows.length+' HONOUREE'+(rows.length===1?'':'S')+'</span></div><div class="hall-winners">'+rows.map(row=>'<div class="hall-winner hall-rank-'+Number(row.award_rank)+'"><span class="hall-medal">'+(row.award_rank===1?'👑':row.award_rank===2?'🥈':'🥉')+'</span><span class="hall-avatar">'+esc(row.avatar_emoji||'💜')+'</span><div class="hall-person"><b>'+esc(row.display_name||'SOLVÉRA reader')+'</b><small>'+(row.username?'@'+esc(row.username):'SOLVÉRA reader')+'</small></div><strong>'+Number(row.points)+' <small>PTS</small></strong></div>').join("")+'</div></article>').join("");
 };
 load();
 window.addEventListener("solvera-auth-changed",load);
})();

/* SOLVÉRA COMMUNITY AWARDS — private monthly nominations */
(()=>{const client=window.solveraSupabase,form=document.getElementById("communityAwardForm");if(!client||!form)return;const $=id=>document.getElementById(id),notice=$("awardNotice"),button=$("awardSubmit");form.addEventListener("submit",async e=>{e.preventDefault();const {data:{user}}=await client.auth.getUser();if(!user){notice.textContent="Please sign in before sending a nomination.";return;}const username=$("awardUsername").value.trim().replace(/^@/,""),category=$("awardCategory").value,note=$("awardNote").value.trim();if(!username||note.length<10){notice.textContent="Add a username and explain why they deserve it.";return;}button.disabled=true;button.textContent="Sending…";try{const {data:profile,error:lookupError}=await client.from("public_reader_profiles").select("id").eq("username",username).maybeSingle();if(lookupError)throw lookupError;if(!profile){notice.textContent="We couldn't find that username with a public profile. Check the spelling.";return;}const {error}=await client.from("community_award_nominations").insert({nominator_id:user.id,nominee_id:profile.id,category,reason:note});if(error?.code==="23505"){notice.textContent="You've already nominated someone in this category this month.";return;}if(error?.code==="23514"){notice.textContent="You can't nominate yourself. Notes must be 10–300 characters.";return;}if(error)throw error;form.reset();notice.textContent="Nomination received privately. Thank you for celebrating a fellow reader! 💜";}catch(err){console.warn("Community award nomination:",err);notice.textContent="Couldn't send that nomination just now. Please try again.";}finally{button.disabled=false;button.textContent="Send private nomination ↗";}});})();
