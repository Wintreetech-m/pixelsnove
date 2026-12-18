import mongoose from 'mongoose';
const schema=new mongoose.Schema({userId:{type:mongoose.Schema.Types.ObjectId,ref:'User',required:true},gameId:{type:mongoose.Schema.Types.ObjectId,ref:'Game',required:true},score:{type:Number,required:true,min:0},updatedAt:{type:Date,default:Date.now}},{versionKey:false});
schema.index({gameId:1,score:-1});schema.index({userId:1,gameId:1},{unique:true});
export default mongoose.model('Leaderboard',schema);
