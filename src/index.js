import connectDB from "./db/index.js";
import dotenv from "dotenv"

dotenv.config({
    path:"./env",
})

connectDB().then(()=>{
    app.listen(process.env.PORT||8000, ()=>{
        console.log(`Server is running on PORT ${process.env.PORT}`)
    })
})
.catch((error)=>{
    console.log("Connection failed with database", error);
})