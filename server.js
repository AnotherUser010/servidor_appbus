require('dotenv').config();

const express = require('express');
const { Pool } = require('pg');
const bcrypt = require('bcrypt');

const app = express();
app.use(express.json());

// 🔥 CONEXIÓN A BD (PRIMERO)
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false }
});

// 🔐 REGISTER
app.post('/register', async (req, res) => {
  const { nombre, correo, password } = req.body;

  try {
    // 🔍 verificar si ya existe
    const existe = await pool.query(
      'SELECT * FROM usuarios WHERE correo = $1',
      [correo]
    );

    if (existe.rows.length > 0) {
      return res.json({
        success: false,
        message: 'El correo ya está registrado'
      });
    }

    const hash = await bcrypt.hash(password, 10);

    await pool.query(
      'INSERT INTO usuarios (nombre, correo, password, saldo) VALUES ($1, $2, $3, $4)',
      [nombre, correo, hash, 0]
    );

    res.json({ success: true });

  } catch (err) {
    console.error(err);
    res.json({
      success: false,
      message: 'Error en el servidor'
    });
  }
});

// 🔑 LOGIN
app.post('/login', async (req, res) => {
  const { correo, password } = req.body;

  try {
    const result = await pool.query(
      'SELECT * FROM usuarios WHERE correo = $1',
      [correo]
    );

    if (result.rows.length === 0) {
      return res.json({
        success: false,
        message: 'Usuario no encontrado'
      });
    }

    const user = result.rows[0];

    const valido = await bcrypt.compare(password, user.password);

    if (!valido) {
      return res.json({
        success: false,
        message: 'Contraseña incorrecta'
      });
    }

    res.json({
      success: true,
      nombre: user.nombre,
      saldo: Number(user.saldo)
    });

  } catch (err) {
    res.json({
      success: false,
      message: 'Error del servidor'
    });
  }
});


// 🔥 IMPORTANTE para Render y local
const PORT = process.env.PORT || 3000;

app.use(express.json());

// 📍 Memoria temporal
let ubicaciones = {};

// 📥 Recibir coordenadas (Arduino / simulador)
app.post('/ubicacion', (req, res) => {
    const { bus_id, lat, lng } = req.body;

    if (!bus_id || !lat || !lng) {
        return res.status(400).json({ error: "Faltan datos" });
    }

    ubicaciones[bus_id] = {
        lat,
        lng,
        timestamp: new Date()
    };

    console.log("Ubicación recibida:", ubicaciones);

    res.json({ success: true });
});

// 📤 Enviar coordenadas
app.get('/ubicaciones', (req, res) => {
    res.json(ubicaciones);
});

// 🚀 Servidor
app.listen(PORT, '0.0.0.0', () => {
    console.log(`Servidor corriendo en http://localhost:${PORT}`);
});