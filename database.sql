CREATE TABLE IF NOT EXISTS roles (
    id_rol INTEGER PRIMARY KEY AUTOINCREMENT,
    nombre_rol TEXT NOT NULL UNIQUE,
    descripcion TEXT
);

CREATE TABLE IF NOT EXISTS usuarios (
    id_usuario INTEGER PRIMARY KEY AUTOINCREMENT,
    id_rol INTEGER NOT NULL,
    nombre TEXT NOT NULL,
    correo TEXT NOT NULL UNIQUE,
    contrasena TEXT NOT NULL,
    fecha_creacion TEXT DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (id_rol) REFERENCES roles(id_rol)
);

CREATE TABLE IF NOT EXISTS dependencias (
    id_dependencia INTEGER PRIMARY KEY AUTOINCREMENT,
    nombre_dependencia TEXT NOT NULL UNIQUE,
    descripcion TEXT NOT NULL,
    ubicacion TEXT NOT NULL,
    horario TEXT NOT NULL,
    contacto TEXT NOT NULL,
    palabras_clave TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS categorias (
    id_categoria INTEGER PRIMARY KEY AUTOINCREMENT,
    nombre_categoria TEXT NOT NULL UNIQUE,
    descripcion TEXT
);

CREATE TABLE IF NOT EXISTS informacion (
    id_informacion INTEGER PRIMARY KEY AUTOINCREMENT,
    id_dependencia INTEGER NOT NULL,
    id_categoria INTEGER,
    titulo TEXT NOT NULL,
    contenido TEXT NOT NULL,
    fecha_actualizacion TEXT DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (id_dependencia) REFERENCES dependencias(id_dependencia),
    FOREIGN KEY (id_categoria) REFERENCES categorias(id_categoria)
);

CREATE TABLE IF NOT EXISTS consultas (
    id_consulta INTEGER PRIMARY KEY AUTOINCREMENT,
    pregunta_usuario TEXT NOT NULL,
    dependencia TEXT NOT NULL,
    respuesta_bot TEXT NOT NULL,
    fecha_consulta TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS respuestas (
    id_respuesta INTEGER PRIMARY KEY AUTOINCREMENT,
    id_consulta INTEGER NOT NULL,
    respuesta_asistente TEXT NOT NULL,
    fecha_respuesta TEXT DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (id_consulta) REFERENCES consultas(id_consulta)
);

CREATE TABLE IF NOT EXISTS reportes (
    id_reporte INTEGER PRIMARY KEY AUTOINCREMENT,
    id_usuario INTEGER NOT NULL,
    fecha_reporte TEXT DEFAULT CURRENT_TIMESTAMP,
    tipo_reporte TEXT NOT NULL,
    descripcion TEXT,
    FOREIGN KEY (id_usuario) REFERENCES usuarios(id_usuario)
);