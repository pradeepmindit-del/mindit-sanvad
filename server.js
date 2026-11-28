const express = require('express');
const session = require('express-session');
const multer = require('multer');
const fs = require('fs');
const path = require('path');
const app = express();
const ROOT = __dirname;
const DATA = path.join(ROOT, 'data', 'site.json');
const PORT = process.env.PORT || 3000;
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'change-this-password';
app.use(express.json({limit:'2mb'}));
app.use(session({secret:process.env.SESSION_SECRET || 'replace-this-session-secret',resave:false,saveUninitialized:false,cookie:{httpOnly:true,sameSite:'lax',secure:process.env.NODE_ENV==='production'}}));
app.use('/uploads', express.static(path.join(ROOT,'uploads')));
app.use(express.static(path.join(ROOT,'public')));
function readData(){ return JSON.parse(fs.readFileSync(DATA,'utf8')); }
function writeData(data){ fs.writeFileSync(DATA, JSON.stringify(data,null,2)); }
const storage = multer.diskStorage({destination:(req,file,cb)=>cb(null,path.join(ROOT,'uploads')),filename:(req,file,cb)=>{const ext=path.extname(file.originalname).toLowerCase().replace(/[^.a-z0-9]/g,'');cb(null,Date.now()+'-'+Math.round(Math.random()*1e8)+ext);}});
const upload = multer({storage,limits:{fileSize:8*1024*1024},fileFilter:(req,file,cb)=>cb(null,/^image\/(jpeg|png|webp|gif)$/.test(file.mimetype))});
const auth=(req,res,next)=>req.session.admin?next():res.status(401).json({error:'Please log in'});
app.get('/api/site',(req,res)=>res.json(readData()));
app.post('/api/admin/login',(req,res)=>{if(req.body.password===ADMIN_PASSWORD){req.session.admin=true;return res.json({ok:true});}res.status(401).json({error:'Incorrect password'});});
app.post('/api/admin/logout',auth,(req,res)=>req.session.destroy(()=>res.json({ok:true})));
app.get('/api/admin/status',(req,res)=>res.json({loggedIn:!!req.session.admin}));
app.put('/api/admin/site',auth,(req,res)=>{try{const current=readData();const incoming=req.body;const allowed=['brand','tagline','whatsappNumber','email','phonePrimary','phoneSecondary','website','heroTitle','heroText','heroImage','services','industries','portfolio'];for(const key of allowed)if(incoming[key]!==undefined)current[key]=incoming[key];writeData(current);res.json({ok:true,data:current});}catch(e){res.status(400).json({error:e.message});}});
app.post('/api/admin/upload',auth,upload.single('image'),(req,res)=>{if(!req.file)return res.status(400).json({error:'Choose a JPG, PNG, WEBP or GIF image (max 8 MB).'});res.json({ok:true,url:'/uploads/'+req.file.filename});});
app.get('/admin',(req,res)=>res.sendFile(path.join(ROOT,'public','admin.html')));
app.listen(PORT,()=>console.log(`Mindit website running at http://localhost:${PORT}`));
