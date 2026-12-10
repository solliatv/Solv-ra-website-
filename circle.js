const $=s=>document.querySelector(s),sb=()=>window.solveraSupabase;const toast=m=>{const t=$("#toast");t.textContent=m;t.classList.add("show");setTimeout(()=>t.classList.remove("show"),3200)};
const groupsFallback=[["The Midnight Readers","Late-night chapter discussions and cosy reading check-ins.","Slow reading"],["Plot Twist Detectives","Mystery clues, suspicious characters and wild theories.","Mystery club"],["Soft Pages Society","Romance, literary fiction and stories that linger.","Slow reading"]];
let posts=[],groups=[],currentUser=null,activeId=null;
function esc(s=""){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
async function getUser(){const {data}=await sb().auth.getUser();currentUser=data.user;return currentUser;}
async function loadGroups(){const {data,error}=await sb().from("reading_groups").select("id,name,description,topic").eq("is_public",true).order("name");groups=error||!data?.length?groupsFallback:data;const {data:members}=currentUser?await sb().from("reading_group_members").select("group_id").eq("user_id",currentUser.id):{data:[]};const joined=new Set((members||[]).map(x=>x.group_id));$("#readingGroups").innerHTML=groups.map((g,i)=>`<div class="group-row"><span>${esc(g.topic||"READING CLUB")}</span><b>${esc(g.name)}</b><p>${esc(g.description)}</p><button data-group="${g.id||i}">${joined.has(g.id)?"Joined ✓":"Join circle +"}</button></div>`).join("");$("#readingGroups").querySelectorAll("button").forEach((b,i)=>b.onclick=()=>joinGroup(groups[i]));}
async function joinGroup(g){if(!currentUser){toast("Sign in from the homepage to join a reading circle.");return;}const {data:existing}=await sb().from("reading_group_members").select("group_id").eq("group_id",g.id).eq("user_id",currentUser.id).maybeSingle();let result;if(existing)result=await sb().from("reading_group_members").delete().eq("group_id",g.id).eq("user_id",currentUser.id);else result=await sb().from("reading_group_members").insert({group_id:g.id,user_id:currentUser.id});if(result.error){toast(result.error.message);return;}await loadGroups();toast(existing?"You left the reading circle.":"You're in! Welcome to the circle.");}
async function loadPosts(){const {data,error}=await sb().from("discussions").select("id,title,body,spoiler_level,created_at,story_id,author_id,profiles(display_name),stories(title,slug),comments(id)").eq("visibility","public").order("created_at",{ascending:false}).limit(60);if(error){$("#threadFeed").innerHTML='<p class="empty">The discussion room could not load right now. Please refresh in a moment.</p>';return;}posts=data||[];render();}

/* SOLVERA ACTIVITY LOUNGE — explicit, privacy-aware sharing */
let activityFilter="all", followedAuthors=new Set();
async function loadActivity(){
 const root=$("#activityFeed");if(!root)return;
 if(!currentUser){root.innerHTML='<div class="activity-empty"><b>Your reading corner is waiting 💜</b><p>Sign in to see community conversations and recommendations.</p><a class="text-button" href="index.html#join">Join SOLVÉRA ↗</a></div>';return;}
 const {data:follows}=await sb().from("writer_follows").select("writer_id").eq("follower_id",currentUser.id);
 followedAuthors=new Set((follows||[]).map(x=>x.writer_id));
 let query=sb().from("discussions").select("id,title,body,post_type,visibility,spoiler_level,created_at,author_id,profiles(display_name,username,avatar_emoji),stories(title),comments(id),discussion_reactions(user_id)").order("created_at",{ascending:false}).limit(80);
 if(activityFilter==="following"){
  const ids=[...followedAuthors];
  if(!ids.length){root.innerHTML='<div class="activity-empty"><b>Your Following feed is quiet.</b><p>Discover readers on the right and follow people whose taste you love.</p></div>';return;}
  query=query.in("author_id",ids);
 }else if(activityFilter==="questions")query=query.eq("post_type","question");
 else if(activityFilter==="recommendations")query=query.eq("post_type","recommendation");
 const {data,error}=await query;
 if(error){root.innerHTML='<p class="side-copy">The feed could not load. Please try again.</p>';return;}
 const rows=(data||[]).filter(p=>p.visibility!=="private"||p.author_id===currentUser.id);
 if(!rows.length){root.innerHTML='<div class="activity-empty"><b>It’s a little quiet here.</b><p>Start a conversation, ask a question or recommend a story.</p></div>';return;}
 root.innerHTML=rows.map(p=>{
  const person=p.profiles||{},mine=(p.discussion_reactions||[]).some(x=>x.user_id===currentUser.id);
  const typeLabels={discussion:"THE CONVERSATION",question:"COMMUNITY QUESTION",recommendation:"STORY RECOMMENDATION",reading_update:"READING UPDATE",review:"MINI REVIEW"};
  const body=p.spoiler_level==="contains_spoilers"?'<details class="activity-spoiler"><summary>⚠ Spoilers — tap to reveal</summary><p>'+esc(p.body)+'</p></details>':'<p class="activity-body">'+esc(p.body)+'</p>';
  return '<article class="activity-post"><div class="activity-author"><span class="activity-avatar">'+esc(person.avatar_emoji||"💜")+'</span><div><b>'+esc(person.display_name||"SOLVÉRA reader")+'</b><small>@'+esc(person.username||"reader")+' · '+new Date(p.created_at).toLocaleDateString()+'</small></div><span class="activity-kind">'+(typeLabels[p.post_type]||typeLabels.discussion)+'</span></div><h3>'+esc(p.title)+'</h3><div class="activity-context">'+esc(p.stories?.title||"THE SOLVÉRA CIRCLE")+'</div>'+body+'<div class="activity-actions"><button data-activity-like="'+p.id+'" class="'+(mine?"is-liked":"")+'">'+(mine?"♥ Appreciated":"♡ Appreciate")+' · '+(p.discussion_reactions||[]).length+'</button><button data-activity-reply="'+p.id+'">◌ '+(p.comments||[]).length+' replies</button><button data-activity-report="'+p.id+'">Report</button></div><div class="activity-replies" id="activity-replies-'+p.id+'" hidden><div class="activity-reply-list"></div><textarea maxlength="700" placeholder="Add something kind or thoughtful…"></textarea><button class="button" data-activity-send="'+p.id+'">Reply ↗</button></div></article>';
 }).join("");
 root.querySelectorAll("[data-activity-like]").forEach(b=>b.onclick=async()=>{await react(b.dataset.activityLike);await loadActivity();});
 root.querySelectorAll("[data-activity-reply]").forEach(b=>b.onclick=async()=>{const box=$("#activity-replies-"+b.dataset.activityReply);box.hidden=!box.hidden;if(!box.hidden){const {data}=await sb().from("comments").select("id,body,created_at,profiles(display_name)").eq("discussion_id",b.dataset.activityReply).order("created_at");box.querySelector(".activity-reply-list").innerHTML=(data||[]).map(c=>'<p><b>'+esc(c.profiles?.display_name||"Reader")+'</b> · '+esc(c.body)+'</p>').join("")||"<small>Be the first to reply.</small>";}});
 root.querySelectorAll("[data-activity-send]").forEach(b=>b.onclick=async()=>{const box=$("#activity-replies-"+b.dataset.activitySend),body=box.querySelector("textarea").value.trim();if(!body||!currentUser)return;const {error}=await sb().from("comments").insert({discussion_id:b.dataset.activitySend,author_id:currentUser.id,body});if(error){toast(error.message);return;}await loadActivity();toast("Reply posted 💜");});
 root.querySelectorAll("[data-activity-report]").forEach(b=>b.onclick=()=>report(b.dataset.activityReport));
}
document.querySelectorAll("[data-activity-filter]").forEach(b=>b.addEventListener("click",()=>{activityFilter=b.dataset.activityFilter;document.querySelectorAll("[data-activity-filter]").forEach(x=>x.classList.toggle("active",x===b));loadActivity();}));

function render(){const q=($("#threadSearch").value||"").toLowerCase(),f=$("#threadFilter").value;const list=posts.filter(p=>(f==="All"||(f==="Spoiler-safe"?p.spoiler_level==="none":f==="Theory"?/theory|trust|suspect/i.test(p.title+" "+p.body):f==="Reading notes"?/reading|chapter|line/i.test(p.title+" "+p.body):f==="Question"?p.title.includes("?"):true))&&[p.title,p.body,p.profiles?.display_name,p.stories?.title].join(" ").toLowerCase().includes(q));$("#threadCount").textContent=list.length+" THREADS";$("#threadFeed").innerHTML=list.map(p=>`<article class="thread-card"><div class="thread-meta"><span>${esc(p.stories?.title||"COMMUNITY CHAT")}</span><span>${new Date(p.created_at).toLocaleDateString()}</span></div><h3>${esc(p.title)}</h3><p class="thread-by">Started by ${esc(p.profiles?.display_name||"SOLVÉRA reader")}</p>${p.spoiler_level==="contains_spoilers"?`<details class="spoiler"><summary>Contains spoilers — reveal conversation</summary><p>${esc(p.body)}</p></details>`:`<p>${esc(p.body)}</p>`}<div class="thread-actions"><button data-reply="${p.id}">◌ ${p.comments?.length||0} replies</button><button data-like="${p.id}">♡ Appreciate</button><button data-report="${p.id}">Report</button></div><div class="reply-box" id="reply-${p.id}" hidden><div class="reply-list" id="replies-${p.id}"></div><textarea placeholder="Add a thoughtful reply…"></textarea><button class="button" data-send="${p.id}">Add reply ↗</button></div></article>`).join("")||"<p>No conversations yet. Start the first one below.</p>";$("#threadFeed").querySelectorAll("[data-reply]").forEach(b=>b.onclick=()=>{const box=$("#reply-"+b.dataset.reply);box.hidden=!box.hidden;if(!box.hidden)loadReplies(b.dataset.reply)});$("#threadFeed").querySelectorAll("[data-send]").forEach(b=>b.onclick=()=>sendReply(b.dataset.send));$("#threadFeed").querySelectorAll("[data-like]").forEach(b=>b.onclick=()=>react(b.dataset.like));$("#threadFeed").querySelectorAll("[data-report]").forEach(b=>b.onclick=()=>report(b.dataset.report));}
async function loadReplies(id){const {data,error}=await sb().from("comments").select("id,body,created_at,profiles(display_name)").eq("discussion_id",id).order("created_at");$("#replies-"+id).innerHTML=error?"":(data||[]).map(c=>`<p class="reply-item"><b>${esc(c.profiles?.display_name||"Reader")}</b> · ${esc(c.body)}</p>`).join("")||"<small>No replies yet. Start kindly.</small>";}
async function sendReply(id){if(!currentUser){toast("Sign in to join the conversation.");return;}const box=$("#reply-"+id),body=box.querySelector("textarea").value.trim();if(!body)return;const {error}=await sb().from("comments").insert({discussion_id:id,author_id:currentUser.id,body});if(error){toast(error.message);return;}box.querySelector("textarea").value="";await loadReplies(id);await loadPosts();toast("Your reply has been posted.");}
async function react(id){if(!currentUser){toast("Sign in to appreciate a conversation.");return;}const {data:existing}=await sb().from("discussion_reactions").select("discussion_id").eq("discussion_id",id).eq("user_id",currentUser.id).maybeSingle();const result=existing?await sb().from("discussion_reactions").delete().eq("discussion_id",id).eq("user_id",currentUser.id):await sb().from("discussion_reactions").insert({discussion_id:id,user_id:currentUser.id,reaction:"appreciate"});toast(result.error?result.error.message:(existing?"Appreciation removed.":"Appreciation added."));}
async function report(id){if(!currentUser){toast("Sign in to report a concern.");return;}const reason=prompt("Why are you reporting this conversation? (spoiler, harassment, spam, copyright, other)","other");if(!reason)return;const allowed=["spoiler","harassment","spam","copyright","other"];const val=allowed.includes(reason.toLowerCase())?reason.toLowerCase():"other";const {error}=await sb().from("content_reports").insert({reporter_id:currentUser.id,discussion_id:id,reason:val});toast(error?error.message:"Thank you. Your report has been sent for review.");}
$("#threadSearch").oninput=render;$("#threadFilter").onchange=render;
$("#publishPost").onclick=async()=>{if(!currentUser){toast("Please sign in from the homepage before posting.");return;}const title=$("#postTitle").value.trim(),body=$("#postBody").value.trim();if(!title||!body){toast("Add a title and your thought first.");return;}const storyName=$("#postStory").value;let story_id=null;if(storyName!=="General reading chat"){const {data}=await sb().from("stories").select("id").eq("slug",storyName==="The Last Human Summer"?"the-last-human-summer":"everyone-at-the-table-is-lying").maybeSingle();story_id=data?.id||null;}const {error}=await sb().from("discussions").insert({author_id:currentUser.id,story_id,title,body,spoiler_level:$("#postSpoiler").checked?"contains_spoilers":"none",post_type:$("#postKind")?.value||"discussion",visibility:$("#postVisibility")?.value||"public"});if(error){toast(error.message);return;}$("#postTitle").value=$("#postBody").value="";$("#postSpoiler").checked=false;await loadPosts();toast("Your conversation is live in The Circle.");};
$("#createGroup")?.addEventListener("click",async()=>{if(!currentUser){toast("Sign in to create a reading circle.");return;}const name=$("#newGroupName").value.trim(),topic=$("#newGroupTopic").value.trim(),description=$("#newGroupDescription").value.trim();if(!name||!topic){toast("Add a circle name and reading topic.");return;}const slug=name.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"")+"-"+Math.random().toString(36).slice(2,5);const {error}=await sb().from("reading_groups").insert({name,slug,topic,description,created_by:currentUser.id,is_public:true});if(error){toast(error.message);return;}$("#newGroupName").value=$("#newGroupTopic").value=$("#newGroupDescription").value="";await loadGroups();toast("Your reading circle is now open.");});
(async()=>{if(!sb()){toast("Community service unavailable. Refresh this page.");return;}await getUser();await Promise.all([loadGroups(),loadPosts(),loadActivity(),loadReaderDiscovery(),loadDailyPlayground()]);sb().channel("solvera-circle-live").on("postgres_changes",{event:"*",schema:"public",table:"discussions"},loadPosts).on("postgres_changes",{event:"*",schema:"public",table:"comments"},loadPosts).on("postgres_changes",{event:"*",schema:"public",table:"discussion_reactions"},loadActivity).subscribe();})();



