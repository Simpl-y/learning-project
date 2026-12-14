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


    const existeduser = User.findOne({
        $or:[{username}, {email}]
    })

    if(existeduser){
        throw new ApiError(409, "user existed already")
    }

    const avatarLocalpath = req.files?.avatar[0]?.path
    const coverImageLocalpath = req.files?.coverImage[0]?.path

    if(!avatarLocalpath)throw new ApiError (409, "file is needed");
    else{
        const avatar = await uploadOnCloudinary(avatarLocalpath);
    }

    const coverImgae = await uploadOnCloudinary(coverImageLocalpath);

    if(!avatar)throw new ApiError (409, "file is needed");

    const user = await User.create({
        fullName,
        avatar:avatar.url,
        email,
        coverImgae:coverImgae?.url||"",
        username:username.toLowerCase(),
        password,
    })

    const createduser = await User.findById(user._id).select(
        "-password -refreshTocken"
    )
    if(!createduser)throw new ApiError (500,"something went wrong while registering the user")
    
        res.status(201).json(
            new ApiResponse(200, createdUser,"user registered succesfully")
        )
    
})

export {registerUser}

