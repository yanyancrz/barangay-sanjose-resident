export function notificationPage(data,offset=0){
 if(Array.isArray(data)){
  const start=Math.max(0,offset),end=start+10;
  return{items:data.slice(start,end),total:data.length,unreadCount:data.filter(item=>!item.readAt).length,hasMore:end<data.length,nextCursor:end<data.length?`legacy:${end}`:null};
 }
 return data;
}
