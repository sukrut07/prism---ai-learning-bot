import {defineConfig} from 'vite';
import {VitePWA} from 'vite-plugin-pwa';
export default defineConfig({
  server:{proxy:{'/api':'http://127.0.0.1:8765'}},
  plugins:[VitePWA({
    registerType:'autoUpdate',
    manifest:{name:'PRISM academic workspace',short_name:'PRISM',theme_color:'#f8f6ef',background_color:'#faf9f5',display:'standalone',start_url:'/',icons:[
      {src:'/prism-192.png',sizes:'192x192',type:'image/png'},
      {src:'/prism-512.png',sizes:'512x512',type:'image/png'}
    ]},
    workbox:{globPatterns:['**/*.{js,css,html,svg,png,woff2}'],maximumFileSizeToCacheInBytes:6000000,navigateFallbackDenylist:[/^\/api\//]}
  })]
});
