import { Router } from 'express';
import { createHash,createHmac,randomBytes,randomUUID,timingSafeEqual } from 'node:crypto';
import { mongoEnabled } from '../config/environment.js';
import { LEVEL_POINTS, POINT_GAME_LEVELS, isPointGameLevel } from '../../../shared/arcadePoints.mjs';
import { debitLevelPoints, setUserPoints } from '../services/memoryStore.js';
import { mailConfigured, sendAfterSave } from '../services/mail.js';
import { games,packages,rewardSettings,users,transactions,payments,progress,dailyClaims,contactMessages,hashPassword,verifyPassword,publicUser,txn,newUser,persistStore } from '../services/memoryStore.js';

const router=Router();
const secret = process.env.JWT_SECRET || randomBytes(32);
export function bootstrapAdmin() {
  if (!process.env.ADMIN_EMAIL || !process.env.ADMIN_PASSWORD) return;
  const email = process.env.ADMIN_EMAIL.trim().toLowerCase();
  if (!users.some(user => user.email === email)) {
    newUser({ username: 'PixelsnoveAdmin', email, passwordHash: hashPassword(process.env.ADMIN_PASSWORD), role: 'admin' });
  }
}
if (!mongoEnabled && process.env.NODE_ENV !== 'production') bootstrapAdmin();
function sign(user){const now=Math.floor(Date.now()/1000),payload=Buffer.from(JSON.stringify({sub:user.id,role:user.role,version:user.sessionVersion??0,iat:now,exp:now+60*60*24*7})).toString('base64url'),head=Buffer.from(JSON.stringify({alg:'HS256',typ:'JWT'})).toString('base64url'),body=`${head}.${payload}`,sig=createHmac('sha256',secret).update(body).digest('base64url');return `${body}.${sig}`;}
function auth(req,res,next){try{const token=(req.headers.authorization||'').replace(/^Bearer\s+/i,'');const[head,payload,sig]=token.split('.');const expected=createHmac('sha256',secret).update(`${head}.${payload}`).digest();const actual=Buffer.from(sig,'base64url');if(actual.length!==expected.length||!timingSafeEqual(actual,expected))throw Error();const claims=JSON.parse(Buffer.from(payload,'base64url'));if(claims.exp<Date.now()/1000)throw Error();req.user=users.find(u=>u.id===claims.sub);if(!req.user||(claims.version??0)!==(req.user.sessionVersion??0))throw Error();next();}catch{res.status(401).json({error:'Authentication required'});}}
const admin=(req,res,next)=>req.user?.role==='admin'?next():res.status(403).json({error:'Administrator access required'});
const utcDay=()=>new Date().toISOString().slice(0,10);
const validEmail = email => email.length <= 254 && /^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(email);
const resetDigest = token => createHash('sha256').update(token).digest('hex');

router.post('/auth/register',(req,res)=>{
  const username=String(req.body.username||'').trim(),email=String(req.body.email||'').trim().toLowerCase(),password=String(req.body.password||'');
  if (username.length<3||username.length>24||!validEmail(email)||password.length<8||password.length>128) {
    return res.status(400).json({error:'Enter a username, valid email, and a password of 8 to 128 characters.'});
  }
  if(users.some(u=>u.email===email||u.username.toLowerCase()===username.toLowerCase()))return res.status(409).json({error:'Username or email is already in use.'});
  const user=newUser({username,email,passwordHash:hashPassword(password)});
  sendAfterSave(res, 'welcome', { to: { address: email }, subject: 'Welcome to Pixelsnove',
    text: `Hi ${username},\n\nYour Pixelsnove account is ready. Sign in to see your starter Points and play.\n\nReply to this email if you need help.` });
  res.status(201).json({token:sign(user),user:publicUser(user)});
});

