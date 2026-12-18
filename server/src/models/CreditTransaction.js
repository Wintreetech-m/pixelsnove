import mongoose from 'mongoose';
const schema=new mongoose.Schema({userId:{type:mongoose.Schema.Types.ObjectId,ref:'User',required:true,index:true},type:{type:String,enum:['daily_reward','game_reward','purchase','spend','refund'],required:true},amount:{type:Number,required:true},description:{type:String,required:true},reference:{type:String,required:true,unique:true},createdAt:{type:Date,default:Date.now,index:true}},{versionKey:false});
export default mongoose.model('CreditTransaction',schema);
