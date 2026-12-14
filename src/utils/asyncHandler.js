const asyncHandler = (requestHandler) => {
    // this function just returns another function 
    //ab return hue function ke ander kya ho rha hai 
    //to try catch ka wrapper lag rha hai request handler function pr 
    return (req, res, next) => {
        Promise.resolve(requestHandler(req, res, next)).catch((err) => next(err))
    }
}


export { asyncHandler }




// const asyncHandler = function(){}
// const asyncHandler = function(func){}
// const asyncHandler = function(func)async () => {}




// const asyncHandler = (fn) => async (req, res, next) => {
//     try {
//         await fn(req, res, next)
//     } catch (error) {
//         res.status(err.code || 500).json({
//             success: false,
//             message: err.message
//         })
//     }
// }