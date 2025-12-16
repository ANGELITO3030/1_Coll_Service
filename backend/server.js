// backend/server.js - VERSIÓN CON DEBUGGING DETALLADO
const express = require('express');
const cors = require('cors');
const mysql = require('mysql2');

const app = express();
const PORT = process.env.PORT || 5000;

// ================= CONFIGURACIÓN MYSQL =================
const DB_HOST = process.env.DB_HOST || 'localhost';
const DB_USER = process.env.DB_USER || 'root';
const DB_PASSWORD = process.env.DB_PASSWORD || '';
const DB_NAME = process.env.DB_NAME || 'tareas';

console.log('🔧 Configurando conexión MySQL...');
console.log('📌 Host:', DB_HOST);
console.log('📌 Usuario:', DB_USER);
console.log('📌 Base de datos:', DB_NAME);

const connection = mysql.createConnection({
    host: DB_HOST,
    user: DB_USER,
    password: DB_PASSWORD,
    database: DB_NAME
});

// ================= VERIFICAR CONEXIÓN =================
console.log('🔄 Conectando a MySQL...');
connection.connect((err) => {
    if (err) {
        console.error('❌ ERROR CRÍTICO conectando a MySQL:', err.message);
        console.log('');
        console.log('🔍 DIAGNÓSTICO:');
        console.log('   1. ¿MySQL está corriendo?');
        console.log('   2. ¿Tienes XAMPP/WAMP activo?');
        console.log('   3. Prueba en terminal: mysql -u root');
        console.log('');
        
        if (err.code === 'ER_BAD_DB_ERROR') {
            console.log('💡 SOLUCIÓN: La base de datos "tareas" no existe.');
            console.log('   Ejecuta en MySQL:');
            console.log('   CREATE DATABASE `tareas`;');
            console.log('   USE `tareas`;');
            console.log('   CREATE TABLE tareas (id_tarea INT AUTO_INCREMENT PRIMARY KEY, tarea VARCHAR(255));');
        }
        
        if (err.code === 'ER_ACCESS_DENIED_ERROR') {
            console.log('💡 SOLUCIÓN: Error de usuario/contraseña');
            console.log('   Intenta con: password: "root" o password: "password"');
        }
        
        console.log('');
        console.log('⚠️  El servidor continuará pero sin base de datos');
        return;
    }
    
    console.log('✅ CONEXIÓN MYSQL EXITOSA');
    
    // Verificar si la base de datos existe
    connection.query('SHOW DATABASES LIKE "tareas"', (err, results) => {
        if (err) {
            console.error('Error verificando DB:', err);
            return;
        }
        
        if (results.length === 0) {
            console.log('⚠️  La base de datos "tareas" NO EXISTE');
            console.log('   Creándola ahora...');
            
            connection.query('CREATE DATABASE tareas', (err) => {
                if (err) {
                    console.error('Error creando DB:', err);
                    return;
                }
                console.log('✅ Base de datos creada');
                inicializarTabla();
            });
        } else {
            console.log('✅ Base de datos "tareas" encontrada');
            inicializarTabla();
        }
    });
});

function inicializarTabla() {
    console.log(`🔄 Usando base de datos "${DB_NAME}"...`);
    connection.query('USE tareas', (err) => {
        if (err) {
            console.error('Error usando DB:', err);
            return;
        }
        
        console.log('🔄 Creando/verificando tabla "tareas"...');
        const sql = `
            CREATE TABLE IF NOT EXISTS tareas (
                id_tarea INT PRIMARY KEY AUTO_INCREMENT,
                tarea VARCHAR(500) NOT NULL,
                completed BOOLEAN DEFAULT FALSE,
                fecha_creacion TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        `;
        
        connection.query(sql, (err) => {
            if (err) {
                console.error('❌ Error creando tabla:', err.message);
                console.error('SQL completo:', sql);
            } else {
                console.log('✅ Tabla "tareas" lista');
                
                // Verificar estructura
                connection.query('DESCRIBE tareas', (err, columns) => {
                    if (err) {
                        console.error('Error describiendo tabla:', err);
                    } else {
                        console.log('📋 Estructura de la tabla:');
                        columns.forEach(col => {
                            console.log(`   ${col.Field} - ${col.Type} (${col.Key})`);
                        });
                    }
                });
            }
        });
    });
}

// ================= MIDDLEWARE =================
const FRONTEND_URL = process.env.FRONTEND_URL || 'http://localhost:5173';

