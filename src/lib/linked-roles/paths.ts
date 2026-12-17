/** The linked role routes, safe in the browser. Their OAuth cookie is sent to this path only. */
export const LINKED_ROLE_PATH = "/api/discord/linked-role";
export const LINKED_ROLE_CALLBACK = `${LINKED_ROLE_PATH}/callback`;
/** Starts the "join with roles" flow; it ends on the same callback, so no other redirect URI is registered. */
export const LINKED_ROLE_JOIN = `${LINKED_ROLE_PATH}/join`;
