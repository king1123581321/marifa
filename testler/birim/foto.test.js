'use strict';
// Ürün fotoğrafı indirme: özel/yerel ağ adresleri reddedilir (SSRF koruması)
const assert = require('assert');
const { ozelIP } = require('../../server/foto.js');
for (const ip of ['127.0.0.1', '10.1.2.3', '172.16.0.1', '172.31.255.1', '192.168.1.5', '169.254.169.254', '100.64.0.1', '0.0.0.0', '::1', 'fd00::1', 'fe80::1', '::ffff:127.0.0.1', '224.0.0.1'])
  assert.strictEqual(ozelIP(ip), true, ip + ' özel sayılmalı');
for (const ip of ['8.8.8.8', '172.32.0.1', '151.101.1.1', '2606:4700::1111'])
  assert.strictEqual(ozelIP(ip), false, ip + ' genel sayılmalı');
console.log('foto.test.js tamam');
