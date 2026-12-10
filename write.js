const $=s=>document.querySelector(s),sb=()=>window.solveraSupabase;
let drafts=[],selected=null,selectedEpisodeId=null,user=null,approvedWriter=false,isFounder=false;
const toast=m=>{const t=$("#toast");if(t){t.textContent=m;t.classList.add("show");setTimeout(()=>t.classList.remove("show"),4500)}};
const esc=s=>String(s||"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const slugify=s=>s.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"").slice(0,70)+"-"+Math.random().toString(36).slice(2,6);
const errText=e=>[e?.message,e?.details,e?.hint,e?.code].filter(Boolean).join(" · ");
function accessMessage(message){const el=$("#writerAccess");if(el)el.innerHTML=message;}
function disableEditor(disabled){["#createDraft","#saveChapter","#submitStory"].forEach(s=>{const el=$(s);if(el)el.disabled=disabled;});}
async function init(){
 if(!sb()){accessMessage("Account service did not load. Refresh the page and try again.");disableEditor(true);return;}
 const {data,error}=await sb().auth.getUser();
 if(error){accessMessage("We couldn't verify your sign-in: "+esc(errText(error)));disableEditor(true);return;}
 user=data.user;
 if(!user){accessMessage('You are not signed in. <a href="index.html#join">Sign in to SOLVÉRA</a> to open your writing desk.');$("#draftList").innerHTML='<div class="empty-state">Sign in to continue.</div>';disableEditor(true);$("#applyContributor").disabled=true;return;}
 accessMessage("Signed in as <strong>"+esc(user.email)+"</strong> · Checking founder and writer permissions…");
 const [founderResult,appResult,profileResult]=await Promise.all([
  sb().from("solvera_founders").select("user_id").eq("user_id",user.id).maybeSingle(),
  sb().from("contributor_applications").select("status").eq("user_id",user.id).order("created_at",{ascending:false}).limit(1).maybeSingle(),
  sb().from("profiles").select("display_name").eq("id",user.id).maybeSingle()
 ]);
 if(founderResult.error){accessMessage("Signed in as "+esc(user.email)+", but founder access could not be checked: "+esc(errText(founderResult.error)));disableEditor(true);return;}
 if(appResult.error){accessMessage("Signed in as "+esc(user.email)+", but writer approval could not be checked: "+esc(errText(appResult.error)));disableEditor(true);return;}
 isFounder=!!founderResult.data;approvedWriter=isFounder||appResult.data?.status==="approved";
 const profile=profileResult.data;
 const welcome=$("#writerWelcome");if(welcome)welcome.textContent="Welcome, "+(profile?.display_name||(isFounder?"Founder":"writer"))+".";
 if(isFounder){
  accessMessage('<strong>Founder access active ✓</strong> · '+esc(user.email)+' · Full writing and editorial access.');
  $("#applyContributor").disabled=true;$("#applyContributor").textContent="Founder access active ✓";
  disableEditor(false);await loadDrafts();return;
 }
 if(!approvedWriter){
  const status=appResult.data?.status;
  accessMessage("Signed in as <strong>"+esc(user.email)+"</strong> · "+(status==="pending"?"Your contributor application is awaiting review.":status==="declined"?"Your last application was not approved. You may apply again.":"Your account is active. Apply to become a contributor to unlock story creation."));
  disableEditor(true);
  $("#draftList").innerHTML='<div class="empty-state">Your writing desk unlocks when your contributor application is approved.</div>';
  if(status==="pending"){$("#applyContributor").disabled=true;$("#applyContributor").textContent="Application under review";}
  return;
 }
 accessMessage('<strong>Contributor access active ✓</strong> · '+esc(user.email));
 $("#applyContributor").disabled=true;$("#applyContributor").textContent="Contributor approved ✓";
 disableEditor(false);await loadDrafts();
}
$("#applyContributor")?.addEventListener("click",async()=>{
 if(!user){toast("Sign in first.");return;}
 const pen_name=$("#penName").value.trim(),bio=$("#writerBio").value.trim(),writing_sample=$("#writingSample").value.trim(),genres=$("#writerGenres").value.split(",").map(x=>x.trim()).filter(Boolean);
 if(!pen_name||!writing_sample){toast("Add your pen name and a writing sample.");return;}
 const {error}=await sb().from("contributor_applications").insert({user_id:user.id,pen_name,email:user.email,bio,writing_sample,genres});
 if(error){toast("Application failed: "+errText(error));return;}
 $("#applyContributor").disabled=true;$("#applyContributor").textContent="Application sent ✓";toast("Your application has been sent.");
});
async function loadDrafts(){
 let query=sb().from("stories").select("id,title,genre,synopsis,status,episodes(id,episode_number,title,content,status)").order("created_at",{ascending:false});
 if(!isFounder)query=query.eq("author_id",user.id);
 const {data,error}=await query;
 if(error){toast("Could not load your stories: "+errText(error));return;}
 drafts=(data||[]).map(s=>({...s,chapters:s.episodes||[]}));render();
}
function render(){
 const list=$("#draftList");list.innerHTML=drafts.length?drafts.map(d=>'<button class="draft-row" data-id="'+d.id+'"><span><b>'+esc(d.title)+'</b><small>'+esc(d.genre)+' · '+d.chapters.length+' chapter(s) · '+esc(d.status)+'</small></span><span>Open →</span></button>').join(""):'<div class="empty-state">Your desk is waiting. Create your first story.</div>';
 list.querySelectorAll("[data-id]").forEach(b=>b.onclick=()=>select(b.dataset.id));
 $("#chapterDraft").innerHTML=drafts.map(d=>'<option value="'+d.id+'">'+esc(d.title)+'</option>').join("");
 if(!selected&&drafts[0])selected=drafts[0].id;if(selected)$("#chapterDraft").value=selected;
}
function select(id){
 selected=id;const d=drafts.find(x=>x.id===id);if(!d)return;
 $("#chapterDraft").value=id;const last=[...d.chapters].sort((a,b)=>b.episode_number-a.episode_number)[0];
 selectedEpisodeId=last?.id||null;$("#chapterTitle").value=last?.title||"";$("#chapterBody").value=last?.content||"";
}
$("#createDraft")?.addEventListener("click",async()=>{
 if(!user||!approvedWriter){toast("Founder or approved contributor access is required.");return;}
 const title=$("#draftTitle").value.trim(),genre=$("#draftGenre").value,synopsis=$("#draftSynopsis").value.trim();
 if(!title){toast("Give your story a title first.");return;}
 const {data,error}=await sb().from("stories").insert({author_id:user.id,title,slug:slugify(title),genre,synopsis,status:"draft",format:"series"}).select("id").single();
 if(error){toast("Could not save story: "+errText(error));return;}
 selected=data.id;$("#draftTitle").value="";$("#draftSynopsis").value="";await loadDrafts();select(data.id);toast("Story draft saved to your SOLVÉRA account.");
});
$("#chapterDraft")?.addEventListener("change",e=>select(e.target.value));
$("#saveChapter")?.addEventListener("click",async()=>{
 if(!user||!approvedWriter||!selected){toast("Select a story first.");return;}
 const d=drafts.find(x=>x.id===selected),title=$("#chapterTitle").value.trim(),content=$("#chapterBody").value.trim();
 if(!title||!content){toast("Add a chapter title and text.");return;}
 const result=selectedEpisodeId?await sb().from("episodes").update({title,content}).eq("id",selectedEpisodeId).eq("story_id",selected):await sb().from("episodes").insert({story_id:selected,episode_number:d.chapters.length+1,title,content,status:"draft"});
 if(result.error){toast("Could not save chapter: "+errText(result.error));return;}
 await loadDrafts();select(selected);toast("Chapter saved to your SOLVÉRA account.");
});
$("#submitStory")?.addEventListener("click",async()=>{
 if(!user||!approvedWriter||!selected){toast("Select one of your stories first.");return;}
 const d=drafts.find(x=>x.id===selected);if(!d?.chapters.length){toast("Save at least one chapter first.");return;}
 const {error}=await sb().from("stories").update({status:"review"}).eq("id",selected).eq("author_id",user.id);
 if(error){toast("Submission failed: "+errText(error));return;}
 await loadDrafts();toast("Story submitted to the SOLVÉRA editorial desk.");
});
init();
