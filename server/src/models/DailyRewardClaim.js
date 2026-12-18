import mongoose from 'mongoose';
const schema=new mongoose.Schema({userId:{type:mongoose.Schema.Types.ObjectId,ref:'User',required:true},rewardDate:{type:String,required:true},amount:{type:Number,required:true,default:10},claimedAt:{type:Date,default:Date.now}},{versionKey:false});
schema.index({userId:1,rewardDate:1},{unique:true});
export default mongoose.model('DailyRewardClaim',schema);
