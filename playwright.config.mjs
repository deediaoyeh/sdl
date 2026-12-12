import { defineConfig, devices } from '@playwright/test';
export default defineConfig({
 testDir:'./tests', reporter:[['list'],['html',{open:'never'}]],
 use:{baseURL:'http://127.0.0.1:8765',trace:'retain-on-failure',screenshot:'only-on-failure'},
 webServer:{command:'python3 -m http.server 8765 --bind 127.0.0.1',url:'http://127.0.0.1:8765',reuseExistingServer:false},
 projects:[
 {name:'desktop-chromium',use:{...devices['Desktop Chrome']}},
 {name:'iphone-webkit',use:{...devices['iPhone 13']}},
 {name:'android-chromium',use:{...devices['Pixel 7']}}
 ]
});