app.use(cors({
    origin: FRONTEND_URL,
    methods: ['GET', 'POST', 'PUT', 'DELETE'],
    credentials: true
}));
app.use(express.json());

// Middleware de logging detallado
app.use((req, res, next) => {
    const timestamp = new Date().toLocaleTimeString();
    console.log(`\n📥 [${timestamp}] ${req.method} ${req.originalUrl}`);
    console.log('📦 Headers:', req.headers['content-type']);
    
    if (req.body && Object.keys(req.body).length > 0) {
        console.log('📝 Body recibido:', JSON.stringify(req.body, null, 2));
    }
    
    if (req.params && Object.keys(req.params).length > 0) {
        console.log('🔢 Params:', req.params);
    }
    
    // Guardar la respuesta original para logging
    const originalSend = res.send;
    const originalJson = res.json;
    
    res.send = function(data) {
        console.log('📤 Respuesta enviada:', data);
        originalSend.call(this, data);
    };
    
    res.json = function(data) {
        console.log('📤 JSON enviado:', JSON.stringify(data, null, 2));
        originalJson.call(this, data);
    };
    
    next();
});

// ================= ENDPOINTS =================

// 1. OBTENER TODAS LAS TAREAS
app.get('/api/tareas', (req, res) => {
    console.log('🔄 Ejecutando query: SELECT * FROM tareas');
    
    const query = 'SELECT * FROM tareas ORDER BY id_tarea DESC';
    
    connection.query(query, (error, results) => {
        if (error) {
            console.error('❌ Error en query MySQL:', error.message);
            console.error('Código de error:', error.code);
            console.error('SQL Message:', error.sqlMessage);
            console.error('Query completa:', query);
            
            return res.status(500).json({ 
                success: false,
                error: 'Error de base de datos',
                details: error.message,
                code: error.code
            });
        }
        
        console.log(`✅ Query exitosa. ${results.length} filas encontradas`);
        console.log('📊 Resultados crudos:', results);
        
        // Devolver directamente el array con propiedades correctas
        const tareas = results.map(tarea => ({
            id_tarea: tarea.id_tarea,
            tarea: tarea.tarea,
            completed: false,
            fecha_creacion: tarea.fecha_creacion
        }));
        
        console.log('📦 Datos transformados:', tareas);
        
        res.json(tareas);
    });
});

// 2. CREAR NUEVA TAREA
app.post('/api/tareas', (req, res) => {
    console.log('➕ INICIANDO CREACIÓN DE TAREA');
    console.log('📝 Datos recibidos:', req.body);
    
    const { tarea } = req.body;
    
    if (!tarea || tarea.trim() === '') {
        console.log('⚠️  Texto vacío recibido');
        return res.status(400).json({ 
            success: false,
            error: 'El texto de la tarea es requerido' 
        });
    }
    
    const query = 'INSERT INTO tareas (tarea) VALUES (?)';
    const values = [tarea.trim()];
    
    console.log('🔄 Ejecutando INSERT:', query);
    console.log('📌 Valores:', values);
    
    connection.query(query, values, (error, results) => {
        if (error) {
            console.error('❌ ERROR en INSERT:', error.message);
            console.error('Código:', error.code);
            console.error('SQL:', error.sql);
            console.error('Valores:', values);
            
            return res.status(500).json({ 
                success: false,
                error: 'Error guardando en base de datos',
                details: error.message,
                code: error.code,
                query: query,
                values: values
            });
        }
        
        console.log('✅ INSERT exitoso');
        console.log('📊 Resultados INSERT:', results);
        console.log('🆔 ID insertado:', results.insertId);
        console.log('🔢 Filas afectadas:', results.affectedRows);
        
        // Verificar que el ID insertado sea válido
        if (!results.insertId || results.insertId === 0) {
            console.error('⚠️  ID insertado no válido:', results.insertId);
            return res.status(500).json({
                success: false,
                error: 'No se pudo obtener ID de la tarea insertada',
                insertResult: results
            });
        }
        
        const selectQuery = 'SELECT * FROM tareas WHERE id_tarea = ?';
        console.log('🔄 Ejecutando SELECT para obtener nueva tarea:', selectQuery);
        console.log('📌 ID a buscar:', results.insertId);
        
        connection.query(selectQuery, [results.insertId], (err, newTask) => {
            if (err) {
                console.error('❌ Error en SELECT después de INSERT:', err.message);
                return res.status(500).json({ 
                    success: false,
                    error: 'Error obteniendo tarea creada',
                    details: err.message
                });
            }
            
            console.log('✅ SELECT exitoso después de INSERT');
            console.log('📊 Resultado SELECT:', newTask);
            
            if (newTask.length === 0) {
                console.error('⚠️  No se encontró la tarea recién creada');
                console.error('ID buscado:', results.insertId);
                console.error('Resultados SELECT:', newTask);
                
                // Intentar obtener todas las tareas para debug
                connection.query('SELECT * FROM tareas ORDER BY id_tarea DESC LIMIT 5', (err, allTasks) => {
                    console.log('🔍 Últimas 5 tareas en DB:', allTasks);
                });
                
                return res.status(404).json({ 
                    success: false,
                    error: 'Tarea no encontrada después de crear',
                    insertId: results.insertId,
                    rawInsertResult: results
                });
            }
            
            const tareaCreada = {
                id_tarea: newTask[0].id_tarea,
                tarea: newTask[0].tarea,
                completed: newTask[0].completed === 1 || newTask[0].completed === false,
                fecha_creacion: newTask[0].fecha_creacion
            };
            
            console.log('🎉 TAREA CREADA EXITOSAMENTE:', tareaCreada);
            console.log('📋 Detalles completos:', newTask[0]);
            
            res.status(201).json(tareaCreada);
        });
    });
});

