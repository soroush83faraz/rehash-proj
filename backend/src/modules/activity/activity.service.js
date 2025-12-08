const prisma = require('../../config/prisma.js');

module.exports.getActivities = async () => {
    const activities = await prisma.activity.findMany({
        orderBy: { name: "asc" }
    });

    const grouped = activities.reduce((acc, item) => {
        const { type, ...rest } = item; // remove `type` field

        if (!acc[type]) acc[type] = [];
        acc[type].push(rest);

        return acc;
    }, {});

    console.log(JSON.stringify(grouped, null, 2));
    return grouped;
};


