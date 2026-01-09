const express = require('express');
const session = require('express-session');
const cookieParser = require('cookie-parser');
const fs = require('fs');
const path = require('path');

const app = express();

const dataDir = path.join(__dirname, 'data');
const usuariosPath = path.join(dataDir, 'usuarios.json');

// Solo creamos la carpeta data y el JSON de usuarios si no existen
if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir);
if (!fs.existsSync(usuariosPath)) fs.writeFileSync(usuariosPath, '[]');

app.set('view engine', 'ejs');

app.use(express.urlencoded({ extended: true }));
app.use(express.static('public'));
app.use(cookieParser());
app.use(session({
    secret: 'secreto_valenti_2026',
    resave: false,
    saveUninitialized: false,
    cookie: { maxAge: 24 * 60 * 60 * 1000 }
}));

// --- RUTAS ---

app.get('/', (req, res) => {
    res.render('inicio', { user: req.session.user, theme: req.cookies.theme || 'light' });
});

app.get('/registro', (req, res) => {
    res.render('registro', { errores: [], oldData: {}, theme: req.cookies.theme || 'light' });
});

app.post('/registro', (req, res) => {
    try {
        const { nombre, email, edad, ciudad, intereses } = req.body;
        const errores = [];

        if (!nombre || nombre.trim().length < 2) errores.push("El nombre es obligatorio.");
        if (!email || !email.includes('@')) errores.push("Email no válido.");
        if (!edad || parseInt(edad) < 18) errores.push("Debes tener al menos 18 años.");

        if (errores.length > 0) {
            return res.render('registro', { errores, oldData: req.body, theme: req.cookies.theme || 'light' });
        }

        const usuarios = JSON.parse(fs.readFileSync(usuariosPath, 'utf-8') || "[]");
        usuarios.push({ 
            nombre, email, edad: parseInt(edad), ciudad, 
            intereses: Array.isArray(intereses) ? intereses : (intereses ? [intereses] : []),
            carrito: [] 
        });

        fs.writeFileSync(usuariosPath, JSON.stringify(usuarios, null, 2));
        res.redirect('/login');
    } catch (err) {
        res.render('registro', { errores: ["Error al guardar."], oldData: req.body, theme: req.cookies.theme || 'light' });
    }
});

app.get('/login', (req, res) => {
    res.render('login', { error: null, theme: req.cookies.theme || 'light' });
});

app.post('/login', (req, res) => {
    const { email, password } = req.body;
    try {
        const usuarios = JSON.parse(fs.readFileSync(usuariosPath, 'utf-8') || "[]");
        const usuarioEncontrado = usuarios.find(u => u.email === email);

        if (usuarioEncontrado && password === '1234') {
            req.session.user = usuarioEncontrado;
            req.session.carrito = usuarioEncontrado.carrito || [];
            req.session.save(() => res.redirect('/perfil'));
        } else {
            res.render('login', { error: "Credenciales incorrectas.", theme: req.cookies.theme || 'light' });
        }
    } catch (err) {
        res.render('login', { error: "Error en el sistema.", theme: req.cookies.theme || 'light' });
    }
});

app.get('/perfil', (req, res) => {
    if (!req.session.user) return res.redirect('/login');
    res.render('perfil', { user: req.session.user, theme: req.cookies.theme || 'light' });
});

app.post('/logout', (req, res) => {
    req.session.destroy(() => {
        res.clearCookie('connect.sid');
        res.redirect('/');
    });
});

app.get('/preferencias', (req, res) => {
    res.render('preferencias', { theme: req.cookies.theme || 'light' });
});

app.post('/preferencias', (req, res) => {
    res.cookie('theme', req.body.theme);
    res.redirect('/preferencias');
});

app.get('/sesiones', (req, res) => {
    const sesionesDisponibles = ['Conexión Astral', 'Limpieza de Aura', 'Viaje Cuántico'];
    res.render('sesiones', { 
        sesiones: sesionesDisponibles, 
        carrito: req.session.carrito || [],
        user: req.session.user, 
        theme: req.cookies.theme || 'light' 
    });
});

app.post('/carrito/add', (req, res) => {
    if (!req.session.user) return res.redirect('/login');
    
    if (!req.session.carrito) req.session.carrito = [];
    req.session.carrito.push(req.body.sesionNombre);

    const usuarios = JSON.parse(fs.readFileSync(usuariosPath, 'utf-8') || "[]");
    const index = usuarios.findIndex(u => u.email === req.session.user.email);
    
    if (index !== -1) {
        usuarios[index].carrito = req.session.carrito;
        fs.writeFileSync(usuariosPath, JSON.stringify(usuarios, null, 2));
    }

    res.redirect('/sesiones');
});

app.post('/carrito/vaciar', (req, res) => {
    if (!req.session.user) return res.redirect('/login');
    
    req.session.carrito = [];

    const usuarios = JSON.parse(fs.readFileSync(usuariosPath, 'utf-8') || "[]");
    const index = usuarios.findIndex(u => u.email === req.session.user.email);
    
    if (index !== -1) {
        usuarios[index].carrito = [];
        fs.writeFileSync(usuariosPath, JSON.stringify(usuarios, null, 2));
    }

    res.redirect('/sesiones');
});

app.listen(3000, () => console.log('Servidor espiritual en http://localhost:3000'));