// 3. ACTUALIZAR TAREA
app.put('/api/tareas/:id', (req, res) => {
    const { id } = req.params;
    const { completed } = req.body;
    
    console.log(`✏️  ACTUALIZANDO TAREA ID: ${id}`);
    console.log('📝 Completada:', completed);
    
    if (completed === undefined) {
        return res.status(400).json({ 
            success: false,
            error: 'El estado "completed" es requerido' 
        });
    }
    
    // Primero verificar que existe
    const checkQuery = 'SELECT * FROM tareas WHERE id_tarea = ?';
    console.log('🔄 Verificando existencia:', checkQuery);
    console.log('📌 ID:', id);
    
    connection.query(checkQuery, [id], (error, results) => {
        if (error) {
            console.error('❌ Error en SELECT para verificar:', error);
            return res.status(500).json({ 
                success: false,
                error: 'Error del servidor' 
            });
        }
        
        console.log('📊 Resultados verificación:', results);
        
        if (results.length === 0) {
            console.log('⚠️  Tarea no encontrada para actualizar');
            return res.status(404).json({ 
                success: false,
                error: 'Tarea no encontrada' 
            });
        }
        
        console.log('✅ Tarea encontrada. Actualizando...');
        const oldCompleted = results[0].completed;
        console.log(`📝 Estado anterior: ${oldCompleted} -> Nuevo: ${completed}`);
        
        const updateQuery = 'UPDATE tareas SET completed = ? WHERE id_tarea = ?';
        const updateValues = [completed ? 1 : 0, id];
        
        console.log('🔄 Ejecutando UPDATE:', updateQuery);
        console.log('📌 Valores:', updateValues);
        
        connection.query(updateQuery, updateValues, (updateError, updateResults) => {
            if (updateError) {
                console.error('❌ Error en UPDATE:', updateError.message);
                console.error('Código:', updateError.code);
                return res.status(500).json({ 
                    success: false,
                    error: 'Error actualizando tarea' 
                });
            }
            
            console.log('✅ UPDATE exitoso');
            console.log('📊 Resultados UPDATE:', updateResults);
            console.log('🔢 Filas afectadas:', updateResults.affectedRows);
            
            // Obtener la tarea actualizada
            connection.query('SELECT * FROM tareas WHERE id_tarea = ?', [id], (err, updatedTask) => {
                if (err) {
                    console.error('Error obteniendo tarea actualizada:', err);
                    return res.status(500).json({ 
                        success: false,
                        error: 'Error obteniendo tarea' 
                    });
                }
                
                const tareaActualizada = {
                    id_tarea: updatedTask[0].id_tarea,
                    tarea: updatedTask[0].tarea,
                    completed: updatedTask[0].completed === 1 || updatedTask[0].completed === true,
                    fecha_creacion: updatedTask[0].fecha_creacion
                };
                
                console.log('✅ TAREA ACTUALIZADA:', tareaActualizada);
                
                res.json(tareaActualizada);
            });
        });
    });
});