router.post('/auth/forgot-password', (req, res) => {
  const email = String(req.body?.email ?? '').trim().toLowerCase();
  if (!validEmail(email)) return res.status(400).json({ error: 'Enter a valid email address.' });
  const configuredOrigin = process.env.CLIENT_ORIGIN?.split(',')[0] || '';
  const origin = URL.canParse(configuredOrigin) ? new URL(configuredOrigin) : null;
  if (!mailConfigured() || origin?.protocol !== 'https:') {
    return res.status(503).json({ error: 'Password reset email is unavailable. Contact support for help.' });
  }
  const user = users.find(account => account.email === email);
  const now = Date.now();
  if (user && now - (user.passwordReset?.requestedAt ?? 0) >= 120_000) {
    const token = randomBytes(32).toString('base64url');
    user.passwordReset = { digest: resetDigest(token), requestedAt: now, expiresAt: now + 30 * 60_000 };
    persistStore();
    const link = new URL('/reset-password', origin.origin);
    link.hash = `token=${token}`;
    sendAfterSave(res, 'password reset', { to: { address: email }, subject: 'Reset your Pixelsnove password',
      text: `Open this link within 30 minutes to choose a new password:\n${link.href}\n\nIf you did not request this change, you can ignore this email.` });
  }
  res.status(202).json({ message: 'If the address matches a Pixelsnove account, a reset link will be sent.' });
});

