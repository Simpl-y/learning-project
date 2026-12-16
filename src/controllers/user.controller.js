import {asyncHandler} from "../utils/asyncHandler.js"
import { ApiError } from "../utils/ApiError.js";
import {User} from "../models/user.model.js"
import { uploadOnCloudinary } from "../utils/cloudinary.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import  jwt  from "jsonwebtoken";
import mongoose from "mongoose";

const generateAccessandRefreshToken = async (userid)=>{
     try{
        const user = await User.findById(userid)
    
        const accessToken = user.generateAccessToken();
        const refreshToken = user.generateRefreshToken();
        
        user.refreshToken = refreshToken;
        await user.save({validateBeforeSave:false});

        return {accessToken, refreshToken};
    }
    catch(error){
        throw new ApiError(500,error.message)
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

    const {username, email, password} = req.body;
    if(!username && !email)throw new ApiError (400, "Username or email is required")

    const user = await User.findOne({
        $or:[{username},{email}]
    })

    if(!user)throw new ApiError (400, "user doesnt exist")

    //password check 

    const isPasswordValid = await user.isPasswordCorrect(password);

    if(!isPasswordValid)throw new ApiError(400, "INCORRECT PASSWORD")
    
//     //K
    const {refreshToken, accessToken} = await generateAccessandRefreshToken(user._id)

    //refreshing the user 
    const loggedInUser = await User.findById(user._id).select(" -password -refreshToken")

//     //cookie 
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
    .clearCookie("accessToken", options)
    .clearCookie("refreshToken", options)
    .json(
        new ApiResponse (200,"LOGOUT SUCCESSFUL")
    )
})

const refreshAccessToken = asyncHandler(async (req,res)=>{
    
        //EXTRACT THE TOKEN
        const incomingRefreshToken = req.cookies?.refreshToken || req.body?.refreshToken
        if(!incomingRefreshToken)throw new ApiError(400, "No refresh Token was found")
    try{
        //DECODE THE TOKEN
        const decodedToken = jwt.verify(incomingRefreshToken, process.env.REFRESH_TOKEN_SECRET)
        if(!decodedToken)throw new ApiError(400, "INVALID TOKEN")
    
        //CHECK IF ANY USER EXISTS
        const user = await User.findById(decodedToken._id)
        if(!user)throw new ApiError("400", "INVALID RTOKEN NO USER FOUND")
    
        //MATCHING THE TOKEN
        if(incomingRefreshToken !== user?.refreshToken)throw new ApiError(400, "REFRESH TOKEN EXPIRED OR USED")
    
        //agar match kar gya to generate new token
        const {newAccessToken, newRefreshToken} = await generateAccessandRefreshToken(user._id)
        //set new refresh token
        user.refreshToken = newRefreshToken;
    
        //SEND THE RESPONSE
    
        options={
            httpOnly:true,
            secure:true
        }
        res.status(200)
        .cookie("accessToken", newaccessToken, options)
        .cookie("refreshToken",newRefreshToken, options)
        .json(
            new ApiResponse(200, {
                accessToken:newAccessToken,
                refreshToken:newRefreshToken,
            },"NEW ACCESS TOKEN GENERATED SUCCESSFULLY")
        )
    } catch (error) {
        throw new ApiError(400, error?.message||"PROBLEM OCCURED WHILE REFRESHING ACCESS TOKEN")
    }

})

const changeCurrentPassword = asyncHandler(async (req,res)=>{
    const {currentPassword, newPassword} = req.body;
    if(!currentPassword || !newPassword)throw new ApiError(400, "Both current and new password are required")
    
    const user = await User.findById(req.user._id)
    if(!(await user.isPasswordCorrect(currentPassword)) )throw new ApiError(400, "Current password is incorrect")

    user.password = newPassword
    await user.save({validateBeforeSave:false})
    
    res.status(200).json(
        new ApiResponse(200, "PASSWORD CHANGE SUCCESSFULL")
    )
})

const getCurrentuser = asyncHandler(async(req,res)=>{
    res.status(200).json(
        new ApiResponse(200, req.user, "USER FETCHED SUCCESSFULLY" )
    )
})

const updateAccountDetails = asyncHandler(async(req,res)=>{
    const {fullName, email} = req.body
    if(!fullName || !email)throw new ApiError(400, "BOth fullname and email are required")
    
    User.findByIdAndUpdate(
        req.user._id,
        {
            $set:{
                fullName:fullName,
                email,
            }
        },{
            new:true
        }
    ).select("-password -refreshToken")

    return res.status(200).json(
        new ApiResponse (200, "ACCOUNT DETAILS UPDATED SUCCESSFULLY")
    )
})

