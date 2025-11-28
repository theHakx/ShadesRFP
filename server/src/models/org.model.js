import mongoose from "mongoose";

const OrgSchema = new mongoose.Schema({
    name:{
        type:String,
        require:true,
        trim:true,
    },
    settings:{
            type:Object,
            default:{}
        }
},
{timestamps:true}
)

export default mongoose.model('Org',OrgSchema)