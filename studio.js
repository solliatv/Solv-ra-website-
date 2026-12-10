const $=s=>document.querySelector(s),sb=()=>window.solveraSupabase;let founder=false,currentUser=null;
const toast=m=>{const t=$("#toast");if(t){t.textContent=m;t.classList.add("show");setTimeout(()=>t.classList.remove("show"),3500)}};
const esc=s=>String(s||"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const slug=s=>s.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"").slice(0,65)+"-"+Math.random().toString(36).slice(2,6);
async function init(){
 const queue=$("#submissionQueue");
 if(!sb()){queue.innerHTML='<div class="empty-state">SOLVÉRA account service did not load. Refresh this page.</div>';return}
 const {data:{user},error:authError}=await sb().auth.getUser();currentUser=user;
 if(authError){queue.innerHTML='<div class="empty-state">Could not verify your session: '+esc(authError.message)+'</div>';return}
 if(!user){queue.innerHTML='<div class="empty-state"><h3>Founder sign-in required</h3><p>Sign in using the SOLVÉRA founder account to unlock your editorial controls.</p><a class="button" href="index.html#join">Sign in to SOLVÉRA ↗</a></div>';return}
 const {data:founderRecord,error}=await sb().from("solvera_founders").select("user_id").eq("user_id",user.id).maybeSingle();
 if(error){queue.innerHTML='<div class="empty-state">Founder access could not be checked: '+esc(error.message)+'</div>';return}
 if(!founderRecord){queue.innerHTML='<div class="empty-state"><h3>This account is not the registered founder</h3><p>Sign out and sign in with the founder account used to create SOLVÉRA.</p><a href="index.html#join">Return to account sign-in ↗</a></div>';return}
 founder=true;
 const {data:profile}=await sb().from("profiles").select("display_name").eq("id",user.id).maybeSingle();
 const name=profile?.display_name||"Founder";
 const intro=document.querySelector(".subhero>p:last-child");if(intro)intro.textContent="Welcome, "+name+". Your founder permissions are active. Review contributor applications, manuscripts and publication from this private editorial desk.";
 const label=document.querySelector(".announcement");if(label)label.textContent="FOUNDER ACCESS ACTIVE · SOLVÉRA EDITORIAL CONTROL";
 $("#createFounderStory").onclick=createStory;
 await load();
}
async function loadStats(){
 const specs=[["stories","statStories"],["episodes","statChapters"],["profiles","statReaders"],["discussions","statDiscussions"]];
 for(const [table,id] of specs){const {count,error}=await sb().from(table).select("*",{count:"exact",head:true});const el=$("#"+id);if(el)el.textContent=error?"—":String(count??0);}
}
async function createStory(){
 if(!founder||!currentUser)return;
 const title=$("#newStoryTitle").value.trim(),genre=$("#newStoryGenre").value.trim()||"Drama",synopsis=$("#newStorySynopsis").value.trim();
 if(!title){toast("Add a story title first.");return;}
 const {data,error}=await sb().from("stories").insert({author_id:currentUser.id,title,slug:slug(title),genre,synopsis,status:"draft",format:"series"}).select("id").single();
 if(error){toast("Story could not be created: "+error.message);return;}
 $("#newStoryTitle").value=$("#newStoryGenre").value=$("#newStorySynopsis").value="";
 toast("Story draft created. Add chapters in Writer Space or the chapter controls below.");
 await load();
}
async function load(){
 if(!founder)return;
 await loadStats();
 const queue=$("#submissionQueue");
 const [{data:apps,error:appError},{data:stories,error:storyError}]=await Promise.all([
  sb().from("contributor_applications").select("id,pen_name,email,bio,writing_sample,genres,status,created_at").eq("status","pending").order("created_at"),
  sb().from("stories").select("id,title,slug,genre,synopsis,status,created_at,episodes(id,episode_number,title,content,status,scheduled_at)").in("status",["draft","review","approved","published"]).order("created_at",{ascending:true})
 ]);
 if(appError||storyError){queue.innerHTML='<div class="empty-state">The editorial queue could not load: '+esc(appError?.message||storyError?.message)+'</div>';return}
 const appCards=(apps||[]).map(a=>'<article class="submission"><span class="eyebrow">CONTRIBUTOR APPLICATION · '+new Date(a.created_at).toLocaleDateString()+'</span><h3>'+esc(a.pen_name)+'</h3><p>'+esc(a.email)+' · '+esc((a.genres||[]).join(", "))+'</p><p>'+esc(a.bio||"")+'</p><label>Writing sample<textarea rows="5" readonly>'+esc(a.writing_sample||"")+'</textarea></label><div class="editor-actions"><button data-app="declined" data-id="'+a.id+'">Decline</button><button data-app="approved" data-id="'+a.id+'">Approve contributor</button></div></article>').join("");
 const storyCards=(stories||[]).map(s=>'<article class="submission"><span class="eyebrow">'+esc(s.status.toUpperCase())+' · '+esc(s.genre)+'</span><h3>'+esc(s.title)+'</h3><p>'+esc(s.synopsis||"No synopsis provided.")+'</p><div class="manuscript-preview">'+((s.episodes||[]).length?(s.episodes||[]).sort((a,b)=>a.episode_number-b.episode_number).map(ep=>'<h4>Chapter '+ep.episode_number+': '+esc(ep.title)+' · '+esc(ep.status)+'</h4><p>'+esc(ep.content)+'</p><div class="chapter-control"><span>Chapter '+ep.episode_number+' · '+esc(ep.status)+(ep.scheduled_at?' · Scheduled '+new Date(ep.scheduled_at).toLocaleString():'')+'</span><button data-episode="'+ep.id+'" data-episode-status="'+(ep.status==="published"?"draft":"published")+'">'+(ep.status==="published"?"Unpublish chapter":"Publish now ↗")+'</button><input type="datetime-local" aria-label="Schedule chapter release" data-schedule-input="'+ep.id+'"><button data-schedule="'+ep.id+'">Schedule release ↗</button></div>').join(""):"No chapters have been saved yet.")+'</div><div class="editor-actions"><button data-story="draft" data-id="'+s.id+'">Return to draft</button><button data-story="approved" data-id="'+s.id+'">Approve story</button><button data-story="published" data-id="'+s.id+'">Publish story ↗</button><a class="quiet-link" href="write.html">Open Writer Space →</a></div><p class="side-copy">Public reader link: <a href="story.html?slug='+encodeURIComponent(s.slug)+'">Open story page</a></p></article>').join("");
 queue.innerHTML=(appCards+storyCards)||'<div class="empty-state">The editorial queue is clear. New contributor applications and story submissions will appear here.</div>';
 queue.querySelectorAll("[data-story]").forEach(b=>b.onclick=()=>updateStory(b.dataset.id,b.dataset.story));
 queue.querySelectorAll("[data-app]").forEach(b=>b.onclick=()=>updateApplication(b.dataset.id,b.dataset.app));
 queue.querySelectorAll("[data-episode]").forEach(b=>b.onclick=()=>updateEpisode(b.dataset.episode,b.dataset.episodeStatus));
 queue.querySelectorAll("[data-schedule]").forEach(b=>b.onclick=()=>scheduleEpisode(b.dataset.schedule));
}
async function updateStory(id,status){
 if(!founder)return;
 if(status==="published"&&!confirm("Publish this story? Only chapters individually marked published will appear in the reader."))return;
 const updates={status};if(status==="published")updates.published_at=new Date().toISOString();
 const {error}=await sb().from("stories").update(updates).eq("id",id);
 if(error){toast("Story update failed: "+error.message);return}
 await load();toast(status==="published"?"Story published. Publish its chapters individually when ready.":status==="approved"?"Story approved. Publish it when ready.":"Story returned to draft.");
}
async function updateEpisode(id,status){
 if(!founder)return;
 const {error}=await sb().from("episodes").update({status}).eq("id",id);
 if(error){toast("Chapter update failed: "+error.message);return}
 await load();toast(status==="published"?"Chapter is now live in the reader.":"Chapter unpublished.");
}
async function scheduleEpisode(id){
 if(!founder)return;
 const input=document.querySelector('[data-schedule-input="'+id+'"]');
 if(!input||!input.value){toast("Choose a release date and time first.");return;}
 const release=new Date(input.value);
 if(Number.isNaN(release.getTime())||release<=new Date()){toast("Choose a future release time.");return;}
 const {error}=await sb().from("episodes").update({scheduled_at:release.toISOString(),status:"approved"}).eq("id",id);
 if(error){toast("Chapter schedule failed: "+error.message);return;}
 await load();toast("Chapter scheduled. It will publish automatically at the selected time.");
}
async function updateApplication(id,status){
 if(!founder)return;
 const {error}=await sb().from("contributor_applications").update({status}).eq("id",id);
 if(error){toast("Application update failed: "+error.message);return}
 await load();toast(status==="approved"?"Contributor approved. Their writing desk is now unlocked.":"Contributor application declined.");
}
init();
