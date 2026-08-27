import os from 'node:os';

function getLocalIPAddresses() {
  const interfaces = os.networkInterfaces();
  const addresses = [];

  for (const name of Object.keys(interfaces)) {
    for (const net of interfaces[name] || []) {
      // Skip over non-IPv4 and internal (i.e. 127.0.0.1) addresses
      if (net.family === 'IPv4' && !net.internal) {
        addresses.push({ interface: name, ip: net.address });
      }
    }
  }

  return addresses;
}

const ips = getLocalIPAddresses();
const primaryIP = ips[0]?.ip || 'localhost';

console.log('\n═══════════════════════════════════════════════════════════════════');
console.log('🤖 ReckonBot Mission Control — LAN & WebSocket Network Matrix');
console.log('═══════════════════════════════════════════════════════════════════');
console.log(`\n💻 Laptop Access (Local Host):`);
console.log(`   ► Dashboard:         http://localhost:3000`);
console.log(`   ► Gateway Server:    http://localhost:5000`);
console.log(`   ► WebSocket URL:     ws://localhost:5000`);

console.log(`\n📱 Mobile & LAN Device Access (Same Wi-Fi Network):`);
if (ips.length > 0) {
  for (const { interface: iface, ip } of ips) {
    console.log(`   ► [${iface}] Dashboard:    http://${ip}:3000`);
    console.log(`   ► [${iface}] WebSocket:    ws://${ip}:5000`);
  }
} else {
  console.log(`   ► Dashboard:         http://192.168.x.x:3000`);
}

console.log(`\n🛰️ Hardware Bot Configuration (ESP32 Firmware):`);
console.log(`   ► Wi-Fi Target:      Connect to your Wi-Fi router / Mobile Hotspot`);
console.log(`   ► Gateway Server:    http://${primaryIP}:5000`);
console.log(`   ► WebSocket Room:    bot:telemetry (Subscribes for 10Hz updates)`);
console.log('═══════════════════════════════════════════════════════════════════\n');
