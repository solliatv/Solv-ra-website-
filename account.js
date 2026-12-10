const $=s=>document.querySelector(s),sb=()=>window.solveraSupabase,toast=m=>{const t=$("#toast");t.textContent=m;t.classList.add("show");setTimeout(()=>t.classList.remove("show"),3200)},esc=s=>String(s||"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));let user=null;
async function init(){if(!sb())return;const {data}=await sb().auth.getUser();user=data.user;if(!user){$("#savedStories").innerHTML='<p>Please <a href="index.html#join">sign in</a> to see your reader account.</p>';$("#readingProgress").innerHTML="Sign in to sync your reading journey.";return;}const {data:profile}=await sb().from("profiles").select("display_name,bio,username,avatar_emoji,favorite_genres,is_public,share_favorite_genres,share_streak_stats").eq("id",user.id).maybeSingle();const p=profile||{};$("#readerName").textContent=(p.display_name||user.email?.split("@")[0]||"reader")+".";$("#profileName").value=p.display_name||"";$("#profileBio").value=p.bio||"";$("#profileUsername").value=p.username||"";$("#profileAvatar").value=p.avatar_emoji||"💜";$("#avatarPreview").textContent=$("#profileAvatar").value;$("#profilePublic").checked=p.is_public!==false;$("#shareGenres").checked=p.share_favorite_genres!==false;$("#shareStreak").checked=p.share_streak_stats===true;(p.favorite_genres||[]).forEach(g=>{const c=document.querySelector('input[name="genre"][value="'+CSS.escape(g)+'"]');if(c)c.checked=true;});updateProfileLink(p.username);await Promise.all([loadShelf(),loadProgress(),loadBadges(),loadStreak()]);}
function updateProfileLink(username){const el=$("#profileLink");if(!el)return;el.innerHTML=username?'Your public profile: <a href="member.html?u='+encodeURIComponent(username)+'">solvera…/member.html?u/'+esc(username)+'</a>':'Choose a username to create your public profile.';}
async function loadShelf(){const {data,error}=await sb().from("bookmarks").select("story_id,stories(title,slug,genre,synopsis)").eq("user_id",user.id).order("created_at",{ascending:false});$("#savedStories").innerHTML=error?"Could not load your shelf.":(data||[]).map(x=>'<a class="account-item" href="'+(x.stories?.slug==="the-last-human-summer"?"the-last-human-summer.html":"index.html#library")+'"><b>'+esc(x.stories?.title||"Saved story")+'</b><small>'+esc(x.stories?.genre||"SOLVÉRA story")+'</small><span>Open ↗</span></a>').join("")||"<p>Your shelf is empty. Save a story from the library to keep it here.</p>";}
async function loadProgress(){const {data,error}=await sb().from("reading_progress").select("progress_percent,updated_at,stories(title,slug),episodes(title,episode_number)").eq("user_id",user.id).order("updated_at",{ascending:false});$("#readingProgress").innerHTML=error?"Could not load reading progress.":(data||[]).map(x=>'<a class="account-item" href="'+(x.stories?.slug==="the-last-human-summer"?"the-last-human-summer.html":"index.html#library")+'"><b>'+esc(x.stories?.title||"Story")+'</b><small>'+esc(x.episodes?.title||"Reading started")+' · '+(x.progress_percent||0)+'% complete</small><span>Continue ↗</span></a>').join("")||"<p>Your reading journey starts with the first chapter.</p>";}
$("#profileAvatar").addEventListener("change",e=>$("#avatarPreview").textContent=e.target.value);
$("#profileUsername").addEventListener("input",e=>{e.target.value=e.target.value.toLowerCase().replace(/[^a-z0-9_]/g,"").slice(0,20);});
$("#saveProfile").onclick=async()=>{if(!user)return;const username=$("#profileUsername").value.trim();if(username.length<3){toast("Your username needs at least 3 characters.");return;}const genres=[...document.querySelectorAll('input[name="genre"]:checked')].map(x=>x.value);const payload={id:user.id,display_name:$("#profileName").value.trim()||"SOLVÉRA reader",bio:$("#profileBio").value.trim(),username,avatar_emoji:$("#profileAvatar").value,favorite_genres:genres,is_public:$("#profilePublic").checked,share_favorite_genres:$("#shareGenres").checked,share_streak_stats:$("#shareStreak").checked};const button=$("#saveProfile");button.disabled=true;button.textContent="Saving…";const {error}=await sb().from("profiles").upsert(payload,{onConflict:"id"});button.disabled=false;button.textContent="Save profile ↗";if(error){toast(error.code==="23505"?"That username is already taken. Try another one.":error.message);return;}$("#readerName").textContent=payload.display_name+".";updateProfileLink(username);toast("Your SOLVÉRA profile is saved!");};


async function loadStreak(){
 const current=$("#currentStreak"),best=$("#longestStreak"),status=$("#streakStatus"),week=$("#streakWeek"),note=$("#streakNote");
 if(!current)return;
 const [{data:streak,error:streakError},{data:days,error:daysError}]=await Promise.all([
  sb().from("reader_streaks").select("current_streak,longest_streak,last_read_date").eq("user_id",user.id).maybeSingle(),
  sb().from("reader_streak_days").select("read_date").eq("user_id",user.id).order("read_date",{ascending:false}).limit(35)
 ]);
 if(streakError||daysError){note.textContent="Your streak could not load just now. Please refresh to try again.";week.textContent="Weekly activity unavailable.";return;}
 const n=streak||{current_streak:0,longest_streak:0,last_read_date:null};
 current.textContent=n.current_streak||0;best.textContent=n.longest_streak||0;
 const fmt=d=>{const x=new Date(d+"T12:00:00");return x.toLocaleDateString(undefined,{weekday:"short"}).slice(0,2);};
 const now=new Date(),today=new Date(now.getFullYear(),now.getMonth(),now.getDate());
 const weekday=today.getDay(),mondayOffset=(weekday+6)%7;
 const monday=new Date(today);monday.setDate(today.getDate()-mondayOffset);
 const dates=Array.from({length:7},(_,i)=>{const d=new Date(monday);d.setDate(monday.getDate()+i);return d;});
 const active=new Set((days||[]).map(x=>x.read_date));
 const localISO=d=>d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");
 week.innerHTML=dates.map(d=>{const iso=localISO(d),done=active.has(iso),isToday=iso===localISO(today);return '<div class="streak-day '+(done?'is-done ':'')+(isToday?'is-today':'')+'"><span>'+fmt(iso)+'</span><b>'+(done?'✓':'·')+'</b></div>';}).join("");
 const todayISO=localISO(today),yesterday=new Date(today);yesterday.setDate(today.getDate()-1);
 const last=n.last_read_date;
 const readToday=last===todayISO;
 const activeNow=readToday||last===localISO(yesterday);
 status.textContent=readToday?"Lit ✓":activeNow?"Keep it up":"Ready";
 note.textContent=readToday?"You showed up today. Your streak is safe — see you tomorrow.":activeNow?"Your streak is waiting for today's reading session. A little reading keeps it going.":(n.current_streak>0?"A fresh day, a fresh chance. Start a new streak whenever you're ready.":"Read a little today to light your first flame. No pressure — every story starts somewhere.");
}


function celebrateStreakMilestone(streak){
 const rewards={7:{title:"One Week Wonder!",icon:"🔥",message:"Seven days of showing up for your stories. Your first streak milestone is yours!"},30:{title:"Thirty-Day Glow!",icon:"✨",message:"Thirty days of reading consistency. That is a whole month of making space for stories."},100:{title:"Century Reader!",icon:"👑",message:"One hundred days! Your dedication deserves a crown. Welcome to the Century Readers."}};
 const reward=rewards[streak];if(!reward||!user)return;
 const key="solvera-streak-celebrated:"+user.id+":"+streak;
 try{if(localStorage.getItem(key))return;localStorage.setItem(key,"yes");}catch(e){}
 const overlay=document.createElement("div");overlay.className="streak-celebration-overlay";overlay.setAttribute("role","dialog");overlay.setAttribute("aria-modal","true");overlay.setAttribute("aria-label","Reading streak milestone");
 overlay.innerHTML='<div class="streak-celebration-card"><div class="streak-confetti" aria-hidden="true"><i>✦</i><i>✧</i><i>✦</i><i>✧</i><i>✦</i><i>✧</i><i>✦</i><i>✧</i></div><div class="streak-celebration-icon">'+reward.icon+'</div><p class="eyebrow">SOLVÉRA STREAK CLUB</p><h2>'+reward.title+'</h2><p>'+reward.message+'</p><div class="streak-celebration-days">'+streak+' DAYS STRONG</div><button type="button" class="streak-celebration-close">Keep glowing ✨</button></div>';
 document.body.appendChild(overlay);
 const close=()=>{overlay.classList.add("is-closing");setTimeout(()=>overlay.remove(),220);};
 overlay.querySelector("button").addEventListener("click",close);overlay.addEventListener("click",e=>{if(e.target===overlay)close();});
 const onKey=e=>{if(e.key==="Escape"){close();document.removeEventListener("keydown",onKey);}};document.addEventListener("keydown",onKey);
 if(readToday)celebrateStreakMilestone(n.current_streak);
}

async function loadBadges(){
 const target=$("#readerBadges"),count=$("#badgeCount");
 if(!target)return;
 const [{data:catalog,error:catalogError},{data:earned,error:earnedError}]=await Promise.all([
  sb().from("reader_badge_catalog").select("badge_key,title,description,icon,sort_order").order("sort_order"),
  sb().from("reader_badges").select("badge_key,earned_at").eq("user_id",user.id)
 ]);
 if(catalogError||earnedError){target.innerHTML='<p class="badge-loading">Your badge collection could not load just now. Please refresh to try again.</p>';return;}
 const owned=new Map((earned||[]).map(b=>[b.badge_key,b]));
 count.textContent=(earned||[]).length+" of "+(catalog||[]).length+" earned";
 target.innerHTML=(catalog||[]).map(b=>{
  const award=owned.get(b.badge_key),date=award?new Date(award.earned_at).toLocaleDateString(undefined,{day:"numeric",month:"short",year:"numeric"}):"Not earned yet";
  return '<article class="reader-badge '+(award?'is-earned':'is-locked')+'"><div class="reader-badge-icon">'+esc(b.icon)+'</div><div class="reader-badge-copy"><strong>'+esc(b.title)+'</strong><p>'+esc(b.description)+'</p><small>'+(award?'✦ Earned '+esc(date):'✧ Still to unlock')+'</small></div><span class="reader-badge-state">'+(award?'✓':'✧')+'</span></article>';
 }).join("")||'<p class="badge-loading">New badges are on their way.</p>';
}

$("#signOut").onclick=async()=>{await sb().auth.signOut();location.href="index.html";};init();