import asyncHandler from "../utils/async-handler.js";
import ApiResponse from "../utils/api-response.js";

export const healthCheck = asyncHandler(async (req, res) => {
  res.status(200).json(new ApiResponse(200, { 
    status: 'OK', 
    uptime: process.uptime() 
  }, "Server is running"));
});