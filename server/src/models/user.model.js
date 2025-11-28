import mongoose from "mongoose";

const UserSchema = new mongoose.Schema({
    name:{
        type:String,
        required:true,
        trim:true
    },
    email:{
        type:String,
        required:true,
        trim:true,
        unique:true
    },
    passwordHash :{
        type:String,
        required:true,
        trim:true
    },
    roles:{
        type:[String],
        default:['contributor'],
    },
    status:{
        type:String,
        enum:['active','disabled'],
        default:'active',
    },
    orgId:{
        type:mongoose.Schema.Types.ObjectId,
        ref:'Org',
        required: true
    }
},{timestamps:true}
)

export default mongoose.model('User',UserSchema)