const os = require('os');
const networkInterfaces = os.networkInterfaces();
let localIp = '127.0.0.1';

for (const interfaceName in networkInterfaces) {
  const interfaces = networkInterfaces[interfaceName];
  for (const iface of interfaces) {
    // Skip internal (loopback) and non-IPv4 addresses
    if (iface.family === 'IPv4' && !iface.internal) {
      localIp = iface.address;
      break;
    }
  }
  if (localIp !== '127.0.0.1') break;
}

console.log(localIp);
