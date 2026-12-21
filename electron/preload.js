'use strict';
// Yalnızca ilk kurulum ekranına tek bir güvenli işlev açılır; uygulama sayfası Node.js'e erişemez.
const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('marifaMasaustu', {
  ilkSec: c => ipcRenderer.invoke('ilk-sec', c),
  masaustu: true
});