/* SOLVÉRA DAILY PLAYGROUND — one fair, server-validated challenge per Lagos day */
async function loadDailyPlayground(){
 const root=$("#dailyChallengeContent"),board=$("#challengeLeaderboard");if(!root)return;
 if(!currentUser){root.innerHTML='<div class="challenge-signin"><p>💜 Sign in to play, collect points and join the weekly leaderboard.</p><a class="text-button" href="index.html#join">Join SOLVÉRA ↗</a></div>';board.innerHTML='<p class="side-copy">Sign in to see this week’s friendly leaderboard.</p>';return;}
 const now=new Date(),lagos=new Date(now.toLocaleString("en-US",{timeZone:"Africa/Lagos"})),dow=lagos.getDay(),today=lagos.getFullYear()+"-"+String(lagos.getMonth()+1).padStart(2,"0")+"-"+String(lagos.getDate()).padStart(2,"0");
 const [{data:challenge,error},{data:entries,error:entryError}]=await Promise.all([
  sb().from("daily_challenges").select("challenge_key,title,prompt,options,points,day_of_week").eq("day_of_week",dow).eq("is_active",true).maybeSingle(),
  sb().from("challenge_entries").select("challenge_key,answer,is_correct,points_awarded,challenge_date").eq("user_id",currentUser.id).eq("challenge_date",today)
 ]);
 if(error||entryError){root.innerHTML='<p class="side-copy">Today’s challenge is taking a little break. Please refresh shortly.</p>';return;}
 if(!challenge){root.innerHTML='<p class="side-copy">A fresh challenge is on its way. Come back soon!</p>';return;}
 const played=(entries||[]).find(x=>x.challenge_key===challenge.challenge_key);
 root.innerHTML='<div class="challenge-stamp">TODAY’S MINI CHALLENGE · +'+Number(challenge.points)+' POINTS</div><h3>'+esc(challenge.title)+'</h3><p class="challenge-question">'+esc(challenge.prompt)+'</p><div class="challenge-answers">'+(challenge.options||[]).map((o,i)=>'<button type="button" data-challenge-answer="'+i+'" '+(played?'disabled':'')+'>'+esc(o)+'</button>').join('')+'</div><div class="challenge-feedback" id="challengeFeedback" aria-live="polite">'+(played?(played.is_correct?'✨ You got it! +'+played.points_awarded+' points earned.':'💜 Lovely try. There’s a new challenge tomorrow.'):'Choose your answer. You get one attempt each day.')+'</div>';
 if(!played)root.querySelectorAll("[data-challenge-answer]").forEach(button=>button.addEventListener("click",async()=>{
  root.querySelectorAll("[data-challenge-answer]").forEach(b=>b.disabled=true);
  const answer=challenge.options[Number(button.dataset.challengeAnswer)];
  const feedback=$("#challengeFeedback");feedback.textContent="Checking your answer…";
  const {data,error}=await sb().rpc("submit_daily_challenge",{p_challenge_key:challenge.challenge_key,p_answer:answer});
  if(error){feedback.textContent=error.message||"We couldn't save that answer. Please refresh.";root.querySelectorAll("[data-challenge-answer]").forEach(b=>b.disabled=false);return;}
  button.classList.add(data.correct?"is-correct":"is-incorrect");
  feedback.textContent=data.correct?"✨ "+data.message+" +"+data.points+" points!": "💜 "+data.message;
  await loadChallengeLeaderboard();
 }));
 await loadChallengeLeaderboard();
}
async function loadChallengeLeaderboard(){
 const root=$("#challengeLeaderboard");if(!root||!currentUser)return;
 const {data,error}=await sb().rpc("get_weekly_challenge_leaderboard");
 if(error){root.innerHTML='<p class="side-copy">The leaderboard could not load right now.</p>';return;}
 if(!data?.length){root.innerHTML='<p class="side-copy">No points on the board yet. Be the first to play! 💜</p>';return;}
 root.innerHTML=data.map(row=>'<div class="challenge-leader-row"><span class="challenge-rank">'+(row.rank===1?'👑':row.rank===2?'🥈':row.rank===3?'🥉':'#'+row.rank)+'</span><span class="challenge-player-avatar">'+esc(row.avatar_emoji||'💜')+'</span><span class="challenge-player-name"><b>'+esc(row.display_name||'SOLVÉRA reader')+'</b><small>@'+esc(row.username||'reader')+'</small></span><strong>'+Number(row.points)+' <small>pts</small></strong></div>').join("");
}