router.post('/auth/reset-password', (req, res) => {
  const { token, password } = req.body ?? {};
  if (typeof password !== 'string' || password.length < 8 || password.length > 128) {
    return res.status(400).json({ error: 'Choose a password of 8 to 128 characters.' });
  }
  const digest = typeof token === 'string' && /^[\w-]{43}$/.test(token) ? resetDigest(token) : null;
  const user = digest && users.find(account => account.passwordReset?.digest === digest);
  if (!user || user.passwordReset.expiresAt <= Date.now()) {
    return res.status(400).json({ error: 'This reset link is invalid or expired. Request a new link.' });
  }
  user.passwordHash = hashPassword(password);
  user.sessionVersion = (user.sessionVersion ?? 0) + 1;
  delete user.passwordReset;
  persistStore();
  sendAfterSave(res, 'password changed', { to: { address: user.email }, subject: 'Your Pixelsnove password changed',
    text: 'Your Pixelsnove password was changed. If you did not make this change, contact support.' });
  res.json({ message: 'Password updated. Sign in with your new password.' });
});
router.post('/auth/login',(req,res)=>{const email=String(req.body.email||'').trim().toLowerCase(),password=String(req.body.password||''),user=users.find(u=>u.email===email);if(!user||!verifyPassword(password,user.passwordHash))return res.status(401).json({error:'Email or password is incorrect.'});res.json({token:sign(user),user:publicUser(user)});});
router.get('/auth/me',auth,(req,res)=>res.json({user:publicUser(req.user)}));
router.get('/users/profile',auth,(req,res)=>res.json({user:publicUser(req.user)}));
router.put('/users/profile',auth,(req,res)=>{const username=String(req.body.username||req.user.username).trim();if(username.length<3||username.length>24)return res.status(400).json({error:'Username must be 3 to 24 characters.'});if(users.some(u=>u.id!==req.user.id&&u.username.toLowerCase()===username.toLowerCase()))return res.status(409).json({error:'Username is already in use.'});req.user.username=username;req.user.avatar=String(req.body.avatar||req.user.avatar).slice(0,300);persistStore();res.json({user:publicUser(req.user)});});
router.get('/games',(_req,res)=>res.json({games:games.filter(g=>g.status==='published')}));router.get('/games/:slug',(req,res)=>{const game=games.find(g=>g.slug===req.params.slug&&g.status==='published');game?res.json({game}):res.status(404).json({error:'Game not found'});});
router.get('/games/:slug/progress',auth,(req,res)=>res.json({progress:progress.find(p=>p.userId===req.user.id&&p.slug===req.params.slug)||null}));
router.post('/games/:slug/save-progress',auth,(req,res)=>{const {score=0,level=1,duration=0,state={}}=req.body;const game=games.find(g=>g.slug===req.params.slug);if(!game)return res.status(404).json({error:'Game not found'});const validLevel=POINT_GAME_LEVELS[game.slug]===null?isPointGameLevel(game.slug,level):Number.isFinite(level)&&level>=1&&level<=100;if(!Number.isFinite(score)||score<0||score>1000000||!validLevel||!Number.isFinite(duration)||duration<5||duration>86400||score>duration*120+100)return res.status(400).json({error:'Game result failed validation.'});let p=progress.find(x=>x.userId===req.user.id&&x.slug===game.slug);let firstPlay=false;if(!p){p={userId:req.user.id,slug:game.slug,plays:0,highestScore:0,level:1,completedLevels:[],playtime:0,state:{}};firstPlay=true;progress.push(p);}p.plays++;p.highestScore=Math.max(p.highestScore,Math.floor(score));p.level=Math.max(p.level,Math.floor(level));p.playtime+=Math.floor(duration);p.state=JSON.stringify(state).length<10000?state:{};req.user.experience+=Math.max(1,Math.floor(score/4));req.user.playerLevel=1+Math.floor(req.user.experience/250);if(firstPlay){req.user.credits+=rewardSettings.firstGame;txn(req.user.id,'game_reward',rewardSettings.firstGame,'First game completion','first-game'+req.user.id+'-'+game.slug);req.user.achievements||=[];if(!req.user.achievements.includes('first-game'))req.user.achievements.push('first-game');}const played=new Set(progress.filter(x=>x.userId===req.user.id).map(x=>x.slug));if(played.size===games.length&&!req.user.achievements?.includes('arcade-explorer')){req.user.achievements||=[];req.user.achievements.push('arcade-explorer');req.user.credits+=rewardSettings.arcadeExplorer;txn(req.user.id,'game_reward',rewardSettings.arcadeExplorer,'Arcade Explorer achievement','achievement-explorer-'+req.user.id);}persistStore();res.json({progress:p,user:publicUser(req.user)});});
router.post('/games/:slug/complete-level', auth, (req, res) => {
  const { slug } = req.params;
  const { runId, level } = req.body ?? {};
  if (!isPointGameLevel(slug, level) ||
      typeof runId !== 'string' || !/^[a-f0-9-]{36}$/i.test(runId)) {
    return res.status(400).json({ error: 'Invalid level completion.' });
  }
  const game = games.find(entry => entry.slug === slug);
  const debit = debitLevelPoints(req.user, `${slug}:${runId}:${level}`, `${game.name} Ã‚Â· Level ${level} cleared`);
  if (!debit) return res.status(409).json({ error: `A level clear requires ${LEVEL_POINTS} Points.`, balance: req.user.credits });
  res.json({ balance: debit.balance });
});
router.get('/credits/balance',auth,(req,res)=>res.json({credits:req.user.credits}));router.get('/credits/transactions',auth,(req,res)=>res.json({transactions:transactions.filter(t=>t.userId===req.user.id)}));
router.post('/credits/claim-daily-reward',auth,(req,res)=>{const key=`${req.user.id}:${utcDay()}`;if(dailyClaims.has(key))return res.status(409).json({error:'Daily reward already claimed for this UTC day.'});dailyClaims.add(key);req.user.credits+=10;txn(req.user.id,'daily_reward',10,'Daily login reward',key);const d=new Date(),next=new Date(Date.UTC(d.getUTCFullYear(),d.getUTCMonth(),d.getUTCDate()+1));res.json({credits:req.user.credits,amount:10,nextAvailableAt:next.toISOString()});});
const storeItems=[{id:'field-kit',name:'Explorer Badge',description:'A profile cosmetic for adventurous players.',cost:30},{id:'builder-pack',name:'Kingdom Crest',description:'A profile cosmetic celebrating your realm.',cost:25},{id:'lucky-charm',name:'Lucky Charm',description:'A cosmetic keepsake for your player profile.',cost:50}];
router.get('/credits/store',(_req,res)=>res.json({items:storeItems}));
router.post('/credits/spend',auth,(req,res)=>{const item=storeItems.find(x=>x.id===req.body.itemId);if(!item)return res.status(400).json({error:'Invalid store item.'});if(req.user.inventory?.includes(item.id))return res.status(409).json({error:'You already own this item.'});if(req.user.credits<item.cost)return res.status(409).json({error:'Not enough credits.'});req.user.credits-=item.cost;req.user.inventory||=[];req.user.inventory.push(item.id);txn(req.user.id,'spend',-item.cost,`Purchased ${item.name}`,`spend:${req.user.id}:${item.id}`);res.json({user:publicUser(req.user),item});});
router.get('/payments/packages',(_req,res)=>res.json({packages:packages.filter(p=>p.isActive!==false)}));router.post('/payments/demo/create',auth,(req,res)=>{const pack=packages.find(p=>p.id===req.body.packageId&&p.isActive!==false);if(!pack)return res.status(400).json({error:'Invalid credit package.'});const payment={transactionId:`PX-${randomUUID()}`,userId:req.user.id,packageId:pack.id,packageName:pack.name,credits:pack.credits,status:'pending',createdAt:new Date().toISOString()};payments.push(payment);persistStore();res.status(201).json({payment});});
router.post('/payments/demo/complete',auth,(req,res)=>{const payment=payments.find(p=>p.transactionId===req.body.transactionId&&p.userId===req.user.id);if(!payment)return res.status(404).json({error:'Demo payment not found.'});if(payment.status!=='pending')return res.status(409).json({error:'Payment is already finalized.'});const outcome=['completed','failed','cancelled'].includes(req.body.outcome)?req.body.outcome:'failed';payment.status=outcome;payment.completedAt=new Date().toISOString();if(outcome==='completed'){req.user.credits+=payment.credits;txn(req.user.id,'demo_purchase',payment.credits,payment.packageName,payment.transactionId);}persistStore();res.json({payment,credits:req.user.credits});});
router.get('/payments/history',auth,(req,res)=>res.json({payments:payments.filter(p=>p.userId===req.user.id)}));router.get('/payments/:transactionId',auth,(req,res)=>{const p=payments.find(x=>x.transactionId===req.params.transactionId&&x.userId===req.user.id);p?res.json({payment:p}):res.status(404).json({error:'Payment not found.'});});
router.get('/leaderboard',(_req,res)=>res.json({leaderboard:[...progress].sort((a,b)=>b.highestScore-a.highestScore).slice(0,50).map(p=>({...p,username:users.find(u=>u.id===p.userId)?.username||'Player'}))}));router.get('/leaderboard/:gameSlug',(req,res)=>res.json({leaderboard:progress.filter(p=>p.slug===req.params.gameSlug).sort((a,b)=>b.highestScore-a.highestScore).slice(0,50).map(p=>({...p,username:users.find(u=>u.id===p.userId)?.username||'Player'}))}));
router.get('/achievements',(_req,res)=>res.json({achievements:[{id:'first-game',name:'First Steps',description:'Finish your first game run.',reward:rewardSettings.firstGame},{id:'arcade-explorer',name:'Arcade Explorer',description:'Play all six games.',reward:rewardSettings.arcadeExplorer}]}));router.get('/achievements/my-achievements',auth,(req,res)=>res.json({achievements:(req.user.achievements||[]).map(id=>({id,unlockedAt:req.user.updatedAt||req.user.createdAt}))}));
router.post('/contact',(req,res)=>{
  const body=req.body ?? {};
  const {name,email,subject,message}=Object.fromEntries(
    ['name','email','subject','message'].map(key => [key,typeof body[key]==='string' ? body[key].trim() : ''])
  );
  if(name.length<2||name.length>80||!validEmail(email)||
     subject.length<3||subject.length>120||message.length<10||message.length>3000){
    return res.status(400).json({error:'Enter a valid name, reply email, subject, and message.'});
  }
  const entry={id:randomUUID(),name,email,subject,message,createdAt:new Date().toISOString()};
  contactMessages.unshift(entry);
  try{ persistStore(); }
  catch {
    contactMessages.shift();
    return res.status(503).json({error:'The message could not be stored. Please try again.'});
  }
  const reference = entry.id.slice(0,8);
  sendAfterSave(res, 'contact', { to: { address: process.env.SMTP_USER }, replyTo: { address: email },
    subject: `Pixelsnove contact ${reference}`,
    text: `From: ${name}\nReply email: ${email}\nSubject: ${subject}\n\n${message}` });
  return res.status(201).json({reference});
});

