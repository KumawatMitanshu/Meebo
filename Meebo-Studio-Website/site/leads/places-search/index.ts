// Deploy with verify_jwt=false because every request is independently verified
// against Supabase Auth and the database allowlist. Never expose Places key.
Deno.serve(async (req: Request) => {
  const origin=req.headers.get('Origin')||'';
  const permitted=['https://meebostudio.com','https://www.meebostudio.com'].includes(origin) || /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin);
  const cors={'Access-Control-Allow-Origin':permitted?origin:'https://www.meebostudio.com','Access-Control-Allow-Headers':'authorization, x-client-info, apikey, content-type','Access-Control-Allow-Methods':'POST, OPTIONS','Vary':'Origin','Content-Type':'application/json','Cache-Control':'no-store'};
  const reply=(o:unknown,status=200)=>new Response(JSON.stringify(o),{status,headers:cors});
  if(req.method==='OPTIONS')return new Response(null,{status:204,headers:cors});
  if(req.method!=='POST')return reply({error:'Method not allowed'},405);
  if(origin&&!permitted)return reply({error:'Origin not allowed'},403);
  const auth=req.headers.get('Authorization')||'',url=Deno.env.get('SUPABASE_URL'),key=Deno.env.get('SUPABASE_ANON_KEY')||Deno.env.get('SUPABASE_PUBLISHABLE_KEY');
  if(!url||!key||!/^Bearer \S+$/.test(auth))return reply({error:'Not authorised'},401);
  try {
    const hdr={apikey:key,Authorization:auth,'Content-Type':'application/json'};
    const verified=await fetch(url+'/auth/v1/user',{headers:hdr});
    if(!verified.ok)return reply({error:'Not authorised'},401);
    const allowed=await fetch(url+'/rest/v1/rpc/is_allowed',{method:'POST',headers:hdr,body:'{}'});
    if(!allowed.ok||(await allowed.json())!==true)return reply({error:'This tool is private'},403);
    const input=await req.json();
    const google=Deno.env.get('GOOGLE_PLACES_API_KEY');
    if(input.check===true)return reply({enabled:!!google});
    if(!google)return reply({error:'Google Places search is not configured'},503);
    const query=String(input.query||'').trim();
    if(query.length<3||query.length>180)return reply({error:'Enter a valid search query'},400);
    const places=await fetch('https://places.googleapis.com/v1/places:searchText',{method:'POST',headers:{'Content-Type':'application/json','X-Goog-Api-Key':google,'X-Goog-FieldMask':'places.displayName,places.formattedAddress,places.googleMapsUri,places.websiteUri,places.rating,places.userRatingCount,places.nationalPhoneNumber'},body:JSON.stringify({textQuery:query,pageSize:20})});
    if(!places.ok)return reply({error:'Places search failed. Check API access and quota.'},502);
    const result=await places.json();
    const results=(result.places||[]).map((p:any)=>({business_name:p.displayName?.text||'',address:p.formattedAddress||null,google_maps_url:p.googleMapsUri||null,website_url:p.websiteUri||null,google_rating:p.rating??null,google_reviews_count:p.userRatingCount??null,phone:p.nationalPhoneNumber||null})).filter((x:any)=>x.business_name);
    return reply({results});
  }catch{return reply({error:'Unable to complete search'},500);}
});
