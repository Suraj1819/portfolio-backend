import { User } from "../models/user.model.js";
import { asyncHandler } from "../utils/async-handler.js";
import { ApiError } from "../utils/api-errors.js";
import jwt from "jsonwebtoken";

export const verifyJWT = asyncHandler(async(req, res, next) => {
    
    // Step 1: Token Extract Karna
    const token = req.cookies?.accessToken || 
                  req.header("Authorization")?.replace("Bearer ", "");

    // Step 2: Token Check Karna
    if(!token){
        throw new ApiError(401, "Unauthorized Request");
    }

    try {
        // Step 3: Token Verify Karna
        const decodedToken = jwt.verify(token, process.env.ACCESS_TOKEN_SECRET);
        
        // Step 4: User Database Se Find Karna
        const user = await User.findById(decodedToken?._id).select(
            "-password -refreshToken -emailVerificationToken -emailVerificationExpiry"
        );

        // Step 5: User Existence Check Karna
        if(!user){
            throw new ApiError(401, "Invalid Access Token");
        }

        // Step 6: User Object Request Mein Add Karna
        req.user = user;
        
        // Step 7: Next Middleware/Controller Ko Pass Karna
        next();

    } catch (error) {
        // Step 8: Error Handling
        throw new ApiError(401, error?.message || "Invalid Access Token");
    }
});