/* The Circle: lightweight daily icebreakers and a local community poll */
(()=>{
 const prompts=[
  "Which fictional character would you trust with your biggest secret?",
  "Would you rather read a story with a perfect ending or one that keeps you thinking for days?",
  "What's worse: a character who lies or a character who keeps secrets?",
  "Which would you choose: enemies-to-lovers or friends-to-lovers?",
  "If you could erase your memory to read one story again, which story gets the honour?",
  "Do you forgive a character who betrays someone for a good reason?",
  "Would you rather solve the mystery early or be shocked on the final page?"
 ];
 const promptEl=$("#icebreakerPrompt"),next=$("#newIcebreaker");
 next?.addEventListener("click",()=>{if(!promptEl)return;let p;do{p=prompts[Math.floor(Math.random()*prompts.length)]}while(prompts.length>1&&p===promptEl.textContent);promptEl.textContent=p;});
 const pollKey="solvera-circle-poll-v1",votes={slow:"A painfully slow plot",unlikeable:"Characters I can't stand",confusing:"A confusing storyline",predictable:"A twist I guessed too early"};
 const options=$("#circlePollOptions"),result=$("#circlePollResult"),reset=$("#resetCirclePoll");
 function showVote(){const saved=localStorage.getItem(pollKey);if(!saved)return;options?.querySelectorAll("button").forEach(b=>{b.disabled=true;b.classList.toggle("voted",b.dataset.vote===saved)});if(result)result.textContent="Your vote: "+(votes[saved]||"");}
 options?.querySelectorAll("[data-vote]").forEach(b=>b.addEventListener("click",()=>{localStorage.setItem(pollKey,b.dataset.vote);showVote();if(result)result.textContent="You picked: "+votes[b.dataset.vote]+". Your vote is saved on this device."; }));
 reset?.addEventListener("click",()=>{localStorage.removeItem(pollKey);options?.querySelectorAll("button").forEach(b=>{b.disabled=false;b.classList.remove("voted")});if(result)result.textContent="Vote to see your result. This fun poll is saved on this device.";});
 showVote();
})();


