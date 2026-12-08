const $=s=>document.querySelector(s),sb=()=>window.solveraSupabase;const toast=m=>{const t=$("#toast");if(!t)return;t.textContent=m;t.classList.add("show");setTimeout(()=>t.classList.remove("show"),3500)};let drafts=[],selected=null,user=null,approvedWriter=false,isFounder=false;
function slugify(s){return s.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"").slice(0,70)+"-"+Math.random().toString(36).slice(2,6);}
function esc(s=""){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
async function init(){
 if(!sb()){toast("SOLVÉRA account service did not load. Refresh the page.");return;}
 const {data,error:authError}=await sb().auth.getUser();
 if(authError){toast("Could not verify your sign-in: "+authError.message);return;}
 user=data.user;
 if(!user){$("#draftList").innerHTML='<div class="empty-state">Please <a href="index.html#join">sign in to your SOLVÉRA account</a> to open your private writing desk.</div>';["#createDraft","#saveChapter","#submitStory","#applyContributor"].forEach(s=>$(s).disabled=true);return;}
 const [{data:profile},{data:founder,error:founderError},{data:app,error:appError}]=await Promise.all([
  sb().from("profiles").select("display_name").eq("id",user.id).maybeSingle(),
  sb().from("solvera_founders").select("user_id").eq("user_id",user.id).maybeSingle(),
  sb().from("contributor_applications").select("status").eq("user_id",user.id).order("created_at",{ascending:false}).limit(1).maybeSingle()
 ]);
 if(founderError)console.warn("Founder check:",founderError.message);
 if(appError)console.warn("Contributor check:",appError.message);
 isFounder=!!founder;
 approvedWriter=isFounder||app?.status==="approved";
 const welcome=$("#writerWelcome");if(welcome)welcome.textContent="Welcome, "+(profile?.display_name||(isFounder?"Founder":"writer"))+".";
 if(isFounder){
  $("#applyContributor").disabled=true;$("#applyContributor").textContent="Founder access active ✓";
  $("#draftList").innerHTML='<div class="empty-state">Founder access confirmed. Your stories and chapters save to the SOLVÉRA database.</div>';
  await loadDrafts();return;
 }
 if(!approvedWriter){
  $("#createDraft").disabled=true;$("#saveChapter").disabled=true;$("#submitStory").disabled=true;
  $("#draftList").innerHTML='<div class="empty-state">'+(app?.status==="pending"?"Your contributor application is awaiting editorial review. You can prepare your ideas while you wait.":app?.status==="declined"?"Your last application was not approved. You may submit a new application with an updated writing sample.":"Apply to become a SOLVÉRA contributor above. Once approved, your private writing desk will unlock.")+'</div>';
  if(app?.status==="pending")$("#applyContributor").disabled=true;
 }else{$("#applyContributor").disabled=true;$("#applyContributor").textContent="Contributor approved ✓";await loadDrafts();}
}
$("#applyContributor")?.addEventListener("click",async()=>{
 if(!user){toast("Sign in before sending a contributor application.");return;}
 const pen_name=$("#penName").value.trim(),bio=$("#writerBio").value.trim(),writing_sample=$("#writingSample").value.trim(),genres=$("#writerGenres").value.split(",").map(x=>x.trim()).filter(Boolean);
 if(!pen_name||!writing_sample){toast("Add your pen name and a short original writing sample.");return;}
 const {error}=await sb().from("contributor_applications").insert({user_id:user.id,pen_name,email:user.email,bio,writing_sample,genres});
 if(error){toast("Application could not be sent: "+error.message);return;}
 $("#applyContributor").disabled=true;$("#applyContributor").textContent="Application sent ✓";toast("Your contributor application has been sent for review.");
});
async function loadDrafts(){
 const {data,error}=await sb().from("stories").select("id,title,genre,synopsis,status,episodes(id,episode_number,title,content,status)").eq("author_id",user.id).order("created_at",{ascending:false});
 if(error){toast("Could not load your stories: "+error.message);return;}
 drafts=(data||[]).map(s=>({...s,chapters:s.episodes||[]}));render();
}
function render(){
 const list=$("#draftList");
 list.innerHTML=drafts.length?drafts.map(d=>'<button class="draft-row" data-id="'+d.id+'"><span><b>'+esc(d.title)+'</b><small>'+esc(d.genre)+' · '+d.chapters.length+' chapter(s) · '+esc(d.status)+'</small></span><span>Open →</span></button>').join(""):'<div class="empty-state">Your desk is waiting. Create your first story on the right.</div>';
 list.querySelectorAll("[data-id]").forEach(b=>b.onclick=()=>select(b.dataset.id));
 $("#chapterDraft").innerHTML=drafts.map(d=>'<option value="'+d.id+'">'+esc(d.title)+'</option>').join("");
 if(!selected&&drafts[0])selected=drafts[0].id;if(selected)$("#chapterDraft").value=selected;
}
function select(id){
 selected=id;const d=drafts.find(x=>x.id===id);if(!d)return;
 $("#chapterDraft").value=id;const last=[...d.chapters].sort((a,b)=>b.episode_number-a.episode_number)[0];
 $("#chapterTitle").value=last?.title||"";$("#chapterBody").value=last?.content||"";toast("Opened "+d.title);
}
$("#createDraft").onclick=async()=>{
 if(!user||!approvedWriter){toast("An approved contributor or founder account is required.");return;}
 const title=$("#draftTitle").value.trim(),genre=$("#draftGenre").value,synopsis=$("#draftSynopsis").value.trim();
 if(!title){toast("Give your story a title first.");return;}
 const {data,error}=await sb().from("stories").insert({author_id:user.id,title,slug:slugify(title),genre,synopsis,status:"draft",format:"series"}).select("id").single();
 if(error){toast("Story could not be saved: "+error.message);return;}
 selected=data.id;$("#draftTitle").value="";$("#draftSynopsis").value="";await loadDrafts();select(data.id);toast("Your story draft has been saved to your SOLVÉRA account.");
};
$("#chapterDraft").onchange=e=>select(e.target.value);
$("#saveChapter").onclick=async()=>{
 if(!user||!approvedWriter||!selected){toast("An approved contributor or founder account and a selected story are required.");return;}
 const d=drafts.find(x=>x.id===selected),title=$("#chapterTitle").value.trim(),content=$("#chapterBody").value.trim();
 if(!title||!content){toast("Add a chapter title and text.");return;}
 const existing=d.chapters.find(c=>c.title===title);let result;
 if(existing)result=await sb().from("episodes").update({title,content}).eq("id",existing.id).eq("story_id",selected);
 else result=await sb().from("episodes").insert({story_id:selected,episode_number:d.chapters.length+1,title,content,status:"draft"});
 if(result.error){toast("Chapter could not be saved: "+result.error.message);return;}
 await loadDrafts();toast("Chapter saved to your SOLVÉRA writer account.");
};
$("#submitStory").onclick=async()=>{
 if(!user||!approvedWriter||!selected){toast("Select one of your stories first.");return;}
 const d=drafts.find(x=>x.id===selected);if(!d?.chapters.length){toast("Save at least one chapter before submitting.");return;}
 const {error}=await sb().from("stories").update({status:"review"}).eq("id",selected).eq("author_id",user.id);
 if(error){toast("Your story could not be submitted: "+error.message);return;}
 await loadDrafts();toast("Your story has been submitted to the SOLVÉRA editorial desk.");
};
init();
