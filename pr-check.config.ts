import config from './playwright.config';
export default {...config,outputDir:'/tmp/prism-ux-results',use:{...config.use,baseURL:'http://127.0.0.1:5185'},webServer:[
{command:".venv/bin/python -c \"from pathlib import Path; exec(Path('backend/tests/serve.py').read_text().replace(':8791',':5185').replace('port=8791','port=8785'))\"",url:'http://127.0.0.1:8785/api/health'},
{command:"node --input-type=module -e \"import {createServer} from 'vite'; await (await createServer({server:{port:5185,strictPort:true,proxy:{'/api':'http://127.0.0.1:8785'}}})).listen()\"",url:'http://127.0.0.1:5185'}
]};
