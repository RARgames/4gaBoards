const webPush = require('web-push');

const { publicKey, privateKey } = webPush.generateVAPIDKeys();

process.stdout.write(`PUSH_NOTIFICATIONS_PUBLIC_KEY=${publicKey}\nPUSH_NOTIFICATIONS_PRIVATE_KEY=${privateKey}\n`);
