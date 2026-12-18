import { randomUUID, scryptSync, timingSafeEqual } from 'node:crypto';
import { mkdirSync,readFileSync,renameSync,writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname } from 'node:path';
import { grantStarterPoints, LEVEL_POINTS, levelPointDebit } from '../../../shared/arcadePoints.mjs';
import { mongoEnabled } from '../config/environment.js';

export const games=[
  ['kingdom-builder','Kingdom Builder','Strategy','Build a growing 2D kingdom.'],
  ['racing-rivals','Racing Rivals','Racing','Race through traffic and dodge rival cars.'],
  ['zombie-survival','Zombie Survival','Survival','Survive increasingly dangerous zombie waves.'],
  ['puzzle-master','Puzzle Master','Puzzle','Match colors and clear the puzzle board.'],
  ['treasure-hunt','Treasure Hunt','Adventure','Explore a map and discover hidden relics.'],
  ['tower-defense','Tower Defense','Defense','Place towers and stop enemy waves.']
].map(([slug,name,category,description])=>({slug,name,category,description,status:'published'}));
export const packages=[{id:'starter',name:'Starter Pack',description:'A small demo credit bundle.',price:0,currency:'DEMO',credits:100,isActive:true,displayOrder:1},{id:'adventurer',name:'Adventurer Pack',description:'A medium demo credit bundle.',price:0,currency:'DEMO',credits:550,isActive:true,displayOrder:2},{id:'legend',name:'Legend Pack',description:'A large demo credit bundle.',price:0,currency:'DEMO',credits:1400,isActive:true,displayOrder:3}];
export const rewardSettings={firstGame:5,arcadeExplorer:25};
export const users=[];export const transactions=[];export const payments=[];export const progress=[];export const dailyClaims=new Set();
export const contactMessages=[];
const storeFile=process.env.PIXELSNOVE_STORE_PATH || fileURLToPath(new URL('../../data/store.json',import.meta.url));
let dirty = false;

export function storeSnapshot() {
  return { users, transactions, payments, progress, packages, games, rewardSettings, contactMessages, dailyClaims: [...dailyClaims] };
}

const defaults = structuredClone(storeSnapshot());

export function loadStore(saved) {
  const state = { ...structuredClone(defaults), ...saved };
  for (const [target, records] of [
    [users, state.users], [transactions, state.transactions], [payments, state.payments],
    [progress, state.progress], [contactMessages, state.contactMessages], [packages, state.packages],
  ]) {
    target.length = 0;
    for (const record of records) target.push(record);
  }
  for (const game of games) {
    Object.assign(game, defaults.games.find(entry => entry.slug === game.slug), state.games.find(entry => entry.slug === game.slug));
  }
  Object.assign(rewardSettings, defaults.rewardSettings, state.rewardSettings);
  dailyClaims.clear();
  for (const claim of state.dailyClaims) dailyClaims.add(claim);
  users.forEach(grantStarterPoints);
  dirty = false;
}

if (!mongoEnabled) {
  try {
    loadStore(JSON.parse(readFileSync(storeFile, 'utf8')));
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
  }
}

export function storeNeedsWrite() {
  return dirty;
}

export function persistStore() {
  if (mongoEnabled) {
    dirty = true;
    return;
  }
  mkdirSync(dirname(storeFile), { recursive: true });
  const temp = `${storeFile}.tmp`;
  writeFileSync(temp, JSON.stringify(storeSnapshot()), 'utf8');
  renameSync(temp, storeFile);
}
export function hashPassword(password,salt=randomUUID()){return `${salt}:${scryptSync(password,salt,64).toString('hex')}`;}
export function verifyPassword(password,encoded){const[salt,hash]=encoded.split(':');const actual=scryptSync(password,salt,64);const expected=Buffer.from(hash,'hex');return actual.length===expected.length&&timingSafeEqual(actual,expected);}
export function publicUser(u){const{passwordHash,passwordReset,sessionVersion,...safe}=u;return safe;}
export function txn(userId,type,amount,description,reference=randomUUID()){transactions.unshift({id:randomUUID(),userId,type,amount,description,reference,createdAt:new Date().toISOString()});persistStore();}

export function newUser({username,email,passwordHash,role='player'}){
  const user={id:randomUUID(),username,email,passwordHash,avatar:'',role,credits:0,experience:0,playerLevel:1,inventory:[],achievements:[],createdAt:new Date().toISOString()};
  grantStarterPoints(user);
  users.push(user);
  try {
    persistStore();
  } catch (error) {
    users.pop();
    throw error;
  }
  return user;
}

export function debitLevelPoints(user, reference, description) {
  const previousBalance = user.credits;
  const alreadyCharged = transactions.some(entry => entry.userId === user.id && entry.type === 'level_clear' && entry.reference === reference);
  const debit = levelPointDebit(previousBalance, alreadyCharged);
  if (!debit?.charged) return debit;
  user.credits = debit.balance;
  try {
    txn(user.id, 'level_clear', -LEVEL_POINTS, description, reference);
  } catch (error) {
    transactions.shift();
    user.credits = previousBalance;
    throw error;
  }
  return debit;
}

export function setUserPoints(user, balance, adminId) {
  const previous = user.credits;
  if (balance === previous) return;
  user.credits = balance;
  try {
    txn(user.id, 'admin_adjustment', balance - previous, 'Points adjusted by support', `admin:${adminId}:${randomUUID()}`);
  } catch (error) {
    transactions.shift();
    user.credits = previous;
    throw error;
  }
}

