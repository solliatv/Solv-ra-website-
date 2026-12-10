/* SOLVÉRA — private, live reader notifications */
(()=>{
 const client=window.solveraSupabase;
 if(!client)return;
 const esc=value=>String(value??"").replace(/[&<>"']/g,char=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[char]));
 const host=document.querySelector(".topbar .header-actions")||document.querySelector(".topbar");
 if(!host)return;
 const wrap=document.createElement("div");
 wrap.className="notification-wrap";
 wrap.innerHTML='<button class="notification-bell" id="notificationBell" type="button" aria-label="Notifications" aria-expanded="false" title="Notifications"><span aria-hidden="true">♧</span><i id="notificationCount" hidden></i></button><section class="notification-popover" id="notificationPopover" hidden><div class="notification-heading"><div><small>YOUR SOLVÉRA WORLD</small><h3>Notifications</h3></div><div class="notification-heading-actions"><button id="notificationMarkAll" type="button">Mark all read</button><button id="notificationClose" type="button" aria-label="Close notifications">×</button></div></div><div id="notificationList" class="notification-list"><p class="notification-empty">Loading your updates…</p></div></section>';
 host.append(wrap);
 const bell=wrap.querySelector("#notificationBell"),popover=wrap.querySelector("#notificationPopover"),list=wrap.querySelector("#notificationList"),count=wrap.querySelector("#notificationCount"),markAll=wrap.querySelector("#notificationMarkAll");
 let user=null,channel=null,busy=false,refreshTimer=null;
 const close=()=>{popover.hidden=true;bell.setAttribute("aria-expanded","false");};
 bell.addEventListener("click",()=>{const opening=popover.hidden;popover.hidden=!opening;bell.setAttribute("aria-expanded",String(opening));if(opening)load();});
 wrap.querySelector("#notificationClose").addEventListener("click",close);
 markAll.addEventListener("click",markEverythingRead);
 document.addEventListener("click",event=>{if(!wrap.contains(event.target))close();});
 async function load(){
  if(!user||busy)return;
  busy=true;
  const {data,error}=await client.from("notifications").select("id,actor_id,notification_type,created_at,read_at").eq("recipient_id",user.id).order("created_at",{ascending:false}).limit(30);
  busy=false;
  if(error){list.innerHTML='<p class="notification-empty">Your updates could not load right now. Please try again.</p>';return;}
  const rows=data||[],unread=rows.filter(row=>!row.read_at).length;
  count.hidden=unread===0;count.textContent=unread>9?"9+":String(unread);
  markAll.disabled=unread===0;
  if(!rows.length){list.innerHTML='<div class="notification-empty"><span>✦</span><b>All quiet for now.</b><p>When someone follows you, you’ll see it here.</p></div>';return;}
  const actorIds=[...new Set(rows.map(row=>row.actor_id).filter(Boolean))];
  let people=[];
  if(actorIds.length){
   const response=await client.from("public_reader_profiles").select("id,username,display_name,avatar_emoji").in("id",actorIds);
   people=response.data||[];
  }
  const peopleById=new Map(people.map(person=>[person.id,person]));
  list.innerHTML=rows.map(row=>{
   const person=peopleById.get(row.actor_id);
   const actor=person&&person.username?'<a href="member.html?u='+encodeURIComponent(person.username)+'">'+esc(person.display_name||"A reader")+'</a>':"A reader";
   const avatar=person?.avatar_emoji||"💜";
   const date=new Date(row.created_at);
   const when=Number.isNaN(date.getTime())?"":date.toLocaleString(undefined,{dateStyle:"medium",timeStyle:"short"});
   const message=row.notification_type==="new_follower"?"started following you.":"sent you an update.";
   return '<article class="notification-item '+(!row.read_at?"unread":"")+'" data-notice="'+esc(row.id)+'"><span class="notification-avatar">'+esc(avatar)+'</span><div><p>'+actor+' '+message+'</p><small>'+esc(when)+'</small></div><span class="notification-unread-dot"></span></article>';
  }).join("");
  list.querySelectorAll("[data-notice]").forEach(item=>{
   item.addEventListener("click",async event=>{
    const link=event.target.closest("a");
    if(link)event.preventDefault();
    const {error:markError}=await client.from("notifications").update({read_at:new Date().toISOString()}).eq("id",item.dataset.notice).eq("recipient_id",user.id);
    if(markError){if(link)window.location.href=link.href;return;}
    item.classList.remove("unread");item.querySelector(".notification-unread-dot")?.remove();
    const current=Number(count.textContent)||0;
    if(current<=1){count.hidden=true;count.textContent="";}else count.textContent=String(current-1);
    if(link)window.location.href=link.href;
   });
  });
 }
 async function markEverythingRead(){
  if(!user||markAll.disabled)return;
  markAll.disabled=true;markAll.textContent="Saving…";
  const {error}=await client.from("notifications").update({read_at:new Date().toISOString()}).eq("recipient_id",user.id).is("read_at",null);
  markAll.textContent="Mark all read";
  if(error){markAll.disabled=false;list.insertAdjacentHTML("afterbegin",'<p class="notification-action-error" role="status">Could not mark updates as read. Please try again.</p>');return;}
  await load();
 }
 async function setUser(nextUser){
  if(channel){await client.removeChannel(channel);channel=null;}
  user=nextUser||null;
  if(!user){wrap.hidden=true;close();count.hidden=true;return;}
  wrap.hidden=false;
  await load();
  channel=client.channel("solvera-notifications-"+user.id)
   .on("postgres_changes",{event:"INSERT",schema:"public",table:"notifications",filter:"recipient_id=eq."+user.id},()=>{
    if(refreshTimer)clearTimeout(refreshTimer);
    refreshTimer=setTimeout(load,250);
   }).subscribe();
 }
 client.auth.getUser().then(({data,error})=>{if(!error)setUser(data?.user||null);});
 client.auth.onAuthStateChange((_event,session)=>{setUser(session?.user||null);});
})();