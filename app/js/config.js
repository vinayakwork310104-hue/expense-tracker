// Where syncing happens. Both values are meant to be public: the database rules let each login reach only its own rows.
// Never put a secret key (sb_secret_... or service_role) here. While these are empty, the app works without syncing.
export const SYNC = { url: 'https://hhzuaizngpvtmdvytllf.supabase.co', key: 'sb_publishable_10PFpUXwV4zBB6MrM54bOQ_QcyZ13WT' };
