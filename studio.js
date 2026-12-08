const $=s=>document.querySelector(s),sb=()=>window.solveraSupabase;let founder=false;
const toast=m=>{const t=$("#toast");if(t){t.textContent=m;t.classList.add("show");setTimeout(()=>t.classList.remove("show"),3500)}};
const esc=s=>String(s||"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
async function init(){
 const queue=$("#submissionQueue");
 if(!sb()){queue.innerHTML='<div class="empty-state">SOLVÉRA account service did not load. Refresh this page.</div>';return}
 const {data:{user},error:authError}=await sb().auth.getUser();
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
 await load();
}
async function load(){
 if(!founder)return;
 const queue=$("#submissionQueue");
 const [{data:apps,error:appError},{data:stories,error:storyError}]=await Promise.all([
  sb().from("contributor_applications").select("id,pen_name,email,bio,writing_sample,genres,status,created_at").eq("status","pending").order("created_at"),
  sb().from("stories").select("id,title,slug,genre,synopsis,status,created_at,episodes(id,episode_number,title,content,status)").in("status",["draft","review","approved"]).order("created_at",{ascending:true})
 ]);
 if(appError||storyError){queue.innerHTML='<div class="empty-state">The editorial queue could not load: '+esc(appError?.message||storyError?.message)+'</div>';return}
 const appCards=(apps||[]).map(a=>'<article class="submission"><span class="eyebrow">CONTRIBUTOR APPLICATION · '+new Date(a.created_at).toLocaleDateString()+'</span><h3>'+esc(a.pen_name)+'</h3><p>'+esc(a.email)+' · '+esc((a.genres||[]).join(", "))+'</p><p>'+esc(a.bio||"")+'</p><label>Writing sample<textarea rows="5" readonly>'+esc(a.writing_sample||"")+'</textarea></label><div class="editor-actions"><button data-app="declined" data-id="'+a.id+'">Decline</button><button data-app="approved" data-id="'+a.id+'">Approve contributor</button></div></article>').join("");
 const storyCards=(stories||[]).map(s=>'<article class="submission"><span class="eyebrow">'+esc(s.status.toUpperCase())+' · '+esc(s.genre)+'</span><h3>'+esc(s.title)+'</h3><p>'+esc(s.synopsis||"No synopsis provided.")+'</p><div class="manuscript-preview">'+((s.episodes||[]).length?(s.episodes||[]).sort((a,b)=>a.episode_number-b.episode_number).map(ep=>'<h4>Chapter '+ep.episode_number+': '+esc(ep.title)+'</h4><p>'+esc(ep.content)+'</p>').join(""):"No chapters have been saved yet.")+'</div><div class="editor-actions"><button data-story="draft" data-id="'+s.id+'">Return to draft</button><button data-story="approved" data-id="'+s.id+'">Approve story</button><button data-story="published" data-id="'+s.id+'">Publish story ↗</button></div></article>').join("");
 queue.innerHTML=(appCards+storyCards)||'<div class="empty-state">The editorial queue is clear. New contributor applications and story submissions will appear here.</div>';
 queue.querySelectorAll("[data-story]").forEach(b=>b.onclick=()=>updateStory(b.dataset.id,b.dataset.story));
 queue.querySelectorAll("[data-app]").forEach(b=>b.onclick=()=>updateApplication(b.dataset.id,b.dataset.app));
}
async function updateStory(id,status){
 if(!founder)return;
 const {error}=await sb().from("stories").update({status}).eq("id",id);
 if(error){toast("Story update failed: "+error.message);return}
 if(status==="published"){
  const {data:episodes,error:readError}=await sb().from("episodes").select("id").eq("story_id",id);
  if(readError){toast("Story status changed, but chapters could not be loaded: "+readError.message);return}
  for(const ep of episodes||[]){const {error:epError}=await sb().from("episodes").update({status:"published"}).eq("id",ep.id);if(epError){toast("Story status changed, but a chapter failed: "+epError.message);return}}
 }
 await load();toast(status==="published"?"Story and chapters published.":status==="approved"?"Story approved. Publish it when ready.":"Story returned to draft.");
}
async function updateApplication(id,status){
 if(!founder)return;
 const {error}=await sb().from("contributor_applications").update({status}).eq("id",id);
 if(error){toast("Application update failed: "+error.message);return}
 await load();toast(status==="approved"?"Contributor approved. Their writing desk is now unlocked.":"Contributor application declined.");
}
init();