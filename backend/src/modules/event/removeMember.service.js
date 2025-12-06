const prisma = require('../../config/prisma')



module.exports.removeMember = async (eventId, userId, memberId)=>{

    const event = await prisma.event.findUnique({
        where:{id : eventId},
        select:{
            id:true,
            hostId:true,
        }
    })

    if(!event){
        throw{status : 404 , code : "EVENT_NOT_FOUND", message: "رویداد یافت نشد"}
    }

    if(userId !== event.hostId){
        throw{status : 403, code : 'NOT_HOST', message: 'فقط میزبان قابلیت حذف شرکت کننده ها را دارد'}
    }

    const member = await prisma.eventMember.findUnique({
    where: {
      eventId_userId: {
        eventId,
        userId: memberId
      }
    }
  });

    if(!member){
        throw{status : 404 , code:"MEMBER_NOT_FOUND" , message:"کاربر پیدا نشد"}
    }

    if(memberId === userId){
        throw{status:403, code : "SELF_REMOVEING", message:'میزبان نمیتواند خودش را حذف کند'}
    }

    await prisma.eventMember.update({
        where: {
            eventId_userId:{
                eventId,
                userId: memberId
            }

        },
        data : {
            role: 'REMOVED'
        }
    })

    await prisma.event.update({
        where:{id: eventId},
        data:{
            
        }
    });
    
    return{ message: "کاربر با موفقیت حذف شد" }
};

module.exports.allowRejoin = async (eventId, userId, memberId) => {
  const event = await prisma.event.findUnique({
    where: { id: eventId },
    select: { id: true, hostId: true },
  });

  if (!event) {
    throw { status: 404, code: 'EVENT_NOT_FOUND', message: 'رویداد یافت نشد' };
  }

  if (userId !== event.hostId) {
    throw {
      status: 403,
      code: 'NOT_HOST',
      message: 'فقط میزبان قابلیت مدیریت شرکت کننده‌ها را دارد',
    };
  }

  const member = await prisma.eventMember.findUnique({
    where: {
      eventId_userId: {
        eventId,
        userId: memberId,
      },
    },
  });

  if (!member) {
    throw {
      status: 404,
      code: 'MEMBER_NOT_FOUND',
      message: 'کاربر در این رویداد پیدا نشد',
    };
  }

  if (member.role !== 'REMOVED') {
    throw {
      status: 400,
      code: 'MEMBER_NOT_REMOVED',
      message: 'این کاربر در وضعیت REMOVED نیست که بتوان دوباره دسترسی داد',
    };
  }

  // delete membership row → now joinEvent will allow them to join again
  await prisma.eventMember.delete({
    where: {
      eventId_userId: {
        eventId,
        userId: memberId,
      },
    },
  });

  return {
    message: 'کاربر از لیست حذف‌شده‌ها خارج شد و می‌تواند دوباره به رویداد بپیوندد',
  };
};