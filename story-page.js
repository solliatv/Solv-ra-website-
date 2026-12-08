const $=s=>document.querySelector(s),sb=()=>window.solveraSupabase;
const esc=s=>String(s||"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
(async()=>{
 const slug=new URLSearchParams(location.search).get("slug");
 const hero=$("#storyHero"),content=$("#storyContent"),link=$("#discussLink");
 if(!slug||!sb()){hero.innerHTML="<p class='eyebrow'>SOLVÉRA LIBRARY</p><h1>Story not <em>found.</em></h1>";content.innerHTML="<p>Return to the library and choose a published story.</p>";return;}
 const {data:story,error}=await sb().from("stories").select("id,title,genre,synopsis,episodes(id,episode_number,title,content,status)").eq("slug",slug).eq("status","published").maybeSingle();
 if(error||!story){hero.innerHTML="<p class='eyebrow'>SOLVÉRA LIBRARY</p><h1>Story not <em>available.</em></h1>";content.innerHTML="<p>This story may not have been published yet. <a href='index.html#library'>Return to the library</a>.</p>";return;}
 const chapters=(story.episodes||[]).filter(e=>e.status==="published").sort((a,b)=>a.episode_number-b.episode_number);
 hero.innerHTML="<p class='eyebrow'>"+esc(story.genre||"SOLVÉRA STORY")+"</p><h1>"+esc(story.title)+"</h1><p>"+esc(story.synopsis||"A story from SOLVÉRA.")+"</p>";
 content.innerHTML=chapters.length?chapters.map(e=>"<section class='chapter' id='chapter-"+e.episode_number+"'><p class='eyebrow'>CHAPTER "+e.episode_number+"</p><h2>"+esc(e.title)+"</h2><div class='chapter-body'>"+esc(e.content).split(/\n\s*\n/).map(p=>"<p>"+p.replace(/\n/g,"<br>")+"</p>").join("")+"</div><a class='quiet-link' href='circle.html?story="+encodeURIComponent(slug)+"'>Discuss this chapter ↗</a></section>").join(""):"<p>The next chapter is being prepared. Come back at the daily 21:00 WAT drop.</p>";
 link.href="circle.html?story="+encodeURIComponent(slug);
 const {data:{user}}=await sb().auth.getUser();
 if(user){
  for(const e of chapters){const btn=document.createElement("button");btn.className="outline-button";btn.textContent="Mark chapter as read";const section=$("#chapter-"+e.episode_number);section.append(btn);btn.onclick=async()=>{const percent=Math.round(e.episode_number/Math.max(chapters.length,1)*100);const {error}=await sb().from("reading_progress").upsert({user_id:user.id,story_id:story.id,episode_id:e.id,progress_percent:percent,updated_at:new Date().toISOString()},{onConflict:"user_id,story_id"});btn.textContent=error?"Could not save progress":"✓ Reading progress saved";};}
 }
})();
