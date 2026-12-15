import { v2 as cloudinary } from 'cloudinary';
import fs from 'fs';

cloudinary.config({ 
        cloud_name: process.env.CLOUDINARY_CLOUD_NAME, 
        api_key: process.env.CLOUDINARY_API_KEY,
        api_secret:process.env.CLOUDINARY_API_SECRET  // Click 'View API Keys' above to copy your API secret
    });

const uploadOnCloudinary = async function(localFilePath){
    try{
        if(!localFilePath)return null;
        //upload the file 
        const response = await cloudinary.uploader.upload(localFilePath, {
               resource_type:"auto",
           })
        // console.log("File has been uploaded",response.url);
        fs.unlinkSync(localFilePath)
        return response;
    }
    catch(error){
        fs.unlinkSync(localFilePath)
        console.log("yaha hai error", error);
        return null;
    }
}


export {uploadOnCloudinary}
