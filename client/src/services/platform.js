const KEY='pixelsnove.platform.v1',AUTH_KEY='pixelsnove.auth.v1',API=import.meta.env.VITE_API_URL||(import.meta.env.DEV?'http://localhost:4000/api':'/api');
const read=()=>{try{return JSON.parse(localStorage.getItem(KEY))||{users:[],payments:[],leaderboard:[]};}catch{return{users:[],payments:[],leaderboard:[]};}};
import { grantStarterPoints, LEVEL_POINTS, levelPointDebit } from '../../../shared/arcadePoints.mjs';

const write=db=>{localStorage.setItem(KEY,JSON.stringify(db));return db;};
const pub=u=>{if(!u)return null;const {password,passwordHash,...safe}=u;grantStarterPoints(safe);return safe;};
const cached=()=>{try{return JSON.parse(localStorage.getItem(AUTH_KEY))||null;}catch{return null;}};
const cacheAuth=d=>{localStorage.setItem(AUTH_KEY,JSON.stringify(d));return d.user;};
const token=()=>cached()?.token;
const req=async(path,{method='GET',body,auth=true}={})=>{const headers={'Content-Type':'application/json'};if(auth&&token())headers.Authorization=`Bearer ${token()}`;let response;try{response=await fetch(`${API}${path}`,{method,headers,body:body?JSON.stringify(body):undefined});}catch{const e=Error('API unavailable');e.offline=import.meta.env.DEV;throw e;}const data=await response.json().catch(()=>({}));if(!response.ok){const e=Error(data.error||'Request failed');e.status=response.status;e.data=data;throw e;}return data;};
const today=()=>new Date().toISOString().slice(0,10);
function current(db=read()){const u=db.users.find(x=>x.id===db.session);if(!u)throw Error('Please sign in to do that.');grantStarterPoints(u);return u;}
const encode=b=>btoa(String.fromCharCode(...new Uint8Array(b)));
async function passwordHash(password,salt=crypto.getRandomValues(new Uint8Array(16))){const key=await crypto.subtle.importKey('raw',new TextEncoder().encode(password),'PBKDF2',false,['deriveBits']);const bits=await crypto.subtle.deriveBits({name:'PBKDF2',salt,iterations:120000,hash:'SHA-256'},key,256);return `${encode(salt)}:${encode(bits)}`;}
async function passwordMatches(password,saved){const[salt,expected]=saved.split(':');const actual=await passwordHash(password,Uint8Array.from(atob(salt),c=>c.charCodeAt(0)));return actual.split(':')[1]===expected;}
async function localRegister({username,email,password}){const db=read();if(db.users.some(u=>u.email.toLowerCase()===email.toLowerCase()))throw Error('An account with this email already exists.');if(password.length<8)throw Error('Password must be at least 8 characters.');const u={id:crypto.randomUUID(),username:username.trim(),email:email.trim().toLowerCase(),passwordHash:await passwordHash(password),avatar:'',role:'player',credits:0,xp:0,level:1,createdAt:new Date().toISOString(),progress:{},achievements:[],transactions:[],lastDaily:null,inventory:[]};db.users.push(u);db.session=u.id;write(db);return pub(u);}
async function localLogin({email,password}){const db=read(),u=db.users.find(x=>x.email.toLowerCase()===email.toLowerCase());if(!u||!await passwordMatches(password,u.passwordHash||''))throw Error('Email or password is incorrect.');db.session=u.id;write(db);return pub(u);}
export const getSession=()=>cached()?.user||pub(read().users.find(u=>u.id===read().session)||null);
export async function refreshSession(){if(!token())return getSession();try{const out=await req('/auth/me');return cacheAuth({token:token(),user:out.user});}catch(e){if(e.status===401){localStorage.removeItem(AUTH_KEY);return null;}return getSession();}}
export async function register(data){try{const out=await req('/auth/register',{method:'POST',body:data,auth:false});return cacheAuth(out);}catch(e){if(!e.offline)throw e;return localRegister(data);}}
export async function login(data){try{const out=await req('/auth/login',{method:'POST',body:data,auth:false});return cacheAuth(out);}catch(e){if(!e.offline)throw e;return localLogin(data);}}
export function logout(){localStorage.removeItem(AUTH_KEY);const db=read();delete db.session;write(db);}
function setCachedUser(user){const a=cached();if(a){a.user=user;localStorage.setItem(AUTH_KEY,JSON.stringify(a));}return user;}

export function pointBalance(user) {
  return pub(user)?.credits ?? 0;
}

