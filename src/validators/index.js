import { body } from "express-validator";

const userRegisterValidator = () => {
    return [
        body("email")
            .trim()
            .notEmpty()
            .withMessage("Email is required")
            .isEmail()
            .withMessage("Email is invalid"),
         body("username")
            .trim()
            .notEmpty()
            .withMessage("username is required")
            .isLowercase()
            .withMessage("Username should be in lowercase")
            .isLength({min: 3})
            .withMessage("username must be at least 3 characters long"),
        body("password")
            .trim()
            .notEmpty()
            .withMessage("Password is required")
            .isLength({min:4})
            .withMessage("Password should be more than 3 characters"),
        body("fullname")
            .optional()
            .trim()

       
    ]
}

const userLoginValidators = ()=>{
    return [
        body("email")
            .optional()
            .isEmail()
            .withMessage("Email is Invalid"),
        body("password")
            .notEmpty()
            .withMessage("password is required")
    ]
}


export {userRegisterValidator,userLoginValidators}