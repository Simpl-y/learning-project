import {asyncHandler} from "../utils/asyncHandler.js"
import { ApiError } from "../utils/ApiError.js";
import {User} from "../models/user.model.js"
import { uploadOnCloudinary } from "../utils/cloudinary.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { trusted } from "mongoose";

const generateAccessandRefreshToken = async (userid)=>{
    try{
        const user = await User.findbyId(userid)
        const accessToken = user.generateAccessToken();
        const refreshToken = user.generateRefreshToken();

        user.refreshToken = refreshToken;
        await user.save({validateBeforeSave:false});

        return {accessToken, refreshToken};
    }
    catch(error){
        throw new ApiError(500, "coudnt generate access n refresh tokens")
    }
}

const registerUser = asyncHandler(async(req,res)=>{
    const {username, fullName, email, password} = req.body;

    if([username, fullName, email, password].some((field)=>field?.trim()==="")){
        throw new ApiError (409, "all field required")
    }


    const existeduser = await User.findOne({
        $or:[{username}, {email}]
    })

    if(existeduser){
        throw new ApiError(409, "user existed already")
    }

    const avatarLocalpath = req.files?.avatar?.[0]?.path;
    //const coverImageLocalpath = req.files?.coverImage[0]?.path;

    if(!avatarLocalpath)throw new ApiError (409, "file is needed");
    
        const avatar = await uploadOnCloudinary(avatarLocalpath);
        if(!avatar)throw new ApiError (409, "file upload on cloudinary failed");
    
    let coverImageLocalpath;

    if(req.files && Array.isArray(req.files.coverImage) && req.files.coverImage.length>0 ){
        coverImageLocalpath = req.files.coverImage[0].path
    }
    ///
    //agar local path nahi hoga to clodinary empty string khud hi return kar deta hai 
    const coverImgae = await uploadOnCloudinary(coverImageLocalpath);

    

    const user = await User.create({
        fullName,
        avatar:avatar.url,
        email,
        coverImage:coverImgae?.url||"",
        username:username.toLowerCase(),
        password,
    })

    const createduser = await User.findById(user._id).select(
        "-password -refreshTocken"
    )
    if(!createduser)throw new ApiError (500,"something went wrong while registering the user")
    
        res.status(201).json(
            new ApiResponse(200, createduser,"user registered succesfully")
        )
    
})


const loginUser = asyncHandler(async (req,res)=>{

    const {username, email, password} = req.body
    if(!username && !email)throw new ApiError (400, "Username or email is required")

    const user = await User.findOne({
        $or:[{username},{email}]
    })

    if(!user)throw new ApiError (400, "user doesnt exist")

    //password check 

    const isPasswordValid = await user.isPasswordCorrect(password);

    if(!isPasswordValid)throw new ApiError(400, "INCORRECT PASSWORD")
    
    //K
    const {refreshToken, accessToken} = await generateAccessandRefreshToken(user._id)

    //refreshing the user 
    const loggedInUser = await User.findById(userid).select(" -password -refreshToken")

    //cookie 
    const options = {
        httpOnly:true,
        secure:true
    }

    res.status(200)
    .cookie("accessToken", accessToken, options)
    .cookie("refreshToken", refreshToken, options)
    .json(
        new ApiResponse(
            200,
            {
                user:loggedInUser, refreshToken, accessToken
            },
            "USER LOGGED IN SUCCEFULLY"
        )
    )


})
//LOGOUT 
const logoutUser = asyncHandler(async (req,res)=>{
    //clear refreshToken

    await User.findByIdAndUpdate(
        req.user._id,
        {
            $set:{
                refreshToken : undefined
            }
        },{
            new:true
        }
    )

    const options={
        httpOnly:true,
        secure:true
    }

    return res.status(200)
    .clearCookie("accessToken", accessToken)
    .clearCookie("refreshToken", refreshToken)
    .json(
        new ApiResponse (200,"LOGOUT SUCCESSFUL")
    )
})

export {
    registerUser,
    loginUser,
    logoutUser
}

