import {User} from "../models/user.model.js";
import { ApiResponse } from "../utils/api-response.js";
import { ApiError } from "../utils/api-errors.js";
import { asyncHandler } from "../utils/async-handler.js";
import { emailVerificationMailgenContent } from "../utils/mail.js";
import { sendEmail } from "../utils/mail.js";


const generateAccessAndrefereshTokens = async(userId) =>{
    try {
        const user = await User.findById(userId)
        const accessToken = user.generateAccessToken();
        const refreshToken = user.generateRefreshToken();

        user.refreshToken = refreshToken;
        await user.save({validateBeforeSave:false})
        return {accessToken, refreshToken};
    } catch (error) {
        throw new ApiError(
            500,
            "something went wrong"
        );
        // res.status(404).json(error.message)
    }
}



const registerUser = asyncHandler(async (req, res) =>{
    const {email, username, password, role} =  req.body;

    const existedUser = await User.findOne({
        $or: [{username}, {email}]
    })

    if(existedUser){
        throw new ApiError(409, "User with Email or Username already exist", []);
    }

    const user = await User.create({
        email,
        password,
        username,
        isEmailVerified: false
    })

    const {unHashedToken, HashedToken, tokenExpiry} = user.generateTemporaryToken();

    user.emailVerificationToken  = HashedToken;
    user.emailVerificationExpiry = tokenExpiry;

    await user.save({validateBeforeSave: false});

    await sendEmail(
        {
            email:user?.email,
            subject: "Please Verify Your email",
            mailgenContent:emailVerificationMailgenContent(
                user.username,
                `${req.protocol}://${req.get("host")}/api/v1/users/verify-email/${unHashedToken}`
            ),
        }
    );

    const createdUser = await User.findById(user._id).select(
        "-password -refreshToken -emailVerificationToken -emailVerificationExpiry",
    );

    if(!createdUser) {
        throw new ApiError (500,"Something went wrong while regestring user");
    }
    return res
            .status(201)
            .json(
                new ApiResponse(
                    200,
                    {user : createdUser},
                    "user Registerd Succesfully and verification has been sent to your email"
                )
            )

}) 

const login = asyncHandler(async(req,res)=>{
    const {email,password,username} = req.body;

    if(!username && !email){
        throw new ApiError(400,"username and email is required")
    }

    const user = await User.findOne({email});
    if(!user){
        throw new ApiError(400,"user does not exist");
    }

    const isPasswordValid = user.isPasswordCorrect(password);

    if(!isPasswordValid){
        throw new ApiError(400,"invalid credentials");
    }

    const {accessToken,refreshToken} = await generateAccessAndrefereshTokens(user._id); 

     const loggedInUser = await User.findById(user._id).select(
        "-password -refreshToken -emailVerificationToken -emailVerificationExpiry",
    );

    const options = {
        httpOnly : true,
        secure: true
    }

    return res
        .status(200)
        .cookie("accessToken", accessToken,options)
        .cookie("refereshToken",refreshToken,options)
        .json(
            new ApiResponse(200,
                {
                    user: loggedInUser,
                    accessToken,
                    refreshToken
                },
                "user Logged in successfully"
            )
        )

})


const logoutUser = asyncHandler(async(req,res)=>{
    await User.findByIdAndUpdate(
        req.user._id,
        {
            $set: {
                refreshToken: ""
            }
        },
        {
            new : true
        },
    );
    const options = {
        httpOnly : true,
        secure : true
    }

    return res
        .status(200)
        .clearCookie("accessToken",options)
        .clearCookie("refreshToken",options)
        .json(
            new ApiResponse(200,{},"User logged out successfully")
        )

});

const getCurrentUser = asyncHandler(async(req,res) =>{
    
    return res
        .status(200)
        .json(
            new ApiResponse(
                200,
                req.user,
                "Current user fetched successfully"
            )
        )
})

const verifyEmail = asyncHandler(async(req,res) =>{
   const {emailVerificationToken} =  req.params
   if(!emailVerificationToken){
    throw new ApiError(400,"email verification token is missing");
   }

   let HashedToken = crypto
    .createHash("sha256")
    .update(emailVerificationToken)
    .digest("hex")

    const user = await User.findOne({
      emailVerificationToken : HashedToken,
      emailVerificationExpiry:{$gt:Date.now()}  
    })

    if(!user){
        throw new ApiError(400,"token is invalid or expired");
    }

    user.emailVerificationToken =  undefined
    user.emailVerificationExpiry = undefined

    user.isEmailVerified = true
    await user.save({validateBeforeSave:false});

    return res
        .status(200)
        .json(
            new ApiResponse(
                200,
                {
                    isEmailVerified:true
                },
                "email is verified"
            )
        )

})

// const getCurrentUser = asyncHandler(async(req,res) =>{
    
// })


export {
    registerUser,
    login,logoutUser,
    getCurrentUser,
    verifyEmail
};