const updateuserAvatar = asyncHandler(async(req,res)=>{
    const avatarLocalpath = req.file?.path
    if(!avatarLocalpath)throw new ApiError(400, "NO FILES FOUND")

    const uploadedfile = await uploadOnCloudinary(avatarLocalpath);
    if(!uploadedfile.url)throw new ApiError(500, "FILE UPLOAD ON CLOUDINARY FAILED")

    await User.findByIdAndUpdate(
        req.user._id,
        {
            $set:{
                avatar:uploadedfile.url,
            }
        },{
            new:true
        }
    ).select("-password -refreshToken")
    return res.status(200).json(
        new ApiResponse(200, "AVATAR UPDATED SUCCESSFULLY")
    )

})

const updateusercoverImg = asyncHandler(async(req,res)=>{
    const coverImgLocalpath = req.file?.path
    if(!coverImgLocalpath)throw new ApiError(400, "NO FILES FOUND")

    const uploadedfile = await uploadOnCloudinary(coverImgLocalpath);
    if(!uploadedfile.url)throw new ApiError(500, "FILE UPLOAD ON CLOUDINARY FAILED")

    await User.findByIdAndUpdate(
        req.user._id,
        {
            $set:{
                coverImage:uploadedfile.url,
            }
        },{
            new:true
        }
    ).select("-password -refreshToken")
    return res.status(200).json(
        new ApiResponse(200, "AVATAR UPDATED SUCCESSFULLY")
    )

})

const getUserChannelProfile = asyncHandler(async(req,res)=>{
    //channel ki profile ke liye uske url par jayenge
    const {username} = req.params

    if(!username?.trim())throw new ApiError(400, "USERNAME IS MISSING")

    const channel = await User.aggregate([
        //1st pipeline
        
        {
            $match:{
                username:username?.toLowerCase()
            }
        },{
            //2nd:find all the subscriber
            $lookup:{
                from:"subscriptions",
                localField:"_id",
                foreignField:"channel",
                as:"subscribers"
            }
        },{
            $lookup:{
                from:"subscriptions",
                localField:"_id",
                foreignField:"subscriber",
                as:"subscribedTo"
            }
        },{
            $addFields:{
                subcribersCount:{
                    $size:"$subscribers"
                },
                channelsSubscribedTocount:{
                    $size:"$subscribedTo"
                },
                isSubscribed:{
                    $cond:{
                        if:{$in: [req.user?._id, "$subscribers.subscriber"]},
                        then:true,
                        else:false
                    }
                }
            }
        },{
            $project:{
                fullName:1,
                username:1,
                subcribersCount:1,
                channelsSubscribedTocount:1,
                avatar:1,
                email:1,
                coverImage:1
            }
        }
    ])
    if(!channel?.length)throw new ApiError(400,"chanel doesnt exist");

    return res.status(200).json(
        new ApiResponse(200,channel[0], "USER CHANNEL FETCHED SUCCESSFULLY")
    )
})

const getWatchHistory = asyncHandler(async(req,res)=>{
    const user = await User.aggregate([
        {
            $match:{
                _id: new mongoose.Types.ObjectId(req.user._id)
            }
        },{
            $lookup:{
                from:"videos",
                localField:"watchHistory",
                foreignField:"_id",
                as:"watchHistory",
                pipeline:[
                    {
                        $lookup:{
                            from:"users",
                            localField:"owner",
                            foreignField:"_id",
                            as:"owner",
                            pipeline:[
                                {
                                    $project:{
                                        fullName:1,
                                        username:1,
                                        avatar:1
                                    }
                                }
                            ]
                        }
                    },{
                        $addFields:{
                            owner:{
                                $first:"$owner"
                            }
                        }
                    }
                ]
            }
        }
    ])
    res.status(200).json(
        new ApiResponse(200,user[0].watchHistory,"WATCH HISTORY FETCHED SUCCESSFULLY")
    )
})

export {
    registerUser,
    loginUser,
    logoutUser,
    refreshAccessToken,
    changeCurrentPassword,
    getCurrentuser,
    updateAccountDetails,
    updateuserAvatar,
    updateusercoverImg,
    getUserChannelProfile,
    getWatchHistory
}

