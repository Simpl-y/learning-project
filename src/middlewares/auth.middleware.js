import { User } from "../models/user.model.js";
import { ApiError } from "../utils/ApiError.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import jwt from "jsonwebtoken"


export const verifyJWT = asyncHandler(async(req,res,next)=>{
    try {
        const token = req.cookies?.accessToken || req.header("Authorization")?.replace("Bearer ","")
        
        //check if token is there
        if(!token)throw new ApiError (401, "NO TOKEN FOUND")
    
        //if token found check if token is correct
        const decodedToken = jwt.verify(token, process.env.ACCESS_TOKEN_SECRET)
        //if token is wrong
        if(!decodedToken)throw new ApiError(400,"INVALID TOKEN UNAUTHORIZED ACCESS")
        
        //find user
        const user = await User.findById(decodedToken?._id).select("-password -refreshToken")
        if(!user)throw new ApiError(400,"No user found")
    
        //ab agar sab sahi hai
        req.user = user;
        next()
    } catch (error) {
        throw new ApiError (401, error?.message || "Invalid Access Token")
    }
})

