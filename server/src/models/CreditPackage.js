import mongoose from 'mongoose';
const schema=new mongoose.Schema({name:{type:String,required:true},description:{type:String,default:''},price:{type:Number,min:0,default:0},currency:{type:String,default:'DEMO'},credits:{type:Number,required:true,min:1},isActive:{type:Boolean,default:true},displayOrder:{type:Number,default:0}},{timestamps:true});
export default mongoose.model('CreditPackage',schema);
