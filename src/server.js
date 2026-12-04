require('dotenv').config();
const { query } = require('./config/db');
const { crearApp } = require('./app');
const { crearUsuariosRepo } = require('./repositories/usuariosRepo');
const { crearTrabajadoresRepo } = require('./repositories/trabajadoresRepo');
const { crearAuthService } = require('./services/authService');
const { crearUsuariosService } = require('./services/usuariosService');
const { crearTrabajadoresService } = require('./services/trabajadoresService');

const usuariosRepo = crearUsuariosRepo(query);
const trabajadoresRepo = crearTrabajadoresRepo(query);

const app = crearApp({
  authService: crearAuthService({ usuariosRepo }),
  usuariosService: crearUsuariosService({ usuariosRepo }),
  trabajadoresService: crearTrabajadoresService({ trabajadoresRepo }),
});

const puerto = Number(process.env.PORT || 3000);
app.listen(puerto, () => console.log(`Servidor listo en http://localhost:${puerto}`));