async function loadReaderDiscovery(){
 const root=$("#readerDiscoveryList");if(!root)return;
 if(!currentUser){root.innerHTML='<p class="side-copy">Sign in to discover and follow fellow readers.</p><a class="text-button" href="index.html#join">Join SOLVÉRA ↗</a>';return;}
 const {data:me}=await sb().from("profiles").select("favorite_genres").eq("id",currentUser.id).maybeSingle();
 const {data:profiles,error}=await sb().from("public_reader_profiles").select("id,display_name,username,avatar_emoji,bio,favorite_genres").limit(60);
 if(error){root.innerHTML='<p class="side-copy">Reader discovery is taking a little break. Please try again.</p>';return;}
 const {data:follows}=await sb().from("writer_follows").select("writer_id").eq("follower_id",currentUser.id);
 const following=new Set((follows||[]).map(x=>x.writer_id));
 const mine=new Set(me?.favorite_genres||[]),filter=$("#readerGenreFilter").value;
 let candidates=(profiles||[]).filter(p=>p.id!==currentUser.id&&p.username);
 candidates.sort((a,b)=>score(b)-score(a));
 function score(p){return (p.favorite_genres||[]).filter(g=>mine.has(g)).length;}
 if(filter!=="All")candidates=candidates.filter(p=>(p.favorite_genres||[]).includes(filter));
 if(!candidates.length){root.innerHTML='<p class="side-copy">No readers match this filter yet. Try another genre or check back soon.</p>';return;}
 root.innerHTML=candidates.slice(0,8).map(p=>'<article class="reader-mini"><div class="reader-mini-avatar">'+esc(p.avatar_emoji||"💜")+'</div><div class="reader-mini-info"><a href="member.html?u='+encodeURIComponent(p.username)+'"><b>'+esc(p.display_name||"SOLVÉRA reader")+'</b><small>@'+esc(p.username)+'</small></a><p>'+esc((p.favorite_genres||[]).slice(0,3).join(" · ")||"New to the Circle")+'</p></div><button class="reader-follow" data-reader-follow="'+p.id+'">'+(following.has(p.id)?"Following ✓":"Follow +")+'</button></article>').join("");
 root.querySelectorAll("[data-reader-follow]").forEach(button=>button.addEventListener("click",async()=>{
  const id=button.dataset.readerFollow;button.disabled=true;
  const already=following.has(id);const result=already?await sb().from("writer_follows").delete().eq("follower_id",currentUser.id).eq("writer_id",id):await sb().from("writer_follows").insert({follower_id:currentUser.id,writer_id:id});
  button.disabled=false;if(result.error){toast(result.error.message);return;}
  if(already)following.delete(id);else following.add(id);
  button.textContent=already?"Follow +":"Following ✓";toast(already?"You unfollowed this reader.":"You're following a new reader!");
 }));
}
$("#readerGenreFilter")?.addEventListener("change",loadReaderDiscovery);
$("#refreshReaders")?.addEventListener("click",loadReaderDiscovery);