router.get('/admin/contact',auth,admin,(_req,res)=>{
  res.set('Cache-Control','no-store').json({messages:contactMessages});
});

router.get('/admin/dashboard',auth,admin,(_req,res)=>res.json({users:users.length,activeUsers:users.length,games:games.length,payments:payments.length,transactions:transactions.length}));
router.put('/admin/users/:id/points', auth, admin, (req, res) => {
  const { balance, amount, expectedBalance } = req.body ?? {};
  const target = amount === undefined ? balance : expectedBalance + amount;
  if (!Number.isSafeInteger(target) || target < 0 || !Number.isSafeInteger(expectedBalance) || expectedBalance < 0 ||
      (amount !== undefined && (!Number.isSafeInteger(amount) || amount < 1 || balance !== undefined))) {
    return res.status(400).json({ error: 'Enter a non-negative whole number of Points.' });
  }
  const user = users.find(entry => entry.id === req.params.id);
  if (!user) return res.status(404).json({ error: 'Player account not found.' });
  if (user.credits !== expectedBalance) {
    return res.status(409).json({ error: 'The balance changed. Review the current balance before saving again.', user: publicUser(user) });
  }

  setUserPoints(user, target, req.user.id);
  res.json({ user: publicUser(user) });
});
router.get('/admin/users',auth,admin,(_req,res)=>res.json({users:users.map(publicUser)}));router.get('/admin/games',auth,admin,(_req,res)=>res.json({games}));router.get('/admin/transactions',auth,admin,(_req,res)=>res.json({transactions}));router.get('/admin/payments',auth,admin,(_req,res)=>res.json({payments}));
router.get('/admin/rewards',auth,admin,(_req,res)=>res.json({rewards:rewardSettings,dailyLoginReward:10}));
router.put('/admin/rewards',auth,admin,(req,res)=>{for(const key of ['firstGame','arcadeExplorer']){if(req.body[key]!==undefined){const n=Number(req.body[key]);if(!Number.isInteger(n)||n<0||n>10000)return res.status(400).json({error:`${key} must be a whole number from 0 to 10000.`});rewardSettings[key]=n;}}persistStore();res.json({rewards:rewardSettings,dailyLoginReward:10});});
router.get('/admin/packages',auth,admin,(_req,res)=>res.json({packages}));
router.post('/admin/packages',auth,admin,(req,res)=>{const name=String(req.body.name||'').trim(),credits=Number(req.body.credits);if(name.length<3||name.length>50||!Number.isInteger(credits)||credits<1||credits>1000000)return res.status(400).json({error:'Enter a package name and valid credit amount.'});const p={id:randomUUID(),name,description:String(req.body.description||'').slice(0,240),price:0,currency:'DEMO',credits,isActive:req.body.isActive!==false,displayOrder:packages.length+1};packages.push(p);persistStore();res.status(201).json({package:p});});
router.put('/admin/packages/:id',auth,admin,(req,res)=>{const p=packages.find(x=>x.id===req.params.id);if(!p)return res.status(404).json({error:'Package not found.'});if(req.body.name!==undefined)p.name=String(req.body.name).trim().slice(0,50);if(req.body.description!==undefined)p.description=String(req.body.description).slice(0,240);if(req.body.credits!==undefined){const n=Number(req.body.credits);if(!Number.isInteger(n)||n<1||n>1000000)return res.status(400).json({error:'Invalid credit amount.'});p.credits=n;}if(req.body.isActive!==undefined)p.isActive=Boolean(req.body.isActive);persistStore();res.json({package:p});});
router.put('/admin/games/:slug',auth,admin,(req,res)=>{const game=games.find(x=>x.slug===req.params.slug);if(!game)return res.status(404).json({error:'Game not found.'});if(['published','disabled','draft'].includes(req.body.status))game.status=req.body.status;persistStore();res.json({game});});
export default router;







