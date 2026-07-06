const prisma = require('../../config/prisma')
const { evictUserFromChat } = require("../../realtime/chat.publisher");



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

    const member = await prisma.eventMember.findFirst({
      where: {
        id:memberId,
        state : {not:"REMOVED"}
      }
    });

    if(!member){
        throw{status : 404 , code:"MEMBER_NOT_FOUND" , message:"کاربر پیدا نشد یا قبلا حذف شده"}
    }

    if (member.eventId !== eventId) {
      throw {
        status: 400,
        code: "WRONG_EVENT",
        message: "این شرکت‌کننده متعلق به این رویداد نیست"
      };
    }

    if(member.userId === event.hostId){
        throw{status:403, code : "SELF_REMOVING", message:'میزبان نمیتواند خودش را حذف کند'}
    }

    await prisma.eventMember.update({
        where: {
            id:memberId
        },
        data : {
            state: 'REMOVED',
            removedAt: new Date(),
        }
    })

    // Stop delivering realtime chat to the removed member.
    try {
        const chat = await prisma.chat.findUnique({ where: { eventId }, select: { id: true } });
        if (chat) await evictUserFromChat(chat.id, member.userId);
    } catch (_) { /* best-effort */ }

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
        id: memberId
    },
  });

  if (!member) {
    throw {
      status: 404,
      code: 'MEMBER_NOT_FOUND',
      message: 'کاربر در این رویداد پیدا نشد',
    };
  }

  if (member.eventId !== eventId) {
    throw {
      status: 400,
      code: "WRONG_EVENT",
      message: "این شرکت‌کننده متعلق به این رویداد نیست"
    };
  }

  if (member.state !== 'REMOVED') {
    throw {
      status: 400,
      code: 'MEMBER_NOT_REMOVED',
      message: 'کاربر حذف نشده',
    };
  }

  // delete membership row → now joinEvent will allow them to join again
  await prisma.eventMember.update({
    where: {
      id: memberId
    },
    data: {
      state: "LEFT",
      removedAt: null,
      leftAt: new Date(),
    }
  });

  return {
    message: 'کاربر از لیست حذف‌شده‌ها خارج شد و می‌تواند دوباره به رویداد بپیوندد',
  };
};