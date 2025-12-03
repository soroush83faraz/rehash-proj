const prisma = require('../../config/prisma.js');

module.exports.getAllActivities = async () => {

    const activities = await prisma.activity.findMany(
        {
            orderBy: { name : "asc" }
        }
    )

    return activities
};