export async function chargeLevelPoints({ userId, slug, level, runId }) {
  const session = getSession();
  if (!userId || session?.id !== userId) throw Error('Sign in to use Points.');
  if (token()) {
    let data;
    try { data = await req(`/games/${slug}/complete-level`, { method: 'POST', body: { runId, level } }); }
    catch (error) {
      if (error.offline) throw Error('Points could not be updated. Reconnect and retry.');
      throw error;
    }
    const currentUser = getSession();
    if (currentUser?.id !== userId) throw Error('The player changed. Start a new run to continue.');
    return { balance: data.balance, user: setCachedUser({ ...currentUser, credits: data.balance, starterPointsGranted: true }) };
  }

  const reference = `${slug}:${runId}:${level}`;
  const charge = () => {
    const db = read();
    const player = current(db);
    if (player.id !== userId) throw Error('The player changed. Start a new run to continue.');
    const clears = player.pointClears ??= [];
    const debit = levelPointDebit(player.credits, clears.includes(reference));
    if (!debit) throw Error(`A level clear requires ${LEVEL_POINTS} Points.`);
    if (debit.charged) {
      clears.push(reference);
      player.credits = debit.balance;
      player.transactions.unshift({ id: reference, type: 'Level cleared', amount: -LEVEL_POINTS, note: `${slug} Ã‚Â· Level ${level}`, createdAt: new Date().toISOString() });
      write(db);
    }
    return { balance: debit.balance, user: pub(player) };
  };
  return navigator.locks ? navigator.locks.request(KEY, charge) : charge();
}
export async function claimDaily(){try{const out=await req('/credits/claim-daily-reward',{method:'POST',body:{}});const u={...getSession(),credits:out.credits};setCachedUser(u);return u;}catch(e){if(!e.offline)throw e;const db=read(),u=current(db),day=today();if(u.lastDaily===day)throw Error('You have already claimed today. Come back after 00:00 UTC.');u.lastDaily=day;u.credits+=10;u.transactions.unshift({id:crypto.randomUUID(),type:'Daily reward',amount:10,createdAt:new Date().toISOString(),note:'Daily login reward'});write(db);return pub(u);}}
export async function saveGame(slug,score,level=1,state={}){try{const out=await req(`/games/${slug}/save-progress`,{method:'POST',body:{score:Math.floor(score),level,duration:Math.max(5,Math.ceil(score/100)),state}});const user={...out.user,progress:{...(getSession()?.progress||{}),[slug]:{plays:out.progress.plays,best:out.progress.highestScore,level:out.progress.level,state:out.progress.state}}};return setCachedUser(user);}catch(e){if(!e.offline)throw e;const db=read(),u=current(db),old=u.progress[slug]||{plays:0,best:0,level:1};old.plays++;old.best=Math.max(old.best,Math.floor(score));old.level=Math.max(old.level,level);old.state=state;old.lastPlayed=new Date().toISOString();u.progress[slug]=old;u.xp+=Math.max(5,Math.floor(score/4));u.level=1+Math.floor(u.xp/250);u.achievements||=[];if(old.plays===1){u.credits+=5;u.achievements.push('first-game');u.transactions.unshift({id:crypto.randomUUID(),type:'First play bonus',amount:5,createdAt:new Date().toISOString(),note:'Welcome to the arcade'});}if(Object.keys(u.progress).length>=6&&!u.achievements.includes('arcade-explorer')){u.achievements.push('arcade-explorer');u.credits+=25;u.transactions.unshift({id:crypto.randomUUID(),type:'Achievement reward',amount:25,createdAt:new Date().toISOString(),note:'Arcade Explorer'});}db.leaderboard=db.leaderboard.filter(x=>!(x.userId===u.id&&x.slug===slug));db.leaderboard.push({userId:u.id,username:u.username,slug,score:old.best,updatedAt:new Date().toISOString()});write(db);return pub(u);}}
export async function buyDemo(packageId,result='success'){try{const created=await req('/payments/demo/create',{method:'POST',body:{packageId}});const outcome=result==='success'?'completed':result;const out=await req('/payments/demo/complete',{method:'POST',body:{transactionId:created.payment.transactionId,outcome}});if(out.credits!==undefined)setCachedUser({...getSession(),credits:out.credits});return out.payment;}catch(e){if(!e.offline)throw e;const db=read(),u=current(db),pack=packages.find(p=>p.id===packageId);if(!pack)throw Error('Credit package not found.');const payment={id:`PX-${Date.now()}-${Math.random().toString(36).slice(2,7).toUpperCase()}`,packageName:pack.name,credits:pack.credits,status:result==='success'?'completed':result,createdAt:new Date().toISOString()};db.payments.unshift({...payment,userId:u.id});if(result==='success'){u.credits+=pack.credits;u.transactions.unshift({id:payment.id,type:'Demo purchase',amount:pack.credits,createdAt:payment.createdAt,note:`${pack.name} (demo)`});}write(db);return payment;}}
export const packages=[{id:'starter',name:'Starter Pack',credits:100,price:0},{id:'adventurer',name:'Adventurer Pack',credits:550,price:0},{id:'legend',name:'Legend Pack',credits:1400,price:0}];
export async function getPackages(){try{return(await req('/payments/packages',{auth:false})).packages;}catch(e){if(!e.offline)throw e;return packages;}}
export const storeItems=[{id:'field-kit',name:'Explorer Badge',description:'A profile cosmetic for adventurous players.',cost:30},{id:'builder-pack',name:'Kingdom Crest',description:'A profile cosmetic celebrating your realm.',cost:25},{id:'lucky-charm',name:'Lucky Charm',description:'A cosmetic keepsake for your player profile.',cost:50}];
export async function purchaseItem(itemId){try{const out=await req('/credits/spend',{method:'POST',body:{itemId}});return setCachedUser(out.user);}catch(e){if(!e.offline)throw e;const db=read(),u=current(db),item=storeItems.find(x=>x.id===itemId);if(!item)throw Error('Store item not found.');u.inventory||=[];if(u.inventory.includes(itemId))throw Error('You already own this item.');if(u.credits<item.cost)throw Error('Not enough credits.');u.credits-=item.cost;u.inventory.push(itemId);u.transactions.unshift({id:crypto.randomUUID(),type:'Credits spent',amount:-item.cost,note:`Purchased ${item.name}`,createdAt:new Date().toISOString()});write(db);return pub(u);}}
export async function getPayments(){try{return(await req('/payments/history')).payments;}catch(e){if(!e.offline)throw e;const db=read(),u=current(db);return db.payments.filter(p=>p.userId===u.id);}}
export async function getTransactions(){try{return(await req('/credits/transactions')).transactions;}catch(e){if(!e.offline)throw e;return current(read()).transactions;}}
export async function getLeaderboard(slug='all'){try{return(await req(slug==='all'?'/leaderboard':`/leaderboard/${slug}`)).leaderboard;}catch(e){if(!e.offline)throw e;const db=read();return db.leaderboard.filter(x=>slug==='all'||x.slug===slug).sort((a,b)=>b.score-a.score).slice(0,50);}}
export async function getAllUsers(){return(await req('/admin/users')).users;}
export async function setAdminUserPoints(id, adjustment, expectedBalance) {
  const { user } = await req(`/admin/users/${encodeURIComponent(id)}/points`, {
    method: 'PUT',
    body: { ...adjustment, expectedBalance },
  });
  if (getSession()?.id === user.id) setCachedUser(user);
  return user;
}
export async function getAchievementData(){try{const [all,mine]=await Promise.all([req('/achievements',{auth:false}),req('/achievements/my-achievements')]);return{all:all.achievements,mine:mine.achievements};}catch(e){if(!e.offline)throw e;const u=current(read()),count=Object.keys(u.progress||{}).length;return{all:[{id:'first-game',name:'First Steps',description:'Finish your first game run.',reward:5},{id:'arcade-explorer',name:'Arcade Explorer',description:'Play all six games.',reward:25}],mine:count?[{id:'first-game',name:'First Steps',description:'Finish your first game run.',reward:5}]:[]};}}
export async function getAdminSettings(){const [packagesOut,rewardsOut]=await Promise.all([req('/admin/packages'),req('/admin/rewards')]);return{packages:packagesOut.packages,rewards:rewardsOut.rewards};}
export async function saveAdminRewardSettings(rewards){return req('/admin/rewards',{method:'PUT',body:rewards});}
export async function saveAdminPackage(id,patch){return req(`/admin/packages/${id}`,{method:'PUT',body:patch});}
export async function createAdminPackage(data){return req('/admin/packages',{method:'POST',body:data});}
export async function setAdminGameStatus(slug,status){return req(`/admin/games/${slug}`,{method:'PUT',body:{status}});}
export async function updateProfile(patch){try{const out=await req('/users/profile',{method:'PUT',body:patch});return setCachedUser(out.user);}catch(e){if(!e.offline)throw e;const db=read(),u=current(db);u.username=patch.username?.trim()||u.username;u.avatar=patch.avatar??u.avatar;write(db);return pub(u);}}


export const sendContactMessage = fields => req('/contact',{method:'POST',auth:false,body:fields});
export const getContactMessages = () => req('/admin/contact');
export const requestPasswordReset = email => req('/auth/forgot-password', { method: 'POST', auth: false, body: { email } });
export const resetPassword = (token, password) => req('/auth/reset-password', { method: 'POST', auth: false, body: { token, password } });