// 4. ELIMINAR TAREA
app.delete('/api/tareas/:id', (req, res) => {
    const { id } = req.params;
    
    console.log(`🗑️  ELIMINANDO TAREA ID: ${id}`);
    
    // Primero verificar que existe
    connection.query('SELECT * FROM tareas WHERE id_tarea = ?', [id], (error, results) => {
        if (error) {
            console.error('Error verificando tarea:', error);
            return res.status(500).json({ 
                success: false,
                error: 'Error del servidor' 
            });
        }
        
        console.log('📊 Resultados verificación:', results);
        
        if (results.length === 0) {
            console.log('⚠️  Tarea no encontrada para eliminar');
            return res.status(404).json({ 
                success: false,
                error: 'Tarea no encontrada' 
            });
        }
        
        console.log('✅ Tarea encontrada. Eliminando...');
        const tareaAEliminar = results[0];
        console.log('📝 Tarea a eliminar:', tareaAEliminar);
        
        connection.query('DELETE FROM tareas WHERE id_tarea = ?', [id], (deleteError, deleteResults) => {
            if (deleteError) {
                console.error('❌ Error en DELETE:', deleteError.message);
                return res.status(500).json({ 
                    success: false,
                    error: 'Error eliminando tarea' 
                });
            }
            
            console.log('✅ DELETE exitoso');
            console.log('📊 Resultados DELETE:', deleteResults);
            console.log('🔢 Filas afectadas:', deleteResults.affectedRows);
            
            // Verificar que realmente se eliminó
            connection.query('SELECT * FROM tareas WHERE id_tarea = ?', [id], (verifyErr, verifyResults) => {
                if (verifyErr) {
                    console.error('Error en verificación post-eliminación:', verifyErr);
                } else {
                    console.log('🔍 Verificación post-eliminación:', verifyResults);
                    if (verifyResults.length === 0) {
                        console.log('✅ Confirmado: Tarea eliminada correctamente');
                    } else {
                        console.error('⚠️  ADVERTENCIA: La tarea aún existe después de DELETE');
                    }
                }
                
                console.log(`🎯 TAREA ID ${id} ELIMINADA`);
                
                res.status(200).json({
                    success: true,
                    message: 'Tarea eliminada exitosamente',
                    deletedId: parseInt(id),
                    affectedRows: deleteResults.affectedRows
                });
            });
        });
    });
});

// 5. ENDPOINT DE DIAGNÓSTICO COMPLETO
app.get('/api/debug', (req, res) => {
    console.log('🔍 DIAGNÓSTICO COMPLETO SOLICITADO');
    
    const diagnosticInfo = {
        timestamp: new Date().toISOString(),
        server: 'Node.js/Express',
        port: PORT,
        mysqlConnection: 'pending'
    };
    
    // Verificar conexión MySQL
    connection.query('SELECT 1 + 1 AS test, DATABASE() as db, USER() as user', (err, results) => {
        if (err) {
            diagnosticInfo.mysqlConnection = {
                status: 'ERROR',
                error: err.message,
                code: err.code
            };
        } else {
            diagnosticInfo.mysqlConnection = {
                status: 'OK',
                testResult: results[0].test,
                database: results[0].db,
                user: results[0].user,
                rawResult: results[0]
            };
        }
        
        // Verificar tablas
        connection.query('SHOW TABLES', (err, tables) => {
            diagnosticInfo.tables = err ? { error: err.message } : tables;
            
            // Verificar contenido de tareas
            connection.query('SELECT COUNT(*) as count FROM tareas', (err, countResult) => {
                diagnosticInfo.tareasCount = err ? { error: err.message } : countResult[0];
                
                // Verificar algunas tareas
                connection.query('SELECT * FROM tareas ORDER BY id_tarea DESC LIMIT 5', (err, sampleTasks) => {
                    diagnosticInfo.sampleTasks = err ? { error: err.message } : sampleTasks;
                    
                    console.log('📊 DIAGNÓSTICO COMPLETO:', diagnosticInfo);
                    
                    res.json({
                        title: 'DIAGNÓSTICO DEL SISTEMA',
                        ...diagnosticInfo,
                        endpoints: {
                            getTareas: `GET http://localhost:${PORT}/api/tareas`,
                            createTarea: `POST http://localhost:${PORT}/api/tareas`,
                            updateTarea: `PUT http://localhost:${PORT}/api/tareas/:id`,
                            deleteTarea: `DELETE http://localhost:${PORT}/api/tareas/:id`,
                            health: `GET http://localhost:${PORT}/api/health`
                        }
                    });
                });
            });
        });
    });
});

