/** Lời nhắc do hệ điều hành giữ, Jest không có hệ điều hành nào để hỏi. */
const permission = { granted: false, canAskAgain: true };

export const AndroidImportance = { DEFAULT: 5 };
export const SchedulableTriggerInputTypes = { DAILY: 'daily', TIME_INTERVAL: 'timeInterval' };
export const getPermissionsAsync = async () => permission;
export const requestPermissionsAsync = async () => permission;
export const setNotificationChannelAsync = async () => null;
export const scheduleNotificationAsync = async () => 'id';
export const cancelScheduledNotificationAsync = async () => {};
export const getLastNotificationResponse = () => null;
export const clearLastNotificationResponse = () => {};
export const addNotificationResponseReceivedListener = () => ({ remove() {} });
