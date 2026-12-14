import {asyncHandler} from "../utils/asyncHandler.js"


//ab ye method to create ho gya but isko run kab karna hai
const registerUser = asyncHandler(async (req,res)=>{
    res.status(200).json({
        message:"Ok",
    })
})

export {registerUser}