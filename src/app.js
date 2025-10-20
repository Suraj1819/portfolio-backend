import express from "express";
import cors from "cors";

const app = express();

// basic configuration
app.use(express.json( {limit : "16kb"}));
app.use(express.urlencoded({extended : true, limit: "16kb"}));

app.use(express.static("public"));
app.use(cookieParser());

//cors configuration

// app.use(cors({
//     origin : process.env.CORS_ORIGIN?.split(",") || 'http://localhost:8081',
//     credentials: true,
//     methods: ["GET", "POST", "PATCH", "DELETE", "OPTIONS"],
//     allowedHeaders: ["Authorization", "Content-Type"]
// }));

const allowedOrigins = process.env.CORS_ORIGIN?.split(",") || ['http://localhost:8081'];

app.use(cors({
    origin: function(origin, callback) {
        if (!origin || allowedOrigins.includes(origin)) {
            callback(null, true);
        } else {
            callback(new Error('Not allowed by CORS'));
        }
    },
    credentials: true,
    methods: ["GET", "POST", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Authorization", "Content-Type"]
}));


// import the routes

import healthCheckRouter from "./routes/healthcheck.routes.js"
import authRouter from "./routes/auth.routes.js"
import cookieParser from "cookie-parser";
import contactRouter from "./routes/contact.routes.js";

app.use("/api/v1/healthcheck", healthCheckRouter);
app.use("/api/v1/auth", authRouter); 
app.use("/api/v1/contact", contactRouter);


app.get("/", (req, res) =>{
    res.send("Welocme to cc");
});

 
export  default app;