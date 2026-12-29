/** Luôn có mạng. Test nào cần mất mạng thì dùng onlineManager của TanStack Query. */
export const getNetworkStateAsync = async () => ({ isConnected: true });
export const addNetworkStateListener = () => ({ remove() {} });
