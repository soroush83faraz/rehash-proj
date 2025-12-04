const { message } = require('../../config/prisma.js');
const activityService = require('./activity.service.js')


module.exports.getAllActivities = async (req, res, next) => {

    try{
        activities = await activityService.getAllActivities()

        if(!activities){
            throw{status: 410, code : "NO_ACTIVITIES_IN_DATABASE" ,message : 'No activities found in Data Base'}
        }
        
        return res.status(200).json({
            message: "Activities fetched successfully",
            data: activities
        })
    }
    catch(err){
        next(err);
    }

};