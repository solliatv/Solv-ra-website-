/* Public browser client. Publishable key is safe to expose only with RLS enabled. */
(function(){
 const URL="https://sbeoiufpxgtdskwacten.supabase.co";
 const KEY="sb_publishable_9oM6JOEuct6ZEC9royQJ6A_Wo6Ro7-h";
 if(!window.supabase){console.error("SOLVÉRA: Supabase client library did not load.");return;}
 window.solveraSupabase=window.supabase.createClient(URL,KEY);
})();