const authService = require("./auth.service.js")

module.exports.register = async (req, res, next) => {
    try {
        const user = await authService.register(req.body)
        res.status(201).json({message:"User registered successfully",user})
    } catch (err){
        next(err)
    }
}

module.exports.login = async (req,res,next) => {
    try {
        const result = await authService.login(req.body)

        res.status(200).json(result)
    } catch (err){
        next(err)
    }
}