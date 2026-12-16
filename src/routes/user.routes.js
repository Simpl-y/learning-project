import { Router } from "express";
import {registerUser,
        loginUser, 
        logoutUser, 
        refreshAccessToken, 
        changeCurrentPassword, 
        getCurrentuser, 
        updateAccountDetails, 
        updateuserAvatar, 
        getUserChannelProfile, 
        getWatchHistory} from "../controllers/user.controller.js"

        
import {upload} from "../middlewares/multer.middleware.js"
import { verifyJWT } from "../middlewares/auth.middleware.js";

const router = Router()

router.route('/register').post(
    upload.fields([
        {
            name:"avatar",
            maxCount:1
        },{
            name:"coverImage",
            maxCount:1
        }
    ]),
    registerUser)

router.route('/login').post(loginUser)

//SECURED ROUTES
router.route("/logout").post(verifyJWT, logoutUser)
router.route("/refresh-token").post(refreshAccessToken)
router.route("/change-password").post(verifyJWT,changeCurrentPassword)
router.route("/current-user").get(verifyJWT ,getCurrentuser)

router.route("/update-accout").patch(verifyJWT, updateAccountDetails)

//avatar naam se hi bhejni padegi frontend ko
router.route("/avatar-update").patch(verifyJWT, upload.single('avatar'),updateuserAvatar)
router.route("/cover-update").patch(verifyJWT, upload.single('coverImg'),updateuserAvatar)


//jab innput params me se le
router.route("/c/:username").get(verifyJWT,getUserChannelProfile)

router.route("/history").get(verifyJWT, getWatchHistory)

export default router;