import mongoose from 'mongoose';
const schema=new mongoose.Schema({name:{type:String,required:true},description:{type:String,required:true},reward:{type:Number,min:0,default:0},criteria:{type:mongoose.Schema.Types.Mixed,default:{}}},{timestamps:true});
export default mongoose.model('Achievement',schema);