// 6. ENDPOINT DE SALUD
app.get('/api/health', (req, res) => {
    connection.query('SELECT 1', (error) => {
        if (error) {
            res.status(500).json({
                status: 'ERROR',
                mysql: 'NO CONECTADO',
                error: error.message,
                timestamp: new Date().toISOString()
            });
        } else {
            res.json({
                status: 'OK',
                mysql: 'CONECTADO',
                database: DB_NAME,
                timestamp: new Date().toISOString(),
                uptime: process.uptime()
            });
        }
    });
});

// 7. ENDPOINT PARA CREAR BASE DE DATOS Y TABLA
app.post('/api/init-db', (req, res) => {
    console.log('🛠️  FORZANDO CREACIÓN DE BASE DE DATOS Y TABLA');
    
    const steps = [
        { sql: `CREATE DATABASE IF NOT EXISTS \`${DB_NAME}\``, desc: 'Crear DB' },
        { sql: `USE \`${DB_NAME}\``, desc: 'Usar DB' },
        { sql: `CREATE TABLE IF NOT EXISTS tareas (
                  id_tarea INT PRIMARY KEY AUTO_INCREMENT,
                  tarea VARCHAR(500) NOT NULL,
                  completed BOOLEAN DEFAULT FALSE,
                  fecha_creacion TIMESTAMP DEFAULT CURRENT_TIMESTAMP
                )`, desc: 'Crear tabla' },
        { sql: 'INSERT INTO tareas (tarea) VALUES ("Tarea de ejemplo 1"), ("Tarea de ejemplo 2")', desc: 'Insertar datos de prueba' }
    ];
    
    const results = [];
    
    const executeStep = (index) => {
        if (index >= steps.length) {
            console.log('✅ Inicialización forzada completada');
            res.json({
                success: true,
                message: 'Base de datos inicializada forzosamente',
                results: results
            });
            return;
        }
        
        const step = steps[index];
        console.log(`🔄 Paso ${index + 1}: ${step.desc}`);
        console.log(`📝 SQL: ${step.sql}`);
        
        connection.query(step.sql, (err, result) => {
            if (err) {
                console.error(`❌ Error en paso ${index + 1}:`, err.message);
                results.push({ step: step.desc, status: 'ERROR', error: err.message });
            } else {
                console.log(`✅ Paso ${index + 1} completado`);
                results.push({ step: step.desc, status: 'OK', result: result });
            }
            executeStep(index + 1);
        });
    };
    
    executeStep(0);
});

// ================= MANEJO DE ERRORES =================
app.use((req, res) => {
    console.log(`❌ Ruta no encontrada: ${req.method} ${req.originalUrl}`);
    res.status(404).json({
        success: false,
        error: 'Ruta no encontrada',
        available_routes: [
            'GET    /api/tareas',
            'POST   /api/tareas',
            'PUT    /api/tareas/:id',
            'DELETE /api/tareas/:id',
            'GET    /api/debug',
            'GET    /api/health',
            'POST   /api/init-db'
        ]
    });
});

// ================= INICIAR SERVIDOR =================
app.listen(PORT, () => {
    console.log('\n' + '='.repeat(70));
    console.log('🚀  SERVIDOR BACKEND INICIADO CON DEBUGGING COMPLETO');
    console.log('='.repeat(70));
    console.log(`📍  URL: http://localhost:${PORT}`);
    console.log('='.repeat(70));
    console.log('🔍  Endpoints de diagnóstico:');
    console.log('');
    console.log(`   📊  Diagnóstico completo:  http://localhost:${PORT}/api/debug`);
    console.log(`   ❤️   Salud del sistema:     http://localhost:${PORT}/api/health`);
    console.log(`   🛠️   Forzar creación DB:   POST http://localhost:${PORT}/api/init-db`);
    console.log('');
    console.log('💡  Para probar desde terminal:');
    console.log('');
    console.log('   # Ver estado');
    console.log(`   curl http://localhost:${PORT}/api/debug`);
    console.log('');
    console.log('   # Crear tarea de prueba');
    console.log(`   curl -X POST http://localhost:${PORT}/api/tareas \\`);
    console.log('        -H "Content-Type: application/json" \\');
    console.log('        -d \'{"text":"Tarea de prueba desde terminal"}\'');
    console.log('');
    console.log('   # Ver todas las tareas');
    console.log(`   curl http://localhost:${PORT}/api/tareas`);
    console.log('='.repeat(70));
    console.log('📝  TODAS LAS OPERACIONES SE REGISTRARÁN EN CONSOLA');
    console.log('='.repeat(70) + '\n');
});