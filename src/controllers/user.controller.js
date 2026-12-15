import {asyncHandler} from "../utils/asyncHandler.js"
import { ApiError } from "../utils/ApiError.js";
import {User} from "../models/user.model.js"
import { uploadOnCloudinary } from "../utils/cloudinary.js";
import { ApiResponse } from "../utils/ApiResponse.js";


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

export {registerUser}

