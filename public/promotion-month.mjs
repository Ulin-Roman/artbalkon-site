const moscowDateTime=new Intl.DateTimeFormat('ru-RU',{
 timeZone:'Europe/Moscow',day:'numeric',month:'long',
 hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'
});

// December starts early for this campaign; later months follow the Moscow calendar.
const decemberPromotionStart=Date.parse('2026-12-01T00:00:00+03:00');
export function promotionMonth(date=new Date()){
 const parts=Object.fromEntries(moscowDateTime.formatToParts(date).map(part=>[part.type,part.value]));
 const elapsed=((Number(parts.hour)*60+Number(parts.minute))*60+Number(parts.second))*1000+date.getUTCMilliseconds();
 return {month:date.getTime()<decemberPromotionStart?'декабря':parts.month,millisecondsUntilMidnight:86400000-elapsed};
}
