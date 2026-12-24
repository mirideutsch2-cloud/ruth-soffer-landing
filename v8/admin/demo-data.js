/* demo branch only: made-up enquiries, no server and no sign-in. ?state=empty|401|503|502 shows the other cases, ?fail makes marking fail */
(function(){const now=Date.now(),h=36e5,q=new URLSearchParams(location.search),state=q.get("state");
const both="איפור קבוע לגבות ולשפתיים",b="איפור קבוע לגבות",l="איפור קבוע לשפתיים",D="חזרתי אליה",R="ליצור קשר שוב";
const leads=[["נועה לדוגמה",.4,"050-0000001",both,"noa@example.com",""],["תמר לדוגמה",3,"0500000002",b,"",""],["אביגיל לדוגמה עם שם ארוך במיוחד",22,"050 000 0003",l,"avigail@example.com",R],["מיכל לדוגמה",51,"+972500000004",b,"",D],["שירה לדוגמה",120,"0500000005",both,"shira@example.com",D],["רבקה לדוגמה",400,"0500000006",l,"",D]].map(([name,ago,phone,kind,mail,status])=>({name,phone,kind,mail,status,at:new Date(now-ago*h).toISOString()}));
const url="https://docs.google.com/spreadsheets/",say=(s,o)=>new Response(JSON.stringify(o),{status:s});
Storage.prototype.getItem=()=>'{"token":"demo"}';
window.fetch=async(u,i={})=>{const s=+state;if(i.method==="PATCH"){await new Promise(r=>setTimeout(r,900));if(q.has("fail"))return say(502,{ok:false,error:"demo"});const m=JSON.parse(i.body);const x=leads.find(l=>l.at===m.at);x.status=m.status;return say(200,{ok:true})}
if(u.includes("list")&&s)return say(s,{ok:false,error:"demo"});return say(200,{ok:true,url,leads:state==="empty"?[]:leads.map(l=>({...l}))})};})();
