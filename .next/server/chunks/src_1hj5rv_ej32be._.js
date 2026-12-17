module.exports=[18916,e=>{"use strict";var t=e.i(2847),a=e.i(70988),n=e.i(38257),o=e.i(94093),T=e.i(5694),i=e.i(84259),l=e.i(3090),r=e.i(20776);let s=(0,o.X)("bot_sessions",{id:(0,T.f)("id").primaryKey(),sessionKey:(0,i.f)("session_key").notNull(),phone:(0,i.f)("phone"),ownerName:(0,i.f)("owner_name"),status:(0,i.f)("status").notNull().default("disconnected"),pairingCode:(0,i.f)("pairing_code"),qr:(0,i.f)("qr"),creds:(0,n.y)("creds"),lastError:(0,i.f)("last_error"),connectedAt:(0,l._)("connected_at",{withTimezone:!0}),createdAt:(0,l._)("created_at",{withTimezone:!0}).defaultNow().notNull(),updatedAt:(0,l._)("updated_at",{withTimezone:!0}).defaultNow().notNull()},e=>[(0,r.v)("bot_sessions_key_idx").on(e.sessionKey)]),d=(0,o.X)("bot_events",{id:(0,T.f)("id").primaryKey(),sessionKey:(0,i.f)("session_key").notNull().default("shadow-x"),level:(0,i.f)("level").notNull().default("info"),type:(0,i.f)("type").notNull().default("system"),title:(0,i.f)("title").notNull(),detail:(0,i.f)("detail"),meta:(0,n.y)("meta"),createdAt:(0,l._)("created_at",{withTimezone:!0}).defaultNow().notNull()}),u=(0,o.X)("bot_commands",{id:(0,T.f)("id").primaryKey(),pattern:(0,i.f)("pattern").notNull(),category:(0,i.f)("category").notNull().default("general"),description:(0,i.f)("description"),replyText:(0,i.f)("reply_text").notNull(),buttons:(0,n.y)("buttons").$type().default([]).notNull(),footer:(0,i.f)("footer"),enabled:(0,t.f)("enabled").default(!0).notNull(),usageCount:(0,a.f)("usage_count").default(0).notNull(),createdAt:(0,l._)("created_at",{withTimezone:!0}).defaultNow().notNull()},e=>[(0,r.v)("bot_commands_pattern_idx").on(e.pattern)]),N=(0,o.X)("bot_friends",{id:(0,T.f)("id").primaryKey(),name:(0,i.f)("name").notNull(),phone:(0,i.f)("phone").notNull(),tag:(0,i.f)("tag").default("friend").notNull(),note:(0,i.f)("note"),autoReply:(0,t.f)("auto_reply").default(!0).notNull(),createdAt:(0,l._)("created_at",{withTimezone:!0}).defaultNow().notNull()},e=>[(0,r.v)("bot_friends_phone_idx").on(e.phone)]),E=(0,o.X)("bot_downloads",{id:(0,T.f)("id").primaryKey(),ref:(0,i.f)("ref").notNull(),gameTitle:(0,i.f)("game_title").notNull(),gameUrl:(0,i.f)("game_url").notNull(),image:(0,i.f)("image"),repackSize:(0,i.f)("repack_size"),originalSize:(0,i.f)("original_size"),host:(0,i.f)("host").notNull(),magnet:(0,i.f)("magnet"),partCount:(0,a.f)("part_count").default(0).notNull(),parts:(0,n.y)("parts").$type().default([]).notNull(),status:(0,i.f)("status").notNull().default("ready"),requester:(0,i.f)("requester").default("panel").notNull(),createdAt:(0,l._)("created_at",{withTimezone:!0}).defaultNow().notNull()},e=>[(0,r.v)("bot_downloads_ref_idx").on(e.ref)]),f=(0,o.X)("bot_messages",{id:(0,T.f)("id").primaryKey(),chatKey:(0,i.f)("chat_key").notNull().default("web"),senderName:(0,i.f)("sender_name").notNull().default("user"),body:(0,i.f)("body").notNull(),direction:(0,i.f)("direction").notNull(),buttons:(0,n.y)("buttons").$type(),imageUrl:(0,i.f)("image_url"),source:(0,i.f)("source").notNull().default("web"),createdAt:(0,l._)("created_at",{withTimezone:!0}).defaultNow().notNull()}),L=(0,o.X)("bot_settings",{id:(0,T.f)("id").primaryKey(),key:(0,i.f)("key").notNull(),value:(0,i.f)("value"),updatedAt:(0,l._)("updated_at",{withTimezone:!0}).defaultNow().notNull()},e=>[(0,r.v)("bot_settings_key_idx").on(e.key)]);e.s(["J",0,u,"N",0,E,"z",0,d,"V",0,N,"T",0,f,"U",0,s,"$",0,L])},3535,e=>e.a(async(t,a)=>{try{var n=e.i(79371),o=t([n]);async function T(){let e=await n.F.connect();try{await e.query(`
      CREATE TABLE IF NOT EXISTS bot_sessions (
        id SERIAL PRIMARY KEY,
        session_key TEXT NOT NULL UNIQUE,
        phone TEXT,
        owner_name TEXT,
        status TEXT NOT NULL DEFAULT 'disconnected',
        pairing_code TEXT,
        qr TEXT,
        creds JSONB,
        last_error TEXT,
        connected_at TIMESTAMPTZ,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS bot_events (
        id SERIAL PRIMARY KEY,
        session_key TEXT NOT NULL DEFAULT 'shadow-x',
        level TEXT NOT NULL DEFAULT 'info',
        type TEXT NOT NULL DEFAULT 'system',
        title TEXT NOT NULL,
        detail TEXT,
        meta JSONB,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS bot_commands (
        id SERIAL PRIMARY KEY,
        pattern TEXT NOT NULL UNIQUE,
        category TEXT NOT NULL DEFAULT 'general',
        description TEXT,
        reply_text TEXT NOT NULL,
        buttons JSONB NOT NULL DEFAULT '[]'::jsonb,
        footer TEXT,
        enabled BOOLEAN NOT NULL DEFAULT true,
        usage_count INTEGER NOT NULL DEFAULT 0,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS bot_friends (
        id SERIAL PRIMARY KEY,
        name TEXT NOT NULL,
        phone TEXT NOT NULL UNIQUE,
        tag TEXT NOT NULL DEFAULT 'friend',
        note TEXT,
        auto_reply BOOLEAN NOT NULL DEFAULT true,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS bot_downloads (
        id SERIAL PRIMARY KEY,
        ref TEXT NOT NULL UNIQUE,
        game_title TEXT NOT NULL,
        game_url TEXT NOT NULL,
        image TEXT,
        repack_size TEXT,
        original_size TEXT,
        host TEXT NOT NULL,
        magnet TEXT,
        part_count INTEGER NOT NULL DEFAULT 0,
        parts JSONB NOT NULL DEFAULT '[]'::jsonb,
        status TEXT NOT NULL DEFAULT 'ready',
        requester TEXT NOT NULL DEFAULT 'panel',
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS bot_messages (
        id SERIAL PRIMARY KEY,
        chat_key TEXT NOT NULL DEFAULT 'web',
        sender_name TEXT NOT NULL DEFAULT 'user',
        body TEXT NOT NULL,
        direction TEXT NOT NULL,
        buttons JSONB,
        image_url TEXT,
        source TEXT NOT NULL DEFAULT 'web',
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS bot_settings (
        id SERIAL PRIMARY KEY,
        key TEXT NOT NULL UNIQUE,
        value TEXT,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `)}finally{e.release()}}[n]=o.then?(await o)():o,e.s(["f",0,T]),a()}catch(e){a(e)}},!1),80680,e=>e.a(async(t,a)=>{try{var n=e.i(72881),o=e.i(3535),T=t([n,o]);[n,o]=T.then?(await T)():T;let i=globalThis;e.s(["f",0,function(){return i.__shadowReady||(i.__shadowReady=(async()=>{try{await (0,o.f)()}catch(e){console.error("[shadow-x] migration failed:",e)}try{await (0,n.$)()}catch(e){console.error("[shadow-x] seed failed:",e)}})()),i.__shadowReady}]),a()}catch(e){a(e)}},!1),72881,e=>e.a(async(t,a)=>{try{var n=e.i(79371),o=e.i(18916),T=e.i(75225),i=e.i(18899),l=t([n]);[n]=l.then?(await l)():l;let E="shadow-x",f={botName:"Shadow X MD",prefix:".",ownerName:"Shadow Owner",footer:"⚡ Shadow X MD WhatsApp Bot",aiEnabled:"true",autoReply:"true",welcomeText:"👋 ආයුබෝවන් {name}!\nමම *Shadow X MD* bot 😎\n\n`.menu` type කරලා menu එක ගන්න.\n🎮 FitGirl games download කරන්නත් මම හදාගෙන ඉන්නවා."};async function r(){await n.r.insert(o.U).values({sessionKey:E,status:"disconnected"}).onConflictDoNothing();let e=Object.entries(f).map(([e,t])=>({key:e,value:t}));await n.r.insert(o.$).values(e).onConflictDoNothing(),await n.r.insert(o.J).values([{pattern:".rules",category:"group",description:"Group rules card",replyText:"📜 *Group Rules*\n\n1️⃣ Spam කරන්න එපා\n2️⃣ Abuse කරන්න එපා\n3️⃣ Admin ලාට respect දෙන්න\n4️⃣ Game requests → `.fg <name>`",buttons:[{id:"menu",text:"📜 Menu"},{id:"owner",text:"👑 Owner"}]},{pattern:".thanks",category:"fun",description:"Thank you card",replyText:"🖤 පිෂේ! ඔයාට ගොඩක් ස්තූතියි 🤝\n\nShadow X MD එක දිගටම support කරන්න 🚀",buttons:[{id:"menu",text:"⬅️ Menu"}]},{pattern:".site",category:"general",description:"Important links",replyText:"🔗 *Useful Links*\n\n🎮 FitGirl: fitgirl-repacks.site\n🤖 Bot Panel: /fitgirl",buttons:[{id:"fitgirl",text:"🎮 FitGirl"}]}]).onConflictDoNothing()}async function s(){try{let e=await n.r.select().from(o.$),t={...f};for(let a of e)null!==a.value&&(t[a.key]=a.value);return t}catch{return{...f}}}async function d(e,t){await n.r.insert(o.$).values({key:e,value:t,updatedAt:new Date}).onConflictDoUpdate({target:o.$.key,set:{value:t,updatedAt:new Date}})}async function u(e){try{await n.r.insert(o.z).values({level:e.level??"info",type:e.type??"system",title:e.title.slice(0,180),detail:e.detail?.slice(0,2e3),meta:e.meta??null,sessionKey:e.sessionKey??E})}catch{}}async function N(e){try{await n.r.update(o.J).set({usageCount:i.B`${o.J.usageCount} + 1`}).where((0,T.u)(o.J.pattern,e))}catch{}}e.s(["F",0,E,"D",0,N,"$",0,r,"e",0,s,"x",0,u,"G",0,d]),a()}catch(e){a(e)}},!1)];

//# sourceMappingURL=src_1hj5rv_ej32be._.js